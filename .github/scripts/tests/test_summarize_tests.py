"""Checks how the tests are counted from the log of Turborepo and how the report is written."""

import importlib.util
import json
from pathlib import Path
import tempfile
import unittest


ROOT = Path(__file__).resolve().parents[3]
spec = importlib.util.spec_from_file_location("summarize_tests", ROOT / ".github/scripts/summarize-tests.py")
summary = importlib.util.module_from_spec(spec)
spec.loader.exec_module(summary)

# Lines copied from real runs of Vitest, Jest and Playwright through Turborepo.
UNIT_LOG = """::group::@mentorapredict/mobile:test
@mentorapredict/mobile:test: cache hit, replaying logs 0bc2e69d4e9a9829
@mentorapredict/mobile:test: PASS Android src/config.test.ts
@mentorapredict/mobile:test:   settings
@mentorapredict/mobile:test:     ✓ reads the address (6 ms)
@mentorapredict/mobile:test: PASS Android src/screens/SignInScreen.test.tsx (12.5 s)
@mentorapredict/mobile:test:   sign-in screen
@mentorapredict/mobile:test:     ✓ offers the methods (30 ms)
@mentorapredict/mobile:test:     ○ skipped keeps the session
@mentorapredict/mobile:test: Test Suites: 12 passed, 12 total
@mentorapredict/mobile:test: Tests:       1 skipped, 72 passed, 73 total
@mentorapredict/mobile:test: Time:        124.495 s, estimated 514 s
::endgroup::
@mentorapredict/web:test:  ✓ src/api/client.test.ts (13 tests) 50ms
@mentorapredict/web:test:  ❯ features/a/Settings.test.tsx (26 tests | 1 failed | 2 skipped) 13383ms
@mentorapredict/web:test:      × starts empty 14ms
@mentorapredict/web:test:       Tests  1 failed | 36 passed | 2 skipped (39)
@mentorapredict/core:test:  FAIL  src/access.test.ts > access > falla a propósito
@mentorapredict/core:test: \x1b[2m Test Files \x1b[22m \x1b[1m\x1b[31m1 failed\x1b[39m | 10 passed (11)
@mentorapredict/core:test: \x1b[2m      Tests \x1b[22m \x1b[31m1 failed\x1b[39m | 94 passed | 1 skipped (96)
@mentorapredict/core:test: \x1b[2m   Duration \x1b[22m 6.19s\x1b[2m (transform 1.37s)\x1b[22m
@mentorapredict/core:test: All files          |   91.94 |       79 |   85.71 |   94.44 |
@mentorapredict/web:build: Tests 3 passed
a line of no task: 5 passed
"""

BROWSER_LOG = """@mentorapredict/web:e2e:   1) [escritorio] › e2e/entry.e2e.ts:3:1 › opens ────────
@mentorapredict/web:e2e:   1 failed
@mentorapredict/web:e2e:     [escritorio] › e2e/entry.e2e.ts:3:1 › opens ───────────
@mentorapredict/web:e2e:   1 flaky
@mentorapredict/web:e2e:     [movil] › e2e/session.e2e.ts:9:1 › signs out ──────────
@mentorapredict/web:e2e:   2 skipped
@mentorapredict/web:e2e:   12 passed (1.2m)
"""

SUCCESS = {"CAMBIOS": "success", "SECRETOS": "success", "LINT": "success", "VERIFICAR": "success",
           "E2E": "skipped", "HAY": "true", "HAY_E2E": "false", "APK": "false",
           "PAQUETES": "@mentorapredict/core"}


def report(env: dict, *results: dict) -> str:
    with tempfile.TemporaryDirectory() as folder:
        for number, data in enumerate(results):
            path = Path(folder, str(number), summary.FILE_NAME)
            path.parent.mkdir()
            path.write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
        return summary.report(Path(folder), env)


