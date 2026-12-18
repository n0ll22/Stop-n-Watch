import argparse
import csv
import re
import sys
from collections import Counter
from datetime import date
from pathlib import Path

try:
    from pypdf import PdfReader
    from pypdf.errors import PdfReadError
    from pypdf.generic import ContentStream
except ImportError:
    print("Missing dependency: install it with `py -m pip install pypdf`.", file=sys.stderr)
    raise SystemExit(1)


DATE_PATTERN = re.compile(r"(?<!\d)(\d{4})\.(\d{2})\.(\d{2})\.(?!\d)")
READING_PATTERN = re.compile(r"(?<![\d,])(\d+,\d+)(?![\d,])")
AXIS_TIME_PATTERN = re.compile(r"(?<!\d)(\d{2}):00(?!\d)")
WEEKDAYS = (
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
    "Saturday",
    "Sunday",
)


def get_chart_geometry(page, reader):
    content = ContentStream(page.get_contents(), reader)
    rectangles = []
    vertical_line_counts = Counter()
    for operands, operator in content.operations:
        if operator != b"re":
            continue
        x, y, width, height = (float(value) for value in operands)
        rectangles.append((x, y, width, height))
        if width <= 1.01 and height >= 80:
            vertical_line_counts[round(x, 3)] += 1

    reading_cards = [
        rectangle
        for rectangle in rectangles
        if 45 <= rectangle[2] <= 70 and 60 <= rectangle[3] <= 80
    ]
    axis_ticks = sorted(
        x for x, occurrences in vertical_line_counts.items() if occurrences >= 3
    )
    return reading_cards, axis_ticks


def reading_time(
    x: float,
    y: float,
    cards: list[tuple[float, float, float, float]],
    axis_ticks: list[float],
    axis_times: list[int],
) -> str:
    matching_cards = [
        card
        for card in cards
        if card[0] <= x <= card[0] + card[2]
        and card[1] <= y <= card[1] + card[3]
    ]
    if not matching_cards:
        raise ValueError("Could not locate a reading on the PDF time chart.")

    card = min(matching_cards, key=lambda item: item[2] * item[3])
    reading_x = card[0] + card[2] / 2
    for index, (left_tick, right_tick) in enumerate(zip(axis_ticks, axis_ticks[1:])):
        if left_tick <= reading_x <= right_tick:
            fraction = (reading_x - left_tick) / (right_tick - left_tick)
            minutes = round(
                axis_times[index]
                + fraction * (axis_times[index + 1] - axis_times[index])
            )
            return f"{minutes // 60:02d}:{minutes % 60:02d}"

    raise ValueError("Could not map a reading to the PDF time axis.")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Extract dated numeric readings from a text-based PDF into CSV."
    )
    parser.add_argument(
        "pdf",
        nargs="?",
        type=Path,
        help="PDF to extract; defaults to the only PDF beside this script",
    )
    parser.add_argument(
        "--output",
        type=Path,
        default=Path(__file__).with_name("dcont_enaplo_extracted.csv"),
        help="CSV output path (default: dcont_enaplo_extracted.csv beside this script)",
    )
    return parser.parse_args()


def find_pdf(input_path: Path | None) -> Path:
    if input_path is not None:
        pdf_path = input_path.expanduser()
        if not pdf_path.is_file():
            raise FileNotFoundError(f"PDF not found: {pdf_path}")
        return pdf_path.resolve()

    pdfs = list(Path(__file__).parent.glob("*.pdf"))
    if not pdfs:
        raise FileNotFoundError(
            "No PDF found beside this script. Pass the PDF path as an argument."
        )
    if len(pdfs) > 1:
        raise ValueError(
            "More than one PDF is beside this script. Pass the PDF path explicitly."
        )
    return pdfs[0].resolve()


def extract_readings(pdf_path: Path) -> list[tuple[str, str, str, str]]:
    reader = PdfReader(str(pdf_path))
    if reader.is_encrypted:
        raise ValueError("The PDF is encrypted and cannot be read without a password.")

    rows = []
    for page in reader.pages:
        positioned_text = []

        def capture_text(text, _cm, tm, _font, _font_size):
            value = text.strip()
            if value:
                positioned_text.append((value, float(tm[4]), float(tm[5])))

        text = page.extract_text(visitor_text=capture_text) or ""
        dates = list(DATE_PATTERN.finditer(text))
        reading_positions = [
            (x, y)
            for value, x, y in positioned_text
            if READING_PATTERN.fullmatch(value)
        ]
        axis_labels = [
            int(hour) * 60
            for hour in AXIS_TIME_PATTERN.findall(text)
        ]
        cards, axis_ticks = get_chart_geometry(page, reader)
        if len(axis_labels) != len(axis_ticks) or len(axis_ticks) < 2:
            raise ValueError("Could not read the PDF time axis.")

        position_index = 0
        for index, match in enumerate(dates):
            section_end = dates[index + 1].start() if index + 1 < len(dates) else len(text)
            section = text[match.end():section_end]
            row_date = date(
                int(match.group(1)),
                int(match.group(2)),
                int(match.group(3)),
            )
            for reading in READING_PATTERN.findall(section):
                if position_index >= len(reading_positions):
                    raise ValueError("Could not locate all glucose readings in the PDF.")
                x, y = reading_positions[position_index]
                position_index += 1
                rows.append(
                    (
                        row_date.isoformat(),
                        reading_time(x, y, cards, axis_ticks, axis_labels),
                        WEEKDAYS[row_date.weekday()],
                        reading.replace(",", "."),
                    )
                )

        if position_index != len(reading_positions):
            raise ValueError("Could not match all positioned readings to their dates.")
    if not rows:
        raise ValueError(
            "No dated readings found. The PDF may be image-only or use another format."
        )
    return rows


def main() -> int:
    args = parse_args()
    try:
        pdf_path = find_pdf(args.pdf)
        output_path = args.output.expanduser().resolve()
        if output_path == pdf_path:
            raise ValueError("The CSV output path must not overwrite the source PDF.")

        rows = extract_readings(pdf_path)
        output_path.parent.mkdir(parents=True, exist_ok=True)
        with output_path.open("w", newline="", encoding="utf-8") as csv_file:
            writer = csv.writer(csv_file)
            writer.writerow(["date", "time", "weekday", "reading"])
            writer.writerows(rows)

        print(f"Extracted {len(rows)} reading(s) from {pdf_path}")
        print(f"CSV saved to {output_path}")
        return 0
    except (OSError, PdfReadError, ValueError) as exc:
        print(f"PDF extraction error: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
