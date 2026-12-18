import json
import os
import queue
import subprocess
import tempfile
import threading
import urllib.error
import urllib.request
from pathlib import Path


root = Path(__file__).resolve().parents[1]
resources = root / "release" / "win-unpacked" / "resources"
executable = resources / "api" / "stopwatch-api.exe"
frontend = resources / "frontend"

with tempfile.TemporaryDirectory(prefix="stopwatch-api-test-") as directory:
    temp = Path(directory)
    env = {**os.environ, "STOPWATCH_DESKTOP_TOKEN": "test-token"}
    process = subprocess.Popen(
        [
            str(executable), "--port", "0", "--frontend", str(frontend),
            "--database", str(temp / "test.sqlite3"), "--data-file", str(temp / "legacy.csv"),
        ],
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
        env=env,
    )
    try:
        lines: queue.Queue[str] = queue.Queue()
        threading.Thread(target=lambda: lines.put(process.stdout.readline()), daemon=True).start()
        try:
            line = lines.get(timeout=30).strip()
        except queue.Empty:
            raise RuntimeError("The bundled API did not start within 30 seconds.") from None
        if not line.startswith("DESKTOP_READY:"):
            raise RuntimeError(f"The bundled API failed to start: {line}")
        port = int(line.split(":")[1])
        url = f"http://127.0.0.1:{port}"
        try:
            urllib.request.urlopen(url + "/api/data", timeout=5)
        except urllib.error.HTTPError as error:
            if error.code != 403:
                raise
        else:
            raise AssertionError("The bundled API allowed an unauthenticated request.")
        request = urllib.request.Request(
            url + "/api/data", headers={"X-Stopwatch-Token": "test-token"}
        )
        with urllib.request.urlopen(request, timeout=5) as response:
            if not isinstance(json.load(response)["values"], dict):
                raise AssertionError("The bundled API returned invalid data.")
        print("Bundled API smoke test passed.")
    finally:
        process.terminate()
        process.wait(timeout=10)
