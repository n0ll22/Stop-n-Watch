import http.client
import json
import sys
import tempfile
import threading
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import local_server


class DesktopServerTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        root = Path(self.temp.name)
        frontend = root / "frontend"
        frontend.mkdir()
        (frontend / "index.html").write_text("<html>desktop</html>", encoding="utf-8")
        (frontend / "app.js").write_text("export {};", encoding="utf-8")
        with patch.object(local_server, "SEED_CSV", root / "missing.csv"):
            local_server.initialize_database(root / "test.sqlite3", root / "legacy.csv")

        class Handler(local_server.BloodSugarHandler):
            database_file = root / "test.sqlite3"
            frontend_dir = frontend / ".." / "frontend"
            desktop_token = "test-token"

            def log_message(self, format_string, *args):
                pass

        self.server = local_server.ThreadingHTTPServer(("127.0.0.1", 0), Handler)
        self.thread = threading.Thread(target=self.server.serve_forever)
        self.thread.start()

    def tearDown(self):
        self.server.shutdown()
        self.server.server_close()
        self.thread.join()
        self.temp.cleanup()

    def request(self, path, token=None, method="GET", body=None):
        headers = {"X-Stopwatch-Token": token} if token else {}
        if body is not None:
            headers["Content-Type"] = "application/json"
            body = json.dumps(body)
        connection = http.client.HTTPConnection("127.0.0.1", self.server.server_port)
        try:
            connection.request(method, path, body=body, headers=headers)
            response = connection.getresponse()
            return response.status, response.getheader("Content-Type"), response.read()
        finally:
            connection.close()

    def test_desktop_requires_token_for_frontend_and_api(self):
        self.assertEqual(self.request("/")[0], 403)
        self.assertEqual(self.request("/api/data", "wrong")[0], 403)
        self.assertEqual(self.request("/api/data", "test-token")[0], 200)

    def test_frontend_and_routes(self):
        for path in ("/", "/calendar"):
            status, _, body = self.request(path, "test-token")
            self.assertEqual(status, 200)
            self.assertIn(b"desktop", body)
        status, content_type, _ = self.request("/app.js", "test-token")
        self.assertEqual((status, content_type), (200, "text/javascript"))
        self.assertEqual(self.request("/missing.js", "test-token")[0], 404)
        self.assertEqual(self.request("/%2e%2e/test.sqlite3", "test-token")[0], 404)

    def test_migration_uses_stable_desktop_source(self):
        for source in ("http://127.0.0.1:1111", "http://127.0.0.1:2222"):
            status, _, body = self.request(
                "/api/data/migrate", "test-token", "POST", {"source": source, "data": {}}
            )
            self.assertEqual(status, 200)
            imported = json.loads(body)["imported"]
            self.assertEqual(imported, source.endswith(":1111"))


if __name__ == "__main__":
    unittest.main()
