"""Checks what goes to the release of downloads, what is kept and what the web is built with."""

import contextlib
import hashlib
import importlib.util
import io
import json
from pathlib import Path
import tempfile
from types import SimpleNamespace
import unittest


ROOT = Path(__file__).resolve().parents[3]
spec = importlib.util.spec_from_file_location("publish_downloads", ROOT / ".github/scripts/publish-downloads.py")
downloads = importlib.util.module_from_spec(spec)
spec.loader.exec_module(downloads)

ENV = {"BRANCH": "qa", "GITHUB_REPOSITORY": "example/clients", "GITHUB_SHA": "abc1234"}
BASE = "https://github.com/example/clients/releases/download/descargas-qa"
OLD = {"version": "0.1.0-rc.1", "sha256": "a" * 64}


class FakeGh:
    """A release in memory: assets is None while it does not exist."""

    def __init__(self, assets=None, failing=()):
        self.assets = assets
        self.failing = failing
        self.calls = []

    def __call__(self, *arguments):
        self.calls.append(arguments)
        action = arguments[1]
        last = Path(arguments[-1])
        if action in self.failing or (action == "upload" and last.name in self.failing):
            return SimpleNamespace(returncode=1, stdout="", stderr="denied")
        text = ""
        if action == "view":
            if self.assets is None:
                return SimpleNamespace(returncode=1, stdout="", stderr="release not found")
            text = json.dumps({"assets": [{"name": name} for name in self.assets]})
        elif action == "create":
            self.assets = {}
        elif action == "download":
            (last / downloads.MANIFEST).write_bytes(self.assets[downloads.MANIFEST])
        elif action == "upload":
            self.assets[last.name] = last.read_bytes()
        return SimpleNamespace(returncode=0, stdout=text, stderr="")

    def manifest(self):
        return json.loads(self.assets[downloads.MANIFEST])


def release_with(manifest):
    return {downloads.MANIFEST: json.dumps(manifest).encode()} | {name: b"old" for name in manifest}


def quietly(function, *arguments):
    with contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
        return function(*arguments)


class PublishTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.folder = Path(folder.name)

    def build(self, subfolder, name, content=b"new"):
        (self.folder / subfolder).mkdir(exist_ok=True)
        (self.folder / subfolder / name).write_bytes(content)

    def build_all(self):
        self.build("android", "mentorapredict-0.1.0-rc.2-57.apk", b"apk")
        self.build("android", "mentorapredict-0.1.0-rc.2-57.apk.sha256")
        self.build("escritorio-A", "MentoraPredict-Setup-0.1.0-rc.2.exe", b"installer of A")
        self.build("escritorio-C", "MentoraPredict-Setup-0.1.0-rc.2.exe", b"installer of C")

    def test_the_first_publication_creates_a_pre_release_that_is_never_the_latest(self):
        self.build_all()
        run = FakeGh()

        quietly(downloads.publish, self.folder, ENV, run)

        create = next(call for call in run.calls if call[1] == "create")
        self.assertEqual("descargas-qa", create[2])
        self.assertIn("--prerelease", create)
        self.assertIn("--latest=false", create)
        self.assertIn("abc1234", create)

    def test_the_files_get_stable_names_and_the_manifest_says_version_and_checksum(self):
        self.build_all()
        run = FakeGh()

        quietly(downloads.publish, self.folder, ENV, run)

        self.assertEqual(b"apk", run.assets["MentoraPredict.apk"])
        self.assertEqual(b"installer of C", run.assets["MentoraPredict-Setup-C.exe"])
        self.assertEqual({"MentoraPredict.apk", "MentoraPredict-Setup-A.exe", "MentoraPredict-Setup-C.exe"},
                         set(run.manifest()))
        self.assertEqual({"version": "0.1.0-rc.2", "sha256": hashlib.sha256(b"apk").hexdigest()},
                         run.manifest()["MentoraPredict.apk"])
        uploads = [call for call in run.calls if call[1] == "upload"]
        self.assertTrue(all("--clobber" in call for call in uploads))
        self.assertEqual(downloads.MANIFEST, Path(uploads[-1][-1]).name)

    def test_production_goes_to_its_own_release(self):
        self.build("escritorio-B", "MentoraPredict-Setup-0.1.0.exe")
        run = FakeGh()

        quietly(downloads.publish, self.folder, ENV | {"BRANCH": "main"}, run)

        self.assertTrue(all(call[2] == "descargas-prod" for call in run.calls))
        self.assertEqual("0.1.0", run.manifest()["MentoraPredict-Setup-B.exe"]["version"])

    def test_a_build_that_failed_keeps_the_entry_of_the_previous_publication(self):
        self.build("android", "mentorapredict-0.1.0-rc.2-57.apk")
        run = FakeGh(release_with({"MentoraPredict.apk": OLD, "MentoraPredict-Setup-A.exe": OLD}))

        quietly(downloads.publish, self.folder, ENV, run)

        self.assertEqual(OLD, run.manifest()["MentoraPredict-Setup-A.exe"])
        self.assertEqual("0.1.0-rc.2", run.manifest()["MentoraPredict.apk"]["version"])
        self.assertTrue(all(call[1] != "create" for call in run.calls))

    def test_a_file_that_is_not_uploaded_is_no_longer_offered_and_the_job_fails(self):
        self.build_all()
        run = FakeGh(release_with({"MentoraPredict.apk": OLD}), failing=("MentoraPredict.apk",))

        with self.assertRaises(downloads.Misconfigured):
            quietly(downloads.publish, self.folder, ENV, run)

        self.assertEqual({"MentoraPredict-Setup-A.exe", "MentoraPredict-Setup-C.exe"}, set(run.manifest()))

    def test_nothing_built_leaves_github_alone(self):
        run = FakeGh()

        self.assertEqual([], quietly(downloads.publish, self.folder, ENV, run))
        self.assertEqual([], run.calls)

    def test_nothing_is_uploaded_without_the_previous_publication(self):
        self.build_all()
        cases = {
            "release out of reach": FakeGh(failing=("view", "create")),
            "manifest out of reach": FakeGh(release_with({"MentoraPredict.apk": OLD}), failing=("download",)),
        }
        for name, run in cases.items():
            with self.subTest(case=name):
                with self.assertRaises(downloads.Misconfigured):
                    quietly(downloads.publish, self.folder, ENV, run)
                self.assertTrue(all(call[1] != "upload" for call in run.calls))

    def test_a_manifest_that_is_not_valid_is_written_again(self):
        self.build("android", "mentorapredict-0.1.0-rc.2-57.apk")
        run = FakeGh({downloads.MANIFEST: b"not json"})

        quietly(downloads.publish, self.folder, ENV, run)

        self.assertEqual(["MentoraPredict.apk"], list(run.manifest()))

    def test_a_file_with_another_name_or_two_files_of_an_application_fail(self):
        for names in (["app-release.apk"], ["mentorapredict-0.1.0-1.apk", "mentorapredict-0.1.0-2.apk"]):
            with self.subTest(names=names):
                for name in names:
                    self.build("android", name)
                with self.assertRaises(downloads.Misconfigured):
                    quietly(downloads.publish, self.folder, ENV, FakeGh())
                for name in names:
                    (self.folder / "android" / name).unlink()

    def test_only_qa_and_main_publish(self):
        with self.assertRaises(downloads.Misconfigured):
            downloads.publish(self.folder, ENV | {"BRANCH": "dev"}, FakeGh())


