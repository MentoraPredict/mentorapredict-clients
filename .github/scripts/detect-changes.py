"""Decides which applications a change affects, for ci.yml and e2e.yml.

A package of the pnpm workspace is affected when its files change or when a package it depends on
changes. A new package, for example desktop/, takes part as soon as it has a package.json.

Environment:
  EVENTO     github.event_name
  BASE       commit to compare with: base of the pull request, or previous tip of the branch
  RAMA_BASE  base branch of the pull request
  ALCANCE    a package name or folder (web, mobile, desktop): check it and what it depends on,
             without comparing. ALL, or empty in a run by hand, checks everything

Prints key=value lines for $GITHUB_OUTPUT.
"""

import json
import os
from pathlib import Path
import subprocess
import sys


# A change here can break any application.
GLOBAL_FILES = {
    "package.json",
    "pnpm-lock.yaml",
    "pnpm-workspace.yaml",
    "turbo.json",
    ".nvmrc",
    ".github/workflows/ci.yml",
    ".github/workflows/e2e.yml",
    ".github/scripts/detect-changes.py",
}
GLOBAL_PREFIXES = (".github/actions/preparar-node/",)

# Files outside a package that belong to it.
OWNED_ELSEWHERE = {
    ".env.example": "@mentorapredict/web",
    ".github/workflows/mobile-apk.yml": "@mentorapredict/mobile",
    ".github/actions/android-apk/": "@mentorapredict/mobile",
    ".github/workflows/desktop-installer.yml": "@mentorapredict/desktop",
}

# What can break the native build of the Android application: a pull request to qa or main builds a
# test APK. Not one to dev, because the build takes about 20 minutes.
APK_PATHS = (
    "mobile/app.json",
    "mobile/package.json",
    ".github/workflows/mobile-apk.yml",
    ".github/actions/android-apk/",
    ".github/actions/preparar-node/",
)

RELEASE_BRANCHES = ("qa", "main")
MOBILE = "@mentorapredict/mobile"
# The scope of a run by hand that checks every application.
ALL = "ALL"


def matches(path: str, pattern: str) -> bool:
    return path.startswith(pattern) if pattern.endswith("/") else path == pattern


def workspace(root: Path) -> dict:
    """Packages of the workspace: name -> folder, packages it depends on and scripts."""
    patterns = []
    listing = False
    for line in (root / "pnpm-workspace.yaml").read_text(encoding="utf-8").splitlines():
        if line.startswith("packages:"):
            listing = True
        elif listing and line.lstrip().startswith("- "):
            patterns.append(line.lstrip()[2:].strip().strip("'\""))
        elif listing and line and not line[0].isspace() and not line.startswith("#"):
            break

    packages = {}
    for pattern in patterns:
        for folder in sorted(root.glob(pattern)):
            manifest = folder / "package.json"
            if not manifest.is_file():
                continue
            data = json.loads(manifest.read_text(encoding="utf-8"))
            declared = {**data.get("dependencies", {}), **data.get("devDependencies", {})}
            packages[data["name"]] = {
                "folder": folder.relative_to(root).as_posix(),
                "needs": {name for name, version in declared.items() if str(version).startswith("workspace:")},
                "scripts": set(data.get("scripts", {})),
            }
    if not packages:
        raise ValueError("The workspace has no packages")
    return packages


def owner(path: str, packages: dict):
    for pattern, name in OWNED_ELSEWHERE.items():
        if matches(path, pattern):
            return name
    for name, package in packages.items():
        if path.startswith(package["folder"] + "/"):
            return name
    return None


def affected(paths: list, packages: dict) -> set:
    # A README is not part of any build (see turbo.json).
    paths = [path for path in paths if path.rsplit("/", 1)[-1] != "README.md"]
    if any(path in GLOBAL_FILES or path.startswith(GLOBAL_PREFIXES) for path in paths):
        return set(packages)
    selected = {name for path in paths if (name := owner(path, packages))}
    # Whoever depends on a changed package is affected too.
    while True:
        more = {name for name, package in packages.items() if package["needs"] & selected} - selected
        if not more:
            return selected
        selected |= more


def package_of(scope: str, packages: dict) -> str:
    """A scope names a package or its folder: web, mobile or desktop."""
    if scope in packages:
        return scope
    for name, package in packages.items():
        if package["folder"] == scope:
            return name
    raise ValueError(f"Unknown package: {scope}")


def with_dependencies(name: str, packages: dict) -> set:
    if name not in packages:
        raise ValueError(f"Unknown package: {name}")
    selected, pending = set(), [name]
    while pending:
        current = pending.pop()
        if current not in selected:
            selected.add(current)
            pending.extend(packages[current]["needs"])
    return selected


def touches_e2e(path: str) -> bool:
    return (
        path.startswith("packages/e2e/")
        or "/e2e/" in path
        or path.endswith("/playwright.config.ts")
        or path == ".github/workflows/e2e.yml"
    )


def decide(packages: dict, event: str, base_branch: str, scope: str, paths) -> dict:
    """paths is None when there is nothing to compare with: everything is checked."""
    if scope and scope != ALL:
        selected = with_dependencies(package_of(scope, packages), packages)
        # A run by hand asks for every test of the application, the end to end ones too.
        run_e2e = event == "workflow_dispatch" and any("e2e" in packages[name]["scripts"] for name in selected)
        build_apk = False
    else:
        selected = set(packages) if paths is None else affected(paths, packages)
        changed = paths or []
        # End to end tests run before a release (DOC-CAL-03, section 3), when asked by hand and
        # when the tests themselves change.
        wanted = event == "workflow_dispatch" or (
            event == "pull_request"
            and (base_branch in RELEASE_BRANCHES or any(map(touches_e2e, changed)))
        )
        run_e2e = wanted and any("e2e" in packages[name]["scripts"] for name in selected)
        build_apk = (
            event == "pull_request"
            and base_branch in RELEASE_BRANCHES
            and MOBILE in packages
            and any(matches(path, pattern) for path in changed for pattern in APK_PATHS)
        )
    names = sorted(selected)
    return {
        "paquetes": json.dumps(names, separators=(",", ":")),
        "filtros": " ".join(f"--filter={name}" for name in names),
        "hay": "true" if names else "false",
        "e2e": "true" if run_e2e else "false",
        "apk": "true" if build_apk else "false",
    }


def changed_paths(root: Path, event: str, base: str):
    if event not in ("pull_request", "push") or not base or set(base) == {"0"}:
        return None
    try:
        output = subprocess.check_output(
            ["git", "diff", "--name-only", "--no-renames", "-z", base, "HEAD"], cwd=root
        )
    except subprocess.CalledProcessError:
        # For example after a forced push. Checking too much is the safe mistake.
        print(f"::warning::Cannot compare with {base}: every application is checked.", file=sys.stderr)
        return None
    return [path for path in output.decode("utf-8").split("\0") if path]


def main() -> None:
    root = Path.cwd()
    event = os.environ.get("EVENTO", "")
    scope = os.environ.get("ALCANCE", "")
    paths = None if scope else changed_paths(root, event, os.environ.get("BASE", ""))
    result = decide(workspace(root), event, os.environ.get("RAMA_BASE", ""), scope, paths)
    for key, value in result.items():
        print(f"{key}={value}")


if __name__ == "__main__":
    try:
        main()
    except (OSError, ValueError, KeyError) as error:
        print(f"Cannot detect the changes: {error}", file=sys.stderr)
        sys.exit(1)
