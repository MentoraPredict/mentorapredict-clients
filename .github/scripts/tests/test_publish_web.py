"""Checks when publish-web.py publishes, skips or fails, and the order of the copies."""

import contextlib
import importlib.util
import io
from pathlib import Path
import tempfile
from types import SimpleNamespace
import unittest


ROOT = Path(__file__).resolve().parents[3]
spec = importlib.util.spec_from_file_location("publish_web", ROOT / ".github/scripts/publish-web.py")
publish = importlib.util.module_from_spec(spec)
spec.loader.exec_module(publish)

ENV = {
    "PERMITIR_DESPLIEGUE_AWS": "true",
    "AWS_ACCESS_KEY_ID": "temporary",
    "AWS_ACCOUNT_ID": "111111111111",
    "WEB_BUCKET": "web-bucket",
    "VITE_API_BASE_URL": "https://api.example.test",
}


class FakeAws:
    def __init__(self, failing=(), account="111111111111"):
        self.failing = failing
        self.account = account
        self.calls = []

    def __call__(self, *arguments):
        self.calls.append(arguments)
        failed = any(word in arguments for word in self.failing)
        return SimpleNamespace(returncode=1 if failed else 0, stdout=f"{self.account}\n", stderr="denied")


def quietly(function, *arguments):
    with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
        return function(*arguments)


class CheckTest(unittest.TestCase):
    def test_a_ready_laboratory_receives_the_web(self):
        self.assertTrue(publish.check(ENV, FakeAws()))

    def test_a_laboratory_that_is_off_is_skipped_without_calling_aws(self):
        for change in ({"PERMITIR_DESPLIEGUE_AWS": "false"}, {"AWS_ACCESS_KEY_ID": ""}):
            with self.subTest(change=change):
                run = FakeAws()
                self.assertFalse(quietly(publish.check, ENV | change, run))
                self.assertEqual(run.calls, [])

    def test_an_ended_session_is_skipped(self):
        self.assertFalse(quietly(publish.check, ENV, FakeAws(failing=("sts",))))

    def test_a_laboratory_that_is_on_but_badly_configured_fails(self):
        cases = {
            "another account": (ENV, FakeAws(account="222222222222")),
            "no bucket name": (ENV | {"WEB_BUCKET": ""}, FakeAws()),
            "no https address": (ENV | {"VITE_API_BASE_URL": "/api"}, FakeAws()),
            "bucket out of reach": (ENV, FakeAws(failing=("head-bucket",))),
        }
        for name, (env, run) in cases.items():
            with self.subTest(case=name), self.assertRaises(publish.Misconfigured):
                publish.check(env, run)


class UploadTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.dist = Path(folder.name)
        (self.dist / "assets").mkdir()
        (self.dist / "index.html").write_text("<html></html>", encoding="utf-8")

    def test_the_hashed_files_go_first_and_the_page_goes_last(self):
        run = FakeAws()
        publish.upload(self.dist, "web-bucket", run)

        self.assertEqual([call[3] for call in run.calls],
                         ["s3://web-bucket/assets", "s3://web-bucket", "s3://web-bucket/index.html"])
        self.assertIn(publish.FOREVER, run.calls[0])
        self.assertIn(publish.ALWAYS_ASK, run.calls[-1])
        self.assertTrue(all("rm" not in call and "--delete" not in call for call in run.calls))

    def test_a_failed_copy_stops_before_the_page_is_replaced(self):
        run = FakeAws(failing=("s3://web-bucket/assets",))
        with self.assertRaises(publish.Misconfigured):
            quietly(publish.upload, self.dist, "web-bucket", run)
        self.assertEqual(len(run.calls), 1)

    def test_nothing_is_copied_without_a_build(self):
        run = FakeAws()
        with self.assertRaises(publish.Misconfigured):
            publish.upload(self.dist / "missing", "web-bucket", run)
        self.assertEqual(run.calls, [])


if __name__ == "__main__":
    unittest.main()
