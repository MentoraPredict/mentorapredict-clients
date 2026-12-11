"""Checks the version that app-version.sh gives to a build, on temporary Git repositories."""

import os
from pathlib import Path
import subprocess
import unittest

import test_release_tag as release


SCRIPT = Path(__file__).resolve().parents[1] / "app-version.sh"


@unittest.skipUnless(release.BASH, "bash is required")
class AppVersionTest(unittest.TestCase):
    setUp = release.ReleaseTagTest.setUp
    git = release.ReleaseTagTest.git
    commit = release.ReleaseTagTest.commit

    def run_script(self, branch):
        env = {**os.environ, "BRANCH": branch}
        return subprocess.run([release.BASH, SCRIPT.as_posix()], cwd=self.temp.name, env=env,
                              capture_output=True, text=True)

    def version(self, branch):
        result = self.run_script(branch)
        self.assertEqual(result.returncode, 0, result.stderr)
        return result.stdout.strip()

    def test_untagged_commit_gets_the_version_that_is_going_to_be_tagged(self):
        self.commit("feat: add login")
        self.assertEqual(self.version("qa"), "0.1.0-rc.1")
        self.assertEqual(self.version("main"), "0.1.0")

    def test_tag_of_the_commit_wins_on_each_branch(self):
        self.commit("feat: add login")
        self.git("tag", "v0.1.0-rc.1")
        self.git("tag", "v0.1.0-rc.2")
        self.assertEqual(self.version("qa"), "0.1.0-rc.2")
        self.git("tag", "v0.1.0")
        self.assertEqual(self.version("main"), "0.1.0")

    def test_commits_without_a_new_version_keep_the_last_stable_one(self):
        self.commit("feat: add login")
        self.git("tag", "v1.2.3")
        self.commit("ci: build the application")
        self.assertEqual(self.version("qa"), "1.2.3")
        self.assertEqual(self.version("main"), "1.2.3")

    def test_prints_nothing_while_no_version_exists(self):
        self.commit("chore: start")
        self.assertEqual(self.version("main"), "")

    def test_other_branches_have_no_version(self):
        self.commit("feat: add login")
        self.assertNotEqual(self.run_script("dev").returncode, 0)


if __name__ == "__main__":
    unittest.main()
