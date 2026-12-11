"""Checks when a laboratory is published, left out or fails, and the order of the copies."""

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
lab = publish.lab_address

ENV = {
    "PERMITIR_DESPLIEGUE_AWS": "true",
    "AWS_ACCESS_KEY_ID": "temporary",
    "AWS_ACCOUNT_ID": "111111111111",
    "AWS_REGION": "us-east-1",
}
ADDRESS = "https://abc123.execute-api.us-east-1.amazonaws.com/qa"


class FakeAws:
    def __init__(self, failing=(), account="111111111111", apis="abc123"):
        self.failing = failing
        self.account = account
        self.apis = apis
        self.calls = []

    def __call__(self, *arguments):
        self.calls.append(arguments)
        failed = any(word in arguments for word in self.failing)
        text = self.apis if "get-rest-apis" in arguments else self.account
        return SimpleNamespace(returncode=1 if failed else 0, stdout=f"{text}\n", stderr="denied")


def quietly(function, *arguments):
    with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
        return function(*arguments)


class CheckTest(unittest.TestCase):
    def test_a_ready_laboratory_gives_the_address_of_its_api_and_has_its_bucket(self):
        run = FakeAws()

        self.assertEqual(ADDRESS, publish.check(ENV, run))
        self.assertIn("mentora-qa-web-111111111111-us-east-1", run.calls[-1])

    def test_api_url_and_web_bucket_replace_what_is_found(self):
        env = ENV | {"API_URL": "https://api.example.test/", "WEB_BUCKET": "web-bucket"}
        run = FakeAws()

        self.assertEqual("https://api.example.test", publish.check(env, run))
        self.assertIn("web-bucket", run.calls[-1])
        self.assertTrue(all("get-rest-apis" not in call for call in run.calls))

    def test_a_laboratory_that_is_off_is_skipped_without_calling_aws(self):
        run = FakeAws()

        self.assertIsNone(quietly(publish.check, ENV | {"PERMITIR_DESPLIEGUE_AWS": "false"}, run))
        self.assertEqual(run.calls, [])

    def test_a_publication_without_the_address_it_needs_fails(self):
        cases = {
            "needed and off": (ENV | {"PERMITIR_DESPLIEGUE_AWS": "false", "LAB_REQUIRED": "true"}, FakeAws()),
            "no credentials": (ENV | {"AWS_ACCESS_KEY_ID": ""}, FakeAws()),
            "ended session": (ENV, FakeAws(failing=("sts",))),
            "another account": (ENV, FakeAws(account="222222222222")),
            "no region": (ENV | {"AWS_REGION": ""}, FakeAws()),
            "no api deployed": (ENV, FakeAws(apis="")),
            "two apis": (ENV, FakeAws(apis="abc123 def456")),
            "no https address": (ENV | {"API_URL": "/api"}, FakeAws()),
            "bucket out of reach": (ENV, FakeAws(failing=("head-bucket",))),
        }
        for name, (env, run) in cases.items():
            with self.subTest(case=name), self.assertRaises(publish.Misconfigured):
                publish.check(env, run)

    def test_the_api_of_production_is_found_by_its_own_name(self):
        run = FakeAws()

        self.assertEqual("https://abc123.execute-api.us-east-1.amazonaws.com/prod",
                         lab.find(ENV | {"ENTORNO": "prod"}, run))
        self.assertIn("mp-prod-", " ".join(run.calls[-1]))

    def test_the_web_of_production_goes_to_its_own_bucket(self):
        run = FakeAws()
        publish.check(ENV | {"ENTORNO": "prod"}, run)

        self.assertIn("mentora-prod-web-111111111111-us-east-1", run.calls[-1])


class OutputsTest(unittest.TestCase):
    def test_the_path_of_the_web_follows_the_address(self):
        self.assertEqual("/qa/web/", lab.base_path({}, ADDRESS))
        self.assertEqual("/web/", lab.base_path({}, "https://api.example.test"))
        self.assertEqual("/", lab.base_path({"WEB_BASE_PATH": "/"}, ADDRESS))

    def test_a_laboratory_left_out_says_only_that(self):
        self.assertEqual({"ready": "false"}, lab.outputs({}, None))
        self.assertEqual({"ready": "true", "api_url": ADDRESS, "base_path": "/qa/web/"}, lab.outputs({}, ADDRESS))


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


class VerifyTest(unittest.TestCase):
    PAGE = "https://abc123.execute-api.us-east-1.amazonaws.com/qa/web/"
    SCRIPT = "/qa/web/assets/index-1a2b.js"

    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.dist = Path(folder.name)
        self.html = f'<html><script type="module" crossorigin src="{self.SCRIPT}"></script></html>'
        (self.dist / "index.html").write_text(self.html, encoding="utf-8")

    def verify(self, answers):
        self.asked = []

        def get(url):
            self.asked.append(url)
            return answers.get(url, (404, ""))

        return publish.verify(self.dist, ADDRESS, "/qa/web/", get, lambda seconds: None)

    def test_the_page_just_built_and_its_script_have_to_answer(self):
        asset = "https://abc123.execute-api.us-east-1.amazonaws.com" + self.SCRIPT

        self.assertEqual(self.PAGE, self.verify({self.PAGE: (200, self.html), asset: (200, "")}))
        self.assertEqual([self.PAGE, asset], self.asked)

    def test_a_missing_an_old_or_a_broken_page_fails(self):
        for answers in ({}, {self.PAGE: (200, "<html>previous</html>")}, {self.PAGE: (200, self.html)}):
            with self.subTest(answers=answers), self.assertRaises(publish.Misconfigured):
                self.verify(answers)
