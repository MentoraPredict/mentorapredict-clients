"""Checks which applications and extra jobs detect-changes.py selects."""

import importlib.util
import json
from pathlib import Path
import unittest


ROOT = Path(__file__).resolve().parents[3]
spec = importlib.util.spec_from_file_location("detect_changes", ROOT / ".github/scripts/detect-changes.py")
detect = importlib.util.module_from_spec(spec)
spec.loader.exec_module(detect)


def package(folder, needs=(), scripts=("test",)):
    return {"folder": folder, "needs": set(needs), "scripts": set(scripts)}


PACKAGES = {
    "@mentorapredict/core": package("packages/core"),
    "@mentorapredict/e2e": package("packages/e2e"),
    "@mentorapredict/web": package("web", ["@mentorapredict/core", "@mentorapredict/e2e"], ["test", "e2e"]),
    "@mentorapredict/mobile": package("mobile", ["@mentorapredict/core"]),
    "@mentorapredict/site": package("site", ["@mentorapredict/core", "@mentorapredict/e2e"], ["test", "e2e"]),
}


def decide(paths, event="pull_request", base="dev", scope=""):
    result = detect.decide(PACKAGES, event, base, scope, paths)
    result["paquetes"] = {name.split("/")[1] for name in json.loads(result["paquetes"])}
    return result


class AffectedTest(unittest.TestCase):
    def test_a_change_in_an_application_selects_only_that_application(self):
        self.assertEqual(decide(["web/src/main.tsx"])["paquetes"], {"web"})
        self.assertEqual(decide(["mobile/src/app/index.tsx"])["paquetes"], {"mobile"})

    def test_a_change_in_a_shared_package_selects_who_depends_on_it(self):
        self.assertEqual(decide(["packages/core/src/roles.ts"])["paquetes"], {"core", "web", "mobile", "site"})

    def test_a_change_in_a_root_file_selects_everything(self):
        for path in ("pnpm-lock.yaml", "turbo.json", ".github/workflows/ci.yml",
                     ".github/actions/preparar-node/action.yml"):
            with self.subTest(path=path):
                self.assertEqual(len(decide([path])["paquetes"]), len(PACKAGES))

    def test_documentation_selects_nothing(self):
        result = decide(["README.md", "web/README.md", "docs/ci.md", "CONTRIBUTING.md"])
        self.assertEqual((result["paquetes"], result["hay"], result["filtros"]), (set(), "false", ""))

    def test_the_apk_files_outside_mobile_belong_to_mobile(self):
        self.assertEqual(decide([".github/actions/android-apk/action.yml"])["paquetes"], {"mobile"})

    def test_the_filters_name_each_package(self):
        self.assertEqual(decide(["mobile/src/x.ts"])["filtros"], "--filter=@mentorapredict/mobile")

    def test_without_a_base_everything_is_selected(self):
        self.assertEqual(len(decide(None, event="push")["paquetes"]), len(PACKAGES))

    def test_a_scope_selects_the_package_and_what_it_needs(self):
        result = decide(None, event="push", scope="@mentorapredict/mobile")
        self.assertEqual(result["paquetes"], {"mobile", "core"})
        self.assertEqual((result["e2e"], result["apk"]), ("false", "false"))

    def test_an_unknown_scope_fails(self):
        with self.assertRaises(ValueError):
            decide(None, scope="@mentorapredict/nothing")


class ExtraJobsTest(unittest.TestCase):
    def test_end_to_end_tests_run_before_a_release(self):
        self.assertEqual(decide(["web/src/main.tsx"], base="qa")["e2e"], "true")
        self.assertEqual(decide(["web/src/main.tsx"], base="main")["e2e"], "true")
        self.assertEqual(decide(["web/src/main.tsx"], base="dev")["e2e"], "false")

    def test_end_to_end_tests_run_when_they_change(self):
        for path in ("web/e2e/access.e2e.ts", "site/playwright.config.ts", "packages/e2e/src/config.ts",
                     ".github/workflows/e2e.yml"):
            with self.subTest(path=path):
                self.assertEqual(decide([path])["e2e"], "true")

    def test_there_are_no_end_to_end_tests_for_an_application_without_them(self):
        self.assertEqual(decide(["mobile/src/x.ts"], base="qa")["e2e"], "false")

    def test_a_manual_run_checks_everything(self):
        result = decide(None, event="workflow_dispatch", base="")
        self.assertEqual((len(result["paquetes"]), result["e2e"]), (len(PACKAGES), "true"))

    def test_a_manual_run_of_one_application_runs_all_its_tests(self):
        web = decide(None, event="workflow_dispatch", base="", scope="web")
        self.assertEqual((web["paquetes"], web["e2e"], web["apk"]), ({"web", "core", "e2e"}, "true", "false"))
        mobile = decide(None, event="workflow_dispatch", base="", scope="mobile")
        self.assertEqual((mobile["paquetes"], mobile["e2e"]), ({"mobile", "core"}, "false"))

    def test_a_manual_run_of_all_checks_everything(self):
        result = decide(None, event="workflow_dispatch", base="", scope="ALL")
        self.assertEqual((len(result["paquetes"]), result["e2e"]), (len(PACKAGES), "true"))

    def test_the_test_apk_is_built_for_native_changes_before_a_release(self):
        for base in ("qa", "main"):
            with self.subTest(base=base):
                self.assertEqual(decide(["mobile/app.json"], base=base)["apk"], "true")
                self.assertEqual(decide([".github/actions/android-apk/action.yml"], base=base)["apk"], "true")
                self.assertEqual(decide(["mobile/src/x.ts"], base=base)["apk"], "false")

    def test_there_is_no_test_apk_while_the_repository_has_no_mobile_app(self):
        without_mobile = {name: data for name, data in PACKAGES.items() if "mobile" not in name}
        result = detect.decide(without_mobile, "pull_request", "qa", "", [".github/actions/preparar-node/action.yml"])
        self.assertEqual(result["apk"], "false")

    def test_there_is_no_test_apk_for_dev_or_after_a_merge(self):
        self.assertEqual(decide(["mobile/app.json"], base="dev")["apk"], "false")
        self.assertEqual(decide(["mobile/app.json"], event="push", base="qa")["apk"], "false")


class WorkspaceTest(unittest.TestCase):
    def test_reads_the_packages_of_this_repository(self):
        # Only the packages whose folder exists are checked: a branch may carry part of the
        # applications, for example while dev is promoted to qa in several pull requests.
        packages = detect.workspace(ROOT)
        self.assertEqual(packages["@mentorapredict/core"]["folder"], "packages/core")
        for name, folder in (("@mentorapredict/web", "web"), ("@mentorapredict/mobile", "mobile")):
            if (ROOT / folder / "package.json").is_file():
                self.assertIn(name, packages)
                self.assertIn("@mentorapredict/core", packages[name]["needs"])

    def test_every_option_of_a_manual_run_is_a_folder_of_this_repository(self):
        packages = detect.workspace(ROOT)
        for folder in ("web", "mobile", "desktop"):
            if (ROOT / folder / "package.json").is_file():
                self.assertEqual(packages[detect.package_of(folder, packages)]["folder"], folder)


if __name__ == "__main__":
    unittest.main()
