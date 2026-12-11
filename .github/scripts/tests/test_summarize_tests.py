"""Checks how the tests of each package are counted from the log of Turborepo."""

import importlib.util
from pathlib import Path
import unittest


ROOT = Path(__file__).resolve().parents[3]
spec = importlib.util.spec_from_file_location("summarize_tests", ROOT / ".github/scripts/summarize-tests.py")
summary = importlib.util.module_from_spec(spec)
spec.loader.exec_module(summary)

LOG = """@mentorapredict/web:test:  Test Files  1 failed | 3 passed (4)
@mentorapredict/web:test:       Tests  [31m1 failed[39m | [32m20 passed[39m | 2 skipped (23)
@mentorapredict/mobile:test: Test Suites: 2 passed, 2 total
@mentorapredict/mobile:test: Tests:       1 todo, 8 passed, 9 total
@mentorapredict/web:e2e:   1 flaky
@mentorapredict/web:e2e:   2 skipped
@mentorapredict/web:e2e:   12 passed (1.2m)
@mentorapredict/web:build: 3 passed
a line of no task: 5 passed
"""


class SummaryTest(unittest.TestCase):
    def test_vitest_jest_and_playwright_are_added_up_by_package(self):
        self.assertEqual({"@mentorapredict/web": {"passed": 33, "failed": 1, "skipped": 4},
                          "@mentorapredict/mobile": {"passed": 8, "failed": 0, "skipped": 1}},
                         summary.count(LOG))

    def test_the_table_has_a_total_and_says_when_nothing_ran(self):
        self.assertIn("| **Total** | **41** | **1** | **5** |", summary.table("Pruebas", summary.count(LOG)))
        self.assertIn("No se ejecutó ninguna prueba", summary.table("Pruebas", {}))
