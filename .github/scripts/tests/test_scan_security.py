"""Checks the security gates and their exceptions. Docker is not needed."""

import datetime
import importlib.util
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch


SCRIPT = Path(__file__).resolve().parents[1] / "scan-security.py"
SPEC = importlib.util.spec_from_file_location("scan_security", SCRIPT)
assert SPEC and SPEC.loader
SCAN = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(SCAN)

class GateTest(unittest.TestCase):
    def test_report_without_findings_passes(self):
        self.assertTrue(SCAN.gate("clean", {"Results": [{"Target": "app.jar"}]}, None))
        self.assertTrue(SCAN.gate("empty", {}, None))

    def test_findings_block_and_never_print_secret_values(self):
        report = {"Results": [
            {"Target": "app.jar", "Vulnerabilities": [{
                "Severity": "HIGH", "VulnerabilityID": "CVE-1", "PkgName": "lib",
                "InstalledVersion": "1", "FixedVersion": "2"}]},
            {"Target": "settings.env", "Secrets": [{
                "RuleID": "github-pat", "StartLine": 1, "Match": "SENSITIVE"}]}]}
        self.assertFalse(SCAN.gate("dirty", report, None))
        lines = SCAN.findings(report)
        self.assertEqual(len(lines), 2)
        self.assertNotIn("SENSITIVE", "".join(lines))

    def test_failed_trivy_run_is_an_error_and_not_a_pass(self):
        with tempfile.TemporaryDirectory() as temp:
            with patch.object(SCAN.subprocess, "run") as run:
                run.return_value.returncode = 1
                with self.assertRaises(SCAN.ScanError):
                    SCAN.trivy(Path(temp), "fs", SCAN.SECRET_ARGS, "/work/repository")


class DependenciesTest(unittest.TestCase):
    def scan(self, results):
        with patch.object(SCAN, "copy_tracked"), patch.object(SCAN, "trivy") as trivy:
            trivy.return_value = {"Results": results}
            return SCAN.scan_dependencies(Path("."), Path("."), None, [])

    def test_lock_file_without_findings_passes(self):
        self.assertTrue(self.scan([{"Target": "pnpm-lock.yaml", "Class": "lang-pkgs"}]))

    def test_vulnerable_dependency_blocks(self):
        self.assertFalse(self.scan([{
            "Target": "pnpm-lock.yaml", "Class": "lang-pkgs", "Vulnerabilities": [{
                "Severity": "HIGH", "VulnerabilityID": "CVE-1", "PkgName": "lib",
                "InstalledVersion": "1", "FixedVersion": "2"}]}]))

    def test_report_only_findings_pass_and_stay_visible(self):
        report = {"Results": [{"Target": "pnpm-lock.yaml", "Vulnerabilities": [{
            "Severity": "HIGH", "VulnerabilityID": "CVE-1", "PkgName": "lib",
            "InstalledVersion": "1", "FixedVersion": "2"}]}]}
        with tempfile.TemporaryDirectory() as temp:
            summary = Path(temp) / "summary.md"
            with patch.dict(SCAN.os.environ, {"GITHUB_STEP_SUMMARY": str(summary)}, clear=True):
                self.assertTrue(SCAN.gate("dirty", report, None, blocking=False))
            self.assertIn("CVE-1", summary.read_text(encoding="utf-8"))

    def test_no_analysed_lock_file_is_an_error_and_not_a_pass(self):
        with self.assertRaisesRegex(SCAN.ScanError, "did not analyse any lock file"):
            self.scan([])


class ExceptionsTest(unittest.TestCase):
    TODAY = datetime.date(2027, 1, 1)

    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.file = Path(temp.name) / "exceptions.json"

    def load(self, *entries, text=None):
        content = text or json.dumps({"vulnerabilities": list(entries), "secrets": []})
        self.file.write_text(content, encoding="utf-8")
        return SCAN.load_exceptions(self.file, self.TODAY)

    def entry(self, **changes):
        return {"id": "CVE-2027-1", "statement": "Not reachable (MPC-1)",
                "expired_at": "2027-02-01", **changes}

    def test_repository_file_is_valid(self):
        today = datetime.datetime.now(datetime.timezone.utc).date()
        SCAN.load_exceptions(SCAN.EXCEPTIONS_FILE, today)

    def test_id_reason_and_expiry_are_required(self):
        for field in ("id", "statement", "expired_at"):
            entry = self.entry()
            del entry[field]
            with self.subTest(field=field):
                with self.assertRaisesRegex(SCAN.ScanError, f"missing: {field}"):
                    self.load(entry)

    def test_rejects_invalid_values_and_unknown_fields(self):
        for changes in ({"id": ""}, {"id": "a b"}, {"statement": "   "},
                        {"statement": "two\n::error::lines"}, {"expired_at": "tomorrow"},
                        {"expired_at": None}, {"paths": []}, {"expiredAt": "2027-01-02"}):
            with self.subTest(changes=changes):
                with self.assertRaises(SCAN.ScanError):
                    self.load(self.entry(**changes))

    def test_duration_is_limited_to_90_days(self):
        self.assertTrue(self.load(self.entry(expired_at="2027-04-01"))[0]["active"])
        with self.assertRaisesRegex(SCAN.ScanError, "more than 90 days"):
            self.load(self.entry(expired_at="2027-04-02"))

    def test_expired_entries_are_not_applied(self):
        loaded = self.load(self.entry(expired_at="2027-01-01"))
        self.assertFalse(loaded[0]["active"])
        self.assertNotIn("CVE-2027-1", SCAN.ignore_file(loaded))

    def test_every_exception_is_listed(self):
        loaded = self.load(self.entry(), self.entry(id="CVE-2027-2", expired_at="2026-12-31"))
        reports = self.file.parent / "reports"
        with patch.dict(SCAN.os.environ, {}, clear=True):
            SCAN.show_exceptions(loaded, reports)
        listed = (reports / "exceptions.txt").read_text(encoding="utf-8")
        self.assertIn("ACTIVE vulnerabilities CVE-2027-1 until 2027-02-01", listed)
        self.assertIn("EXPIRED (not applied) vulnerabilities CVE-2027-2", listed)

    def test_active_entries_reach_trivy_with_an_unquoted_date(self):
        text = SCAN.ignore_file(self.load(self.entry(paths=["app.jar"])))
        self.assertIn('- id: "CVE-2027-1"', text)
        self.assertIn("expired_at: 2027-02-01\n", text)
        self.assertIn('paths: ["app.jar"]', text)
        self.assertIn("secrets: []", text)

    def test_rejects_duplicated_keys_and_unknown_sections(self):
        for text in ('{"vulnerabilities": [], "vulnerabilities": [], "secrets": []}',
                     '{"vulnerabilities": [], "secrets": [], "licenses": []}'):
            with self.subTest(text=text):
                with self.assertRaises(SCAN.ScanError):
                    self.load(text=text)


if __name__ == "__main__":
    unittest.main()
