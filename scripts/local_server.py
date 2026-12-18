import argparse
import csv
import io
import hmac
import json
import math
import mimetypes
import os
import re
import sqlite3
import tempfile
import threading
import uuid
from contextlib import contextmanager
from datetime import date
from email import policy
from email.parser import BytesParser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Iterator
from urllib.parse import unquote, urlsplit

from com_reader import WEEKDAYS, extract_readings
from pypdf.errors import PdfReadError


SCRIPT_DIR = Path(__file__).parent
SEED_CSV = SCRIPT_DIR / "dcont_enaplo_extracted.csv"
DEFAULT_DATABASE_FILE = Path.home() / ".stopwatch" / "stopwatch.sqlite3"
DEFAULT_LEGACY_DATA_FILE = Path.home() / ".stopwatch" / "blood_sugar.csv"
FIELDS = ["id", "glucose", "state", "date", "time", "weekday"]
ALLOWED_STATES = {"", "fasted", "full", "half fasted", "exercised"}
DATA_COLLECTION_KEYS = {
    "blood-pressure-readings",
    "blood-sugar-readings",
    "calorie-food-log",
    "calendar-events",
    "calendar-tags",
    "scheduled-alarms",
    "theme",
    "navbar-reveal-mode",
}
TIME_PATTERN = re.compile(r"(?:[01]\d|2[0-3]):[0-5]\d")
MAX_BODY_SIZE = 20 * 1024 * 1024
DATA_LOCK = threading.Lock()


def weekday_for(date_text: str) -> str:
    return WEEKDAYS[date.fromisoformat(date_text).weekday()]


def read_csv_rows(path: Path) -> list[dict[str, str]]:
    with path.open("r", newline="", encoding="utf-8-sig") as csv_file:
        return list(csv.DictReader(csv_file))


