"""Publishes the Android APK and the Windows installers in a public GitHub Release (docs/ci.md).

  publish <folder>  uploads what the run built to descargas-qa (from qa) or descargas-prod (from main)
  settings          before building the web: writes in GITHUB_ENV the addresses of what is published

The release is not a version: it holds the last build of each application. It is a pre-release, never
"latest", and its files have stable names, so their addresses do not change. The manifest
descargas.json says the version and the checksum of each file. An application whose build failed
keeps the file and the entry of the previous publication.

<folder> has one folder for each artifact of the run: android/ and escritorio-<lab>/.

Environment:
  BRANCH             qa or main
  GITHUB_REPOSITORY  owner/name
  GITHUB_SHA         publish: the commit of the tag, when the release is created
  GH_TOKEN           publish: the token of gh
  LAB                settings: the laboratory of the web being built, for its installer
"""

import hashlib
from http.client import HTTPException
import json
import os
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile
from urllib.request import urlopen


TAGS = {"qa": "descargas-qa", "main": "descargas-prod"}
MANIFEST = "descargas.json"
APK = "MentoraPredict.apk"
LABS = ("A", "B", "C")
# The names android-apk/action.yml and electron-builder.yml give to what they build.
APK_BUILD = re.compile(r"mentorapredict-(?P<version>.+)-\d+\.apk")
INSTALLER_BUILD = re.compile(r"MentoraPredict-Setup-(?P<version>.+)\.exe")
# What the manifest may hold: the values end up in GITHUB_ENV, one line each.
VERSION = re.compile(r"[0-9A-Za-z.+-]+")
CHECKSUM = re.compile(r"[0-9a-f]{64}")


class Misconfigured(Exception):
    pass


def gh(*arguments):
    return subprocess.run(["gh", *arguments], capture_output=True, text=True)


def installer(lab):
    return f"MentoraPredict-Setup-{lab}.exe"


def tag_of(env):
    tag = TAGS.get(env.get("BRANCH", ""))
    if tag is None:
        raise Misconfigured("The downloads are published only from qa and main.")
    return tag


def read_manifest(text):
    """The entries of a manifest that are complete: name of the file -> version and sha256."""
    content = json.loads(text)
    if not isinstance(content, dict):
        raise ValueError(f"{MANIFEST} is not an object")
    return {
        name: {"version": entry["version"], "sha256": entry["sha256"]}
        for name, entry in content.items()
        if isinstance(entry, dict)
        and VERSION.fullmatch(str(entry.get("version", "")))
        and CHECKSUM.fullmatch(str(entry.get("sha256", "")))
    }


def built(folder):
    """What the run built: stable name -> file and version. An application without a build is left out."""
    sources = [("android", "*.apk", APK_BUILD, APK)]
    sources += [(f"escritorio-{lab}", "*.exe", INSTALLER_BUILD, installer(lab)) for lab in LABS]
    found = {}
    for subfolder, pattern, expected, name in sources:
        files = sorted((folder / subfolder).rglob(pattern))
        if not files:
            continue
        match = expected.fullmatch(files[0].name)
        if len(files) != 1 or not match or not VERSION.fullmatch(match["version"]):
            raise Misconfigured(f"{subfolder} does not hold exactly one file with the expected name.")
        found[name] = (files[0], match["version"])
    return found


def must(run, problem, *arguments):
    result = run(*arguments)
    if result.returncode != 0:
        print(result.stderr, file=sys.stderr)
        raise Misconfigured(problem)
    return result


