"""Checks how the tests are counted from the log of Turborepo and how the report is written."""

import importlib.util
import json
import os
from pathlib import Path
import tempfile
import unittest


ROOT = Path(__file__).resolve().parents[3]
spec = importlib.util.spec_from_file_location("summarize_tests", ROOT / ".github/scripts/summarize-tests.py")
summary = importlib.util.module_from_spec(spec)
spec.loader.exec_module(summary)

# Lines copied from real runs of Vitest, Jest and Playwright through Turborepo.
UNIT_LOG = """::group::@mentorapredict/mobile:test:unit
@mentorapredict/mobile:test:unit: cache hit, replaying logs 0bc2e69d4e9a9829
@mentorapredict/mobile:test:unit: Test Suites: 7 passed, 7 total
@mentorapredict/mobile:test:unit: Tests:       34 passed, 34 total
@mentorapredict/mobile:test:unit: Time:        24.5 s, estimated 51 s
::endgroup::
@mentorapredict/core:test:unit:  FAIL  src/access.test.ts > access > falla a propósito
@mentorapredict/core:test:unit: \x1b[2m Test Files \x1b[22m \x1b[1m\x1b[31m1 failed\x1b[39m | 10 passed (11)
@mentorapredict/core:test:unit: \x1b[2m      Tests \x1b[22m \x1b[31m1 failed\x1b[39m | 94 passed | 1 skipped (96)
@mentorapredict/core:test:unit: \x1b[2m   Duration \x1b[22m 6.19s\x1b[2m (transform 1.37s)\x1b[22m
@mentorapredict/core:test:unit: All files          |   91.94 |       79 |   85.71 |   94.44 |
@mentorapredict/web:build: Tests 3 passed
a line of no task: 5 passed
"""

COMPONENT_LOG = """@mentorapredict/web:test:component:       Tests  156 passed (156)
@mentorapredict/web:test:component:    Duration  223.46s (transform 10.44s)
@mentorapredict/web:test:unit:       Tests  71 passed (71)
"""

BROWSER_LOG = """@mentorapredict/web:e2e:   1) [escritorio] › e2e/entry.e2e.ts:3:1 › opens ────────
@mentorapredict/web:e2e:   1 failed
@mentorapredict/web:e2e:     [escritorio] › e2e/entry.e2e.ts:3:1 › opens ───────────
@mentorapredict/web:e2e:   1 flaky
@mentorapredict/web:e2e:     [movil] › e2e/session.e2e.ts:9:1 › signs out ──────────
@mentorapredict/web:e2e:   2 skipped
@mentorapredict/web:e2e:   12 passed (1.2m)
"""

SUCCESS = {"CAMBIOS": "success", "SECRETOS": "success", "LINT": "success", "TIPOS": "success",
           "UNITARIAS": "success", "COMPONENTES": "success", "E2E": "skipped", "HAY": "true",
           "HAY_E2E": "false", "APK": "false", "PAQUETES": "@mentorapredict/core"}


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
        self.assertEqual((34, 0, True), (mobile["tests"], mobile["failed"], mobile["cached"]))
        self.assertNotIn("@mentorapredict/web", modules)
        self.assertEqual([{"module": "@mentorapredict/core",
                           "test": "src/access.test.ts > access > falla a propósito"}], data["failures"])
        self.assertEqual(94.44, data["coverage"][0]["lines"])

    def test_each_level_counts_only_its_own_task(self):
        data = summary.collect("componentes", COMPONENT_LOG)
        self.assertEqual([156], [part["tests"] for part in data["modules"]])

    def test_playwright_results_are_added_up_and_only_the_failed_tests_are_listed(self):
        data = summary.collect("e2e", BROWSER_LOG)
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
                         [failure["test"] for failure in summary.collect("e2e", log)["failures"]])

    def test_the_report_has_the_tables_of_a_run_with_failures(self):
        env = {**SUCCESS, "UNITARIAS": "failure", "E2E": "failure", "HAY_E2E": "true"}
        text = report(env, summary.collect("unitarias", UNIT_LOG),
                      summary.collect("componentes", COMPONENT_LOG),
                      summary.collect("e2e", BROWSER_LOG))
        self.assertIn("**❌ Con fallos:** 5 · Pruebas unitarias, 7 · Pruebas E2E.", text)
        self.assertIn("| Unitarias | ❌ Falló | 130 | 128 | 1 | 1 |", text)
        self.assertIn("| Funcionales (pantallas) | ✅ Correcto | 156 | 156 | 0 | 0 |", text)
        self.assertIn("| De extremo a extremo (E2E) | ❌ Falló | 16 | 13 | 1 | 2 |", text)
        self.assertIn("| Contrato con los servicios (Pact) | ⚪ Todavía no existe |", text)
        self.assertIn("| web | – | 156 | 16 | 172 | 1 | 2 | 295.5 s | Inestables (pasaron al reintentar): 1 |", text)
        self.assertIn("| mobile | 34 | – | – | 34 | 0 | 0 | 24.5 s | sin cambios: resultado guardado |", text)
        self.assertIn("| core | ✅ 94.44 % | ❌ 79.00 % |", text)
        self.assertIn("- web: `[escritorio] › e2e/entry.e2e.ts:3:1 › opens`", text)

    def test_the_report_says_why_a_job_was_skipped(self):
        text = report(SUCCESS)
        self.assertIn("**✅ Ningún trabajo falló.**", text)
        self.assertIn("| Unitarias | ✅ Correcto (sin pruebas) |", text)
        self.assertIn("| 7 · Pruebas E2E | ⚪ Omitido: solo en PR a qa o main, o si cambian las pruebas |", text)
        self.assertNotIn("### Por aplicación", text)
        broken = report({**SUCCESS, "CAMBIOS": "failure", "LINT": "skipped", "UNITARIAS": "skipped"})
        self.assertIn("| 3 · ESLint | ⚪ Omitido: falló un trabajo anterior |", broken)


class PackagesTest(unittest.TestCase):
    """The CI runs the tests by level: a package without the script of a level would not run it."""

    def test_every_package_with_tests_has_the_scripts_of_its_levels(self):
        manifests = [*ROOT.glob("*/package.json"), *ROOT.glob("packages/*/package.json")]
        self.assertTrue(manifests)
        for manifest in manifests:
            scripts = json.loads(manifest.read_text(encoding="utf-8")).get("scripts", {})
            if "test" not in scripts:
                continue
            screens = False
            for _, folders, files in os.walk(manifest.parent):
                folders[:] = [folder for folder in folders if folder != "node_modules"]
                screens = screens or any(name.endswith(".test.tsx") for name in files)
            with self.subTest(package=manifest.parent.name):
                self.assertIn("test:unit", scripts)
                if screens:
                    self.assertIn("test:component", scripts)
