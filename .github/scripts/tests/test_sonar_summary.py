"""Checks what the summary of the SonarQube analysis shows."""

import importlib.util
from pathlib import Path
import unittest


ROOT = Path(__file__).resolve().parents[3]
spec = importlib.util.spec_from_file_location("sonar_summary", ROOT / ".github/scripts/sonar-summary.py")
summary = importlib.util.module_from_spec(spec)
spec.loader.exec_module(summary)


class SonarSummaryTest(unittest.TestCase):
    def test_the_analysis_and_the_summary_name_the_same_project(self):
        properties = (ROOT / "sonar-project.properties").read_text(encoding="utf-8")

        self.assertIn(f"sonar.projectKey={summary.PROJECT}\n", properties)

    def test_the_scanner_works_in_the_repository_where_the_summary_reads(self):
        workflow = (ROOT / ".github/workflows/sast.yml").read_text(encoding="utf-8")

        # The folder of the image cannot be written by the user of the runner, and dies with it.
        self.assertIn("--env SCANNER_WORKDIR_PATH=/usr/src/.scannerwork ", workflow)
        self.assertIn("-f .scannerwork/report-task.txt", workflow)

    def test_shows_which_condition_of_the_gate_failed(self):
        text = summary.table({"status": "ERROR", "conditions": [
            {"metricKey": "new_vulnerabilities", "status": "ERROR", "actualValue": "1", "errorThreshold": "0"}]},
            "https://sonar.example/")

        self.assertIn("**❌ No se cumple** (ERROR).", text)
        self.assertIn("| Vulnerabilidades nuevas | 1 | máximo 0 | ❌ |", text)

    def test_lists_each_finding_with_its_file_and_line(self):
        text = summary.findings("Vulnerabilidades abiertas", {"paging": {"total": 1}, "issues": [
            {"severity": "BLOCKER", "component": "mentorapredict-clients:web/src/a.ts", "line": 7,
             "rule": "typescript:S1541", "message": "Reduce this function."}]})

        self.assertIn("| Bloqueante | `web/src/a.ts:7` | `typescript:S1541` | Reduce this function. |", text)


if __name__ == "__main__":
    unittest.main()