def write_csv_records(path: Path, records: list[dict[str, str]]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(
        "w",
        newline="",
        encoding="utf-8",
        dir=path.parent,
        suffix=".tmp",
        delete=False,
    ) as temporary_file:
        writer = csv.DictWriter(temporary_file, fieldnames=FIELDS)
        writer.writeheader()
        writer.writerows(records)
        temporary_path = Path(temporary_file.name)
    temporary_path.replace(path)


@contextmanager
def connect_database(path: Path) -> Iterator[sqlite3.Connection]:
    connection = sqlite3.connect(path, timeout=10)
    connection.row_factory = sqlite3.Row
    try:
        yield connection
        connection.commit()
    except Exception:
        connection.rollback()
        raise
    finally:
        connection.close()


def encode_store_value(value: object) -> str:
    return json.dumps(value, ensure_ascii=False, allow_nan=False, separators=(",", ":"))


def read_store_values(path: Path) -> dict[str, object]:
    with connect_database(path) as connection:
        rows = connection.execute("SELECT key, value_json FROM app_data").fetchall()
    return {row["key"]: json.loads(row["value_json"]) for row in rows}


def read_store_value(path: Path, key: str) -> object | None:
    with connect_database(path) as connection:
        row = connection.execute(
            "SELECT value_json FROM app_data WHERE key = ?",
            (key,),
        ).fetchone()
    return None if row is None else json.loads(row["value_json"])


def write_store_value(path: Path, key: str, value: object) -> None:
    encoded_value = encode_store_value(value)
    with connect_database(path) as connection:
        connection.execute(
            """
            INSERT INTO app_data (key, value_json)
            VALUES (?, ?)
            ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json
            """,
            (key, encoded_value),
        )


def merge_legacy_value(current: object, incoming: object) -> object:
    if not isinstance(current, list) or not isinstance(incoming, list):
        return current

    merged = list(current)
    known_ids = {
        item["id"]
        for item in current
        if isinstance(item, dict) and isinstance(item.get("id"), str)
    }
    for item in incoming:
        item_id = item.get("id") if isinstance(item, dict) else None
        if isinstance(item_id, str):
            if item_id in known_ids:
                continue
            known_ids.add(item_id)
        elif item in merged:
            continue
        merged.append(item)
    return merged


def migrate_legacy_browser_data(
    path: Path,
    source: str,
    data: dict[str, object],
) -> bool:
    with DATA_LOCK, connect_database(path) as connection:
        connection.execute("BEGIN IMMEDIATE")
        already_migrated = connection.execute(
            "SELECT 1 FROM browser_migrations WHERE source = ?",
            (source,),
        ).fetchone()
        if already_migrated:
            return False

        for key, incoming in data.items():
            row = connection.execute(
                "SELECT value_json FROM app_data WHERE key = ?",
                (key,),
            ).fetchone()
            if row is None:
                value = incoming
            else:
                value = merge_legacy_value(json.loads(row["value_json"]), incoming)
            connection.execute(
                """
                INSERT INTO app_data (key, value_json)
                VALUES (?, ?)
                ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json
                """,
                (key, encode_store_value(value)),
            )
        connection.execute(
            "INSERT INTO browser_migrations (source) VALUES (?)",
            (source,),
        )
    return True


def initialize_database(path: Path, legacy_data_file: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with connect_database(path) as connection:
        connection.execute("PRAGMA journal_mode = WAL")
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS app_data (
                key TEXT PRIMARY KEY,
                value_json TEXT NOT NULL
            )
            """
        )
        connection.execute(
            """
            CREATE TABLE IF NOT EXISTS browser_migrations (
                source TEXT PRIMARY KEY,
                migrated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
            """
        )
        has_blood_sugar_data = connection.execute(
            "SELECT 1 FROM app_data WHERE key = 'blood-sugar-readings'"
        ).fetchone()
        if has_blood_sugar_data is None:
            records = load_records(legacy_data_file)
            connection.execute(
                "INSERT INTO app_data (key, value_json) VALUES (?, ?)",
                ("blood-sugar-readings", encode_store_value(records)),
            )


def reading_key(record: dict[str, str]) -> tuple[str, str, str]:
    return (
        date.fromisoformat(record["date"]).isoformat(),
        record["time"],
        format(float(record["glucose"]), ".15g"),
    )


def remove_duplicates(records: list[dict[str, str]]) -> tuple[list[dict[str, str]], bool]:
    unique_records = []
    seen_readings = set()
    seen_ids = set()
    changed = False

    for record in records:
        key = reading_key(record)
        if key in seen_readings:
            changed = True
            continue

        record_id = record.get("id", "")
        if not record_id or record_id in seen_ids:
            record["id"] = uuid.uuid4().hex
            changed = True
        seen_readings.add(key)
        seen_ids.add(record["id"])
        unique_records.append(record)

    return unique_records, changed


def load_records(path: Path) -> list[dict[str, str]]:
    if not path.exists():
        records = []
        if SEED_CSV.exists():
            for row in read_csv_rows(SEED_CSV):
                reading_date = date.fromisoformat(row["date"]).isoformat()
                records.append(
                    {
                        "id": uuid.uuid4().hex,
                        "glucose": row["reading"],
                        "state": "",
                        "date": reading_date,
                        "time": row.get("time", ""),
                        "weekday": weekday_for(reading_date),
                    }
                )
        records, _ = remove_duplicates(records)
        write_csv_records(path, records)
        return records

    records = read_csv_rows(path)
    if records and "time" not in records[0]:
        required_fields = [field for field in FIELDS if field != "time"]
        if any(field not in records[0] for field in required_fields):
            raise ValueError(f"Data file must contain these columns: {', '.join(required_fields)}")
        seed_times = {}
        if SEED_CSV.exists():
            for row in read_csv_rows(SEED_CSV):
                if row.get("time"):
                    key = (row["date"], format(float(row["reading"]), ".15g"))
                    seed_times[key] = row["time"]
        for record in records:
            record["time"] = seed_times.get(
                (record["date"], format(float(record["glucose"]), ".15g")),
                "",
            )
        changed = True
    elif records and any(field not in records[0] for field in FIELDS):
        raise ValueError(f"Data file must contain these columns: {', '.join(FIELDS)}")
    else:
        changed = False

    records, duplicates_removed = remove_duplicates(records)
    changed = changed or duplicates_removed
    if changed:
        write_csv_records(path, records)
    return records


def contains_reading(
    records: list[dict[str, str]],
    candidate: dict[str, str],
    exclude_id: str | None = None,
) -> bool:
    key = reading_key(candidate)
    return any(
        record["id"] != exclude_id and reading_key(record) == key
        for record in records
    )


def validate_record(payload: object) -> dict[str, str]:
    if not isinstance(payload, dict):
        raise ValueError("Expected a JSON object with glucose, state, and date.")

    try:
        raw_glucose = payload["glucose"]
        if isinstance(raw_glucose, bool):
            raise ValueError
        glucose = float(str(raw_glucose).replace(",", "."))
    except (KeyError, TypeError, ValueError):
        raise ValueError("Glucose must be a positive number.") from None
    if not math.isfinite(glucose) or glucose <= 0:
        raise ValueError("Glucose must be a positive number.")

    date_text = payload.get("date")
    if not isinstance(date_text, str):
        raise ValueError("A valid date is required.")
    try:
        record_date = date.fromisoformat(date_text)
    except ValueError:
        raise ValueError("Date must use the YYYY-MM-DD format.") from None

    time_text = payload.get("time")
    if not isinstance(time_text, str) or not TIME_PATTERN.fullmatch(time_text):
        raise ValueError("Time must use the HH:MM format.")

    state = payload.get("state", "")
    if not isinstance(state, str) or state not in ALLOWED_STATES:
        raise ValueError("Choose a supported measurement state.")

    return {
        "glucose": format(glucose, ".15g"),
        "state": state,
        "date": record_date.isoformat(),
        "time": time_text,
        "weekday": weekday_for(record_date.isoformat()),
    }


class BloodSugarHandler(BaseHTTPRequestHandler):
    database_file = DEFAULT_DATABASE_FILE
    frontend_dir: Path | None = None
    desktop_token: str | None = None

    def parse_request(self) -> bool:
        if not super().parse_request():
            return False
        if self.desktop_token and not hmac.compare_digest(
            self.headers.get("X-Stopwatch-Token", ""), self.desktop_token
        ):
            self.send_error(403)
            return False
        return True

    def serve_frontend(self, path: str) -> None:
        if self.frontend_dir is None:
            self.send_json({"error": "Not found."}, 404)
            return
        frontend_dir = self.frontend_dir.resolve()
        relative = unquote(path).lstrip("/")
        target = (frontend_dir / relative).resolve()
        if not target.is_relative_to(frontend_dir):
            self.send_error(404)
            return
        if not target.is_file() and not Path(relative).suffix:
            target = frontend_dir / "index.html"
        if not target.is_file():
            self.send_error(404)
            return
        body = target.read_bytes()
        content_type = {
            ".js": "text/javascript",
            ".css": "text/css",
        }.get(target.suffix.lower()) or mimetypes.guess_type(target.name)[0] or "application/octet-stream"
        self.send_response(200)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("X-Content-Type-Options", "nosniff")
        self.end_headers()
        self.wfile.write(body)

    def send_json(self, payload: object, status: int = 200) -> None:
        body = json.dumps(payload, ensure_ascii=False, allow_nan=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def read_body(self) -> bytes:
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            raise ValueError("Invalid Content-Length header.") from None
        if length < 0 or length > MAX_BODY_SIZE:
            raise ValueError("Request body exceeds the 20 MB limit.")
        return self.rfile.read(length)

    def read_json(self) -> object:
        try:
            return json.loads(self.read_body().decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError):
            raise ValueError("Request body must be valid JSON.") from None

    def get_records(self) -> list[dict[str, str]]:
        records = read_store_value(self.database_file, "blood-sugar-readings")
        if not isinstance(records, list):
            raise ValueError("The blood sugar data in SQLite has an unexpected format.")
        return records

    def do_GET(self) -> None:
        path = urlsplit(self.path).path
        try:
            if not path.startswith("/api/") and path != "/api":
                self.serve_frontend(path)
                return
            if path == "/api/data":
                with DATA_LOCK:
                    values = read_store_values(self.database_file)
                self.send_json({"values": values})
                return

            data_match = re.fullmatch(r"/api/data/([a-z-]+)", path)
            if data_match:
                key = data_match.group(1)
                if key not in DATA_COLLECTION_KEYS:
                    self.send_json({"error": "Unknown data collection."}, 404)
                    return
                with DATA_LOCK:
                    value = read_store_value(self.database_file, key)
                self.send_json({"value": value})
                return

            if path not in {"/api/readings", "/api/readings.csv"}:
                self.send_json({"error": "Not found."}, 404)
                return
            records = self.get_records()
            if path == "/api/readings":
                self.send_json({"records": records})
            elif path == "/api/readings.csv":
                output = io.StringIO(newline="")
                writer = csv.DictWriter(output, fieldnames=FIELDS)
                writer.writeheader()
                writer.writerows(records)
                body = output.getvalue().encode("utf-8")
                self.send_response(200)
                self.send_header("Content-Type", "text/csv; charset=utf-8")
                self.send_header(
                    "Content-Disposition",
                    'attachment; filename="blood_sugar.csv"',
                )
                self.send_header("Content-Length", str(len(body)))
                self.end_headers()
                self.wfile.write(body)
        except (OSError, sqlite3.Error, ValueError) as exc:
            self.send_json({"error": str(exc)}, 500)

    def do_POST(self) -> None:
        path = urlsplit(self.path).path
        try:
            if path == "/api/data/migrate":
                payload = self.read_json()
                if not isinstance(payload, dict):
                    raise ValueError("Expected browser migration data.")
                source = payload.get("source")
                data = payload.get("data")
                if not isinstance(source, str) or not source or len(source) > 500:
                    raise ValueError("The browser data source is invalid.")
                if self.desktop_token:
                    source = "stopwatch-desktop"
                if not isinstance(data, dict):
                    raise ValueError("The browser data has an unexpected format.")
                if any(key not in DATA_COLLECTION_KEYS for key in data):
                    raise ValueError("The browser data contains an unknown collection.")
                imported = migrate_legacy_browser_data(
                    self.database_file,
                    source,
                    data,
                )
                with DATA_LOCK:
                    values = read_store_values(self.database_file)
                self.send_json({"imported": imported, "values": values})
            elif path == "/api/readings":
                record = validate_record(self.read_json())
                record["id"] = uuid.uuid4().hex
                with DATA_LOCK:
                    records = self.get_records()
                    if contains_reading(records, record):
                        self.send_json(
                            {
                                "error": (
                                    "A reading with this glucose level and date "
                                    "already exists."
                                )
                            },
                            409,
                        )
                        return
                    records.append(record)
                    write_store_value(
                        self.database_file,
                        "blood-sugar-readings",
                        records,
                    )
                self.send_json({"records": records}, 201)
            elif path == "/api/import":
                self.import_pdf()
            else:
                self.send_json({"error": "Not found."}, 404)
        except (OSError, PdfReadError, sqlite3.Error, ValueError) as exc:
            self.send_json({"error": str(exc)}, 400)

    def do_PUT(self) -> None:
        data_match = re.fullmatch(r"/api/data/([a-z-]+)", urlsplit(self.path).path)
        if data_match:
            key = data_match.group(1)
            if key not in DATA_COLLECTION_KEYS:
                self.send_json({"error": "Unknown data collection."}, 404)
                return
            try:
                payload = self.read_json()
                if not isinstance(payload, dict) or "value" not in payload:
                    raise ValueError("Expected a value to save.")
                with DATA_LOCK:
                    write_store_value(self.database_file, key, payload["value"])
                self.send_json({"ok": True})
            except (OSError, sqlite3.Error, ValueError) as exc:
                self.send_json({"error": str(exc)}, 400)
            return

        match = re.fullmatch(r"/api/readings/([a-f0-9]+)", urlsplit(self.path).path)
        if not match:
            self.send_json({"error": "Not found."}, 404)
            return

        try:
            updated = validate_record(self.read_json())
            with DATA_LOCK:
                records = self.get_records()
                record = next((item for item in records if item["id"] == match.group(1)), None)
                if record is None:
                    self.send_json({"error": "Reading not found."}, 404)
                    return
                if contains_reading(records, updated, exclude_id=record["id"]):
                    self.send_json(
                        {
                            "error": (
                                "A reading with this glucose level and date "
                                "already exists."
                            )
                        },
                        409,
                    )
                    return
                record.update(updated)
                write_store_value(
                    self.database_file,
                    "blood-sugar-readings",
                    records,
                )
            self.send_json({"records": records})
        except (OSError, sqlite3.Error, ValueError) as exc:
            self.send_json({"error": str(exc)}, 400)

    def do_DELETE(self) -> None:
        match = re.fullmatch(r"/api/readings/([a-f0-9]+)", urlsplit(self.path).path)
        if not match:
            self.send_json({"error": "Not found."}, 404)
            return

        try:
            with DATA_LOCK:
                records = self.get_records()
                remaining = [item for item in records if item["id"] != match.group(1)]
                if len(remaining) == len(records):
                    self.send_json({"error": "Reading not found."}, 404)
                    return
                write_store_value(
                    self.database_file,
                    "blood-sugar-readings",
                    remaining,
                )
            self.send_json({"records": remaining})
        except (OSError, sqlite3.Error, ValueError) as exc:
            self.send_json({"error": str(exc)}, 500)

    def import_pdf(self) -> None:
        content_type = self.headers.get("Content-Type", "")
        message = BytesParser(policy=policy.default).parsebytes(
            f"Content-Type: {content_type}\r\nMIME-Version: 1.0\r\n\r\n".encode("ascii")
            + self.read_body()
        )
        if not message.is_multipart():
            raise ValueError("Upload a PDF using the file upload form.")

        pdf_part = next(
            (
                part
                for part in message.iter_parts()
                if part.get_filename() is not None
            ),
            None,
        )
        if pdf_part is None or not pdf_part.get_filename().lower().endswith(".pdf"):
            raise ValueError("Select a PDF file.")
        pdf_bytes = pdf_part.get_payload(decode=True)
        if not pdf_bytes or not pdf_bytes.startswith(b"%PDF-"):
            raise ValueError("The uploaded file is not a valid PDF.")

        temporary_path = None
        try:
            with tempfile.NamedTemporaryFile(suffix=".pdf", delete=False) as file:
                file.write(pdf_bytes)
                temporary_path = Path(file.name)
            imported_rows = extract_readings(temporary_path)
        finally:
            if temporary_path is not None:
                temporary_path.unlink(missing_ok=True)

        imported = [
            {
                "id": uuid.uuid4().hex,
                "glucose": reading,
                "state": "",
                "date": row_date,
                "time": reading_time,
                "weekday": weekday,
            }
            for row_date, reading_time, weekday, reading in imported_rows
        ]
        with DATA_LOCK:
            records = self.get_records()
            existing_keys = {reading_key(record) for record in records}
            new_readings = []
            for record in imported:
                key = reading_key(record)
                if key in existing_keys:
                    continue
                existing_keys.add(key)
                new_readings.append(record)
            records.extend(new_readings)
            write_store_value(
                self.database_file,
                "blood-sugar-readings",
                records,
            )
        self.send_json(
            {
                "records": records,
                "imported": len(new_readings),
                "duplicates": len(imported) - len(new_readings),
            }
        )

    def log_message(self, format_string: str, *args: object) -> None:
        print(f"{self.address_string()} - {format_string % args}")


def main() -> None:
    parser = argparse.ArgumentParser(description="Run the local SQLite data API.")
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--database", type=Path, default=DEFAULT_DATABASE_FILE)
    parser.add_argument("--frontend", type=Path, help="Serve a packaged frontend from this directory.")
    parser.add_argument(
        "--data-file",
        type=Path,
        default=DEFAULT_LEGACY_DATA_FILE,
        help="Legacy blood sugar CSV to import once into SQLite.",
    )
    args = parser.parse_args()

    if args.frontend:
        frontend = args.frontend.expanduser().resolve()
        token = os.environ.get("STOPWATCH_DESKTOP_TOKEN")
        if not (frontend / "index.html").is_file() or not token:
            parser.error("A valid frontend and STOPWATCH_DESKTOP_TOKEN are required.")
        if args.host != "127.0.0.1":
            parser.error("The desktop frontend must listen on 127.0.0.1.")
        BloodSugarHandler.frontend_dir = frontend
        BloodSugarHandler.desktop_token = token
    BloodSugarHandler.database_file = args.database.expanduser().resolve()
    initialize_database(BloodSugarHandler.database_file, args.data_file.expanduser().resolve())
    server = ThreadingHTTPServer((args.host, args.port), BloodSugarHandler)
    if args.frontend:
        print(f"DESKTOP_READY:{server.server_port}", flush=True)
    else:
        print(f"Local SQLite API listening on http://{args.host}:{server.server_port}", flush=True)
        print(f"SQLite database: {BloodSugarHandler.database_file}", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopping blood sugar API.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
