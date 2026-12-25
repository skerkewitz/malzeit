"""Tests for the release zip (dev/package.py, ADR-6HK9Y1XX): what it holds, and that the server
starts from it with nothing but Python."""

from __future__ import annotations

import http.client
import importlib.util
import os
import socket
import stat
import subprocess
import sys
import tempfile
import time
import unittest
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))


def load_package():
    spec = importlib.util.spec_from_file_location("package", os.path.join(ROOT, "dev", "package.py"))
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def free_port() -> int:
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


class ReleaseZipTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.package = load_package()
        cls.tmp = tempfile.TemporaryDirectory()
        dist = os.path.join(cls.tmp.name, "dist")
        os.makedirs(os.path.join(dist, "assets"))
        with open(os.path.join(dist, "index.html"), "w") as f:
            f.write("<!doctype html><title>malzeit release</title>")
        with open(os.path.join(dist, "assets", "app.js"), "w") as f:
            f.write("console.log('malzeit')")
        with open(os.path.join(dist, "packages.json"), "w") as f:
            f.write("[]")
        from pathlib import Path

        cls.zip_path = str(cls.package.package(Path(dist), Path(cls.tmp.name) / "out"))
        cls.folder = "malzeit-%s" % cls.package.version()

    @classmethod
    def tearDownClass(cls):
        cls.tmp.cleanup()

    def test_named_after_the_version(self):
        self.assertTrue(self.zip_path.endswith(os.sep + self.folder + ".zip"))

    def test_holds_the_start_scripts_the_server_and_the_built_app(self):
        with zipfile.ZipFile(self.zip_path) as zf:
            names = set(zf.namelist())
        for name in [
            "malzeit.sh",
            "malzeit.cmd",
            "README.md",
            "LICENSE",
            "LICENSE-lucide",
            "LICENSE-mermaid",
            "LICENSE-packages",
            "server/run.py",
            "server/malzeit_server/__init__.py",
            "server/malzeit_server/rooms.py",
            "agent/malzeit-room/SKILL.md",
            "agent/malzeit-room/room.py",
            "agent/malzeit-room/board.py",
            "agent/malzeit-room/objects.py",
            "agent/malzeit-room/objects.json",
            "web/dist/index.html",
            "web/dist/assets/app.js",
        ]:
            self.assertIn("%s/%s" % (self.folder, name), names)
        # One folder, without the tests, caches, sources of the browser app, user guide or development files.
        self.assertTrue(all(n.startswith(self.folder + "/") for n in names))
        self.assertNotIn(self.folder + "/web/dist/packages.json", names)
        for part in ["/tests/", "__pycache__", "/web/src/", "/node_modules/", "/dev/", "/openspec/", "/guide/", ".pyc"]:
            self.assertFalse([n for n in names if part in n], part)

    def test_start_script_stays_executable(self):
        with zipfile.ZipFile(self.zip_path) as zf:
            mode = zf.getinfo(self.folder + "/malzeit.sh").external_attr >> 16
        self.assertTrue(mode & stat.S_IXUSR)

    def test_the_server_starts_from_the_unpacked_zip(self):
        target = os.path.join(self.tmp.name, "unpacked")
        with zipfile.ZipFile(self.zip_path) as zf:
            zf.extractall(target)
        port = free_port()
        run = os.path.join(target, self.folder, "server", "run.py")
        server = subprocess.Popen(
            [sys.executable, run, "--host", "127.0.0.1", "--port", str(port)],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
        )
        try:
            body = b""
            for _ in range(100):
                try:
                    conn = http.client.HTTPConnection("127.0.0.1", port, timeout=2)
                    conn.request("GET", "/")
                    body = conn.getresponse().read()
                    conn.close()
                    break
                except OSError:
                    time.sleep(0.05)
            self.assertIn(b"malzeit release", body)
        finally:
            server.terminate()
            server.wait(timeout=5)

    def test_refuses_to_pack_without_a_build(self):
        from pathlib import Path

        with self.assertRaises(SystemExit):
            self.package.package(Path(self.tmp.name) / "missing", Path(self.tmp.name) / "none")


if __name__ == "__main__":
    unittest.main()