class SummaryTest(unittest.TestCase):
    def test_vitest_and_jest_are_counted_by_package_with_failures_and_coverage(self):
        data = summary.collect("unitarias", UNIT_LOG)
        modules = {part["name"]: part for part in data["modules"]}
        core, mobile = modules["@mentorapredict/core"], modules["@mentorapredict/mobile"]
        self.assertEqual((96, 1, 1, False), (core["tests"], core["failed"], core["skipped"], core["cached"]))
        self.assertEqual((73, 0, True), (mobile["tests"], mobile["failed"], mobile["cached"]))
        self.assertEqual({"tests": 26, "failed": 1, "skipped": 2},
                         modules["@mentorapredict/web"]["component"])
        self.assertEqual({"tests": 2, "failed": 0, "skipped": 1}, mobile["component"])
        self.assertEqual({"tests": 0, "failed": 0, "skipped": 0}, core["component"])
        self.assertEqual([{"module": "@mentorapredict/core",
                           "test": "src/access.test.ts > access > falla a propósito"}], data["failures"])
        self.assertEqual(94.44, data["coverage"][0]["lines"])

    def test_playwright_results_are_added_up_and_only_the_failed_tests_are_listed(self):
        data = summary.collect("navegador", BROWSER_LOG)
        web = data["modules"][0]
        self.assertEqual((16, 1, 2, 1, 72.0),
                         (web["tests"], web["failed"], web["skipped"], web["flaky"], web["seconds"]))
        self.assertEqual(["[escritorio] › e2e/entry.e2e.ts:3:1 › opens"],
                         [failure["test"] for failure in data["failures"]])

    def test_a_failed_test_is_listed_also_without_a_browser_project(self):
        log = """@mentorapredict/web:e2e:   1 failed
@mentorapredict/web:e2e:     e2e/a.e2e.ts:3:1 › opens ──────
@mentorapredict/web:e2e:   1 passed (5.3s)
"""
        self.assertEqual(["e2e/a.e2e.ts:3:1 › opens"],
                         [failure["test"] for failure in summary.collect("navegador", log)["failures"]])

    def test_the_report_has_the_tables_of_a_run_with_failures(self):
        env = {**SUCCESS, "VERIFICAR": "failure", "E2E": "failure", "HAY_E2E": "true"}
        text = report(env, summary.collect("unitarias", UNIT_LOG), summary.collect("navegador", BROWSER_LOG))
        self.assertIn("**❌ Con fallos:** 4 · Tipos, pruebas y compilación, 5 · E2E.", text)
        self.assertIn("| Unitarias | ❌ Falló | 180 | 178 | 1 | 1 |", text)
        self.assertIn("| De componentes (pantallas) | ❌ Falló | 28 | 24 | 1 | 3 |", text)
        self.assertIn("| Funcionales y de extremo a extremo | ❌ Falló | 16 | 13 | 1 | 2 |", text)
        self.assertIn("| Contrato con los servicios (Pact) | ⚪ Todavía no existe |", text)
        self.assertIn("| mobile | 71 | 2 | – | 73 | 0 | 1 | 124.5 s | sin cambios: resultado guardado |", text)
        self.assertIn("| web | 13 | 26 | 16 | 55 | 2 | 4 | 72.0 s | Inestables (pasaron al reintentar): 1 |", text)
        self.assertIn("| core | ✅ 94.44 % | ❌ 79.00 % |", text)
        self.assertIn("- web: `[escritorio] › e2e/entry.e2e.ts:3:1 › opens`", text)

    def test_the_report_says_why_a_job_was_skipped(self):
        text = report(SUCCESS)
        self.assertIn("**✅ Ningún trabajo falló.**", text)
        self.assertIn("| Unitarias | ✅ Correcto (sin pruebas) |", text)
        self.assertIn("| 5 · E2E | ⚪ Omitido: solo en PR a qa o main, o si cambian las pruebas |", text)
        self.assertNotIn("### Por aplicación", text)
        broken = report({**SUCCESS, "CAMBIOS": "failure", "LINT": "skipped", "VERIFICAR": "skipped"})
        self.assertIn("| 3 · ESLint | ⚪ Omitido: falló un trabajo anterior |", broken)