class SettingsTest(unittest.TestCase):
    MANIFEST = {
        "MentoraPredict.apk": {"version": "0.1.0-rc.2", "sha256": "1" * 64},
        "MentoraPredict-Setup-A.exe": {"version": "0.1.0-rc.2", "sha256": "2" * 64},
        "MentoraPredict-Setup-B.exe": {"version": "0.1.0-rc.1", "sha256": "3" * 64},
    }

    def settings(self, manifest, lab="B", branch="qa"):
        self.asked = []

        def get(url):
            self.asked.append(url)
            if isinstance(manifest, Exception):
                raise manifest
            return manifest if isinstance(manifest, str) else json.dumps(manifest)

        return quietly(downloads.settings, ENV | {"LAB": lab, "BRANCH": branch}, get)

    def test_the_web_of_a_laboratory_gets_the_apk_and_its_own_installer(self):
        self.assertEqual({
            "VITE_ANDROID_APK_URL": f"{BASE}/MentoraPredict.apk",
            "VITE_ANDROID_VERSION": "0.1.0-rc.2",
            "VITE_ANDROID_SHA256": "1" * 64,
            "VITE_DESKTOP_URL": f"{BASE}/MentoraPredict-Setup-B.exe",
            "VITE_DESKTOP_VERSION": "0.1.0-rc.1",
            "VITE_DESKTOP_SHA256": "3" * 64,
        }, self.settings(self.MANIFEST))
        self.assertEqual([f"{BASE}/descargas.json"], self.asked)

    def test_only_what_is_published_is_set(self):
        values = self.settings(self.MANIFEST, lab="C")

        self.assertEqual({"VITE_ANDROID_APK_URL", "VITE_ANDROID_VERSION", "VITE_ANDROID_SHA256"}, set(values))

    def test_main_reads_the_release_of_production(self):
        values = self.settings(self.MANIFEST, lab="A", branch="main")

        self.assertIn("/descargas-prod/MentoraPredict-Setup-A.exe", values["VITE_DESKTOP_URL"])

    def test_a_release_or_a_manifest_that_cannot_be_read_does_not_fail_the_web(self):
        for manifest in (OSError("404"), "not json", "[]"):
            with self.subTest(manifest=manifest):
                self.assertEqual({}, self.settings(manifest))

    def test_a_value_that_would_write_another_variable_is_left_out(self):
        manifest = {
            "MentoraPredict.apk": {"version": "1.0.0\nVITE_API_BASE_URL=x", "sha256": "1" * 64},
            "MentoraPredict-Setup-B.exe": {"version": "1.0.0", "sha256": "short"},
        }

        self.assertEqual({}, self.settings(manifest))


class MainTest(unittest.TestCase):
    def test_the_settings_are_written_for_the_next_steps(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        output = Path(folder.name) / "env"
        original = downloads.settings
        self.addCleanup(setattr, downloads, "settings", original)
        downloads.settings = lambda env: {"VITE_DESKTOP_VERSION": "1.0.0"}

        self.assertEqual(0, downloads.main(["settings"], {"GITHUB_ENV": str(output)}))
        self.assertEqual("VITE_DESKTOP_VERSION=1.0.0\n", output.read_text(encoding="utf-8"))

    def test_an_unknown_command_fails(self):
        self.assertEqual(1, quietly(downloads.main, ["publish"], {}))


if __name__ == "__main__":
    unittest.main()