def previous_manifest(tag, env, folder, run):
    """What the release holds already. A release that does not exist yet is created."""
    repository = env["GITHUB_REPOSITORY"]
    view = run("release", "view", tag, "--repo", repository, "--json", "assets")
    if view.returncode != 0:
        # Also reached when GitHub does not answer: then creating fails too, and nothing is replaced.
        must(run, f"The release {tag} cannot be read or created.",
             "release", "create", tag, "--repo", repository, "--target", env["GITHUB_SHA"],
             "--prerelease", "--latest=false", "--title", tag,
             "--notes", f"Last build of the Android and Windows applications of the {env['BRANCH']} branch. "
                        "The files are replaced by each publication; this is not a version.")
        return {}
    if MANIFEST not in [asset["name"] for asset in json.loads(view.stdout)["assets"]]:
        return {}
    # A failed download stops here: going on would forget the entries of the applications not built now.
    must(run, f"The {MANIFEST} of {tag} cannot be downloaded.",
         "release", "download", tag, "--repo", repository, "--pattern", MANIFEST, "--dir", str(folder))
    try:
        return read_manifest((folder / MANIFEST).read_text(encoding="utf-8"))
    except ValueError:
        print(f"::warning::The {MANIFEST} of {tag} was not valid and is written again.")
        return {}


def publish(folder, env, run=gh):
    """Uploads the files and then the manifest. Returns the names uploaded."""
    tag = tag_of(env)
    found = built(folder)
    if not found:
        print("::warning::No application was built: the downloads are left as they were.")
        return []
    failed = []
    with tempfile.TemporaryDirectory() as temporary:
        staging = Path(temporary)
        manifest = previous_manifest(tag, env, staging, run)
        upload = ("release", "upload", tag, "--repo", env["GITHUB_REPOSITORY"], "--clobber")
        for name, (source, version) in found.items():
            # gh names the asset after the file.
            target = staging / name
            shutil.copyfile(source, target)
            result = run(*upload, str(target))
            if result.returncode == 0:
                with target.open("rb") as content:
                    manifest[name] = {"version": version,
                                      "sha256": hashlib.file_digest(content, "sha256").hexdigest()}
            else:
                # --clobber may have removed the previous copy already: it is not offered any more.
                print(result.stderr, file=sys.stderr)
                manifest.pop(name, None)
                failed.append(name)
        (staging / MANIFEST).write_text(json.dumps(manifest, indent=2, sort_keys=True) + "\n", encoding="utf-8")
        must(run, f"The {MANIFEST} of {tag} was not uploaded.", *upload, str(staging / MANIFEST))
    if failed:
        raise Misconfigured(f"Not uploaded to {tag}: {', '.join(failed)}.")
    return list(found)


def fetch(url):
    with urlopen(url, timeout=20) as response:
        return response.read().decode("utf-8")


def settings(env, get=fetch):
    """The VITE_ variables of the downloads that are published (web/README.md)."""
    tag = tag_of(env)
    base = f"https://github.com/{env['GITHUB_REPOSITORY']}/releases/download/{tag}"
    try:
        manifest = read_manifest(get(f"{base}/{MANIFEST}"))
    except (OSError, HTTPException, ValueError) as error:
        print(f"::warning::The web is built without download links: {MANIFEST} of {tag} cannot be read ({error}).")
        return {}
    values = {}
    for prefix, address, name in (("VITE_ANDROID", "VITE_ANDROID_APK_URL", APK),
                                  ("VITE_DESKTOP", "VITE_DESKTOP_URL", installer(env.get("LAB", "")))):
        entry = manifest.get(name)
        if entry:
            values[address] = f"{base}/{name}"
            values[f"{prefix}_VERSION"] = entry["version"]
            values[f"{prefix}_SHA256"] = entry["sha256"]
    return values


def main(arguments, env):
    try:
        if len(arguments) == 2 and arguments[0] == "publish":
            names = publish(Path(arguments[1]), env)
            if names:
                page = f"https://github.com/{env['GITHUB_REPOSITORY']}/releases/tag/{tag_of(env)}"
                with open(env.get("GITHUB_STEP_SUMMARY") or os.devnull, "a", encoding="utf-8") as summary:
                    summary.write(f"Descargas publicadas en {page}: {', '.join(names)}.\n")
        elif arguments == ["settings"]:
            values = settings(env)
            with open(env["GITHUB_ENV"], "a", encoding="utf-8") as output:
                output.writelines(f"{name}={value}\n" for name, value in values.items())
        else:
            raise Misconfigured("Use: publish-downloads.py publish <folder>|settings")
    except Misconfigured as problem:
        print(f"::error::{problem}")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:], os.environ))
