"""Publishes the build of the web in the S3 bucket of one laboratory (docs/infrastructure.md).

  check   before building: says in GITHUB_OUTPUT whether the laboratory receives the web
  upload  after building: copies web/dist to the bucket

A laboratory that is off, or whose session ended, is skipped with a warning, as in the publication of
images of mentorapredict-services. One that is on but badly configured fails.
"""

import os
from pathlib import Path
import subprocess
import sys


DIST = Path("web/dist")
# Vite writes the hash of the content in the names under assets/, so those files never change.
FOREVER = "public,max-age=31536000,immutable"
# The browser, and Cloudflare, ask again before using their copy.
ALWAYS_ASK = "no-cache"


class Misconfigured(Exception):
    pass


def aws(*arguments):
    return subprocess.run(["aws", *arguments], capture_output=True, text=True)


def check(env, run=aws):
    """True to publish, False to skip the laboratory."""
    if env.get("PERMITIR_DESPLIEGUE_AWS") != "true":
        return skip("the laboratory is off (PERMITIR_DESPLIEGUE_AWS)")
    if not env.get("AWS_ACCESS_KEY_ID"):
        return skip("the environment has no credentials of the laboratory")
    identity = run("sts", "get-caller-identity", "--query", "Account", "--output", "text")
    if identity.returncode != 0:
        return skip("the credentials do not work: the session of the laboratory probably ended")
    account = env.get("AWS_ACCOUNT_ID", "")
    if identity.stdout.strip() != account:
        raise Misconfigured("The credentials belong to another account than AWS_ACCOUNT_ID.")
    if not env.get("WEB_BUCKET"):
        raise Misconfigured("The variable WEB_BUCKET is missing.")
    # Without it the published web only shows a configuration error.
    if not env.get("VITE_API_BASE_URL", "").startswith("https://"):
        raise Misconfigured("The variable VITE_API_BASE_URL needs the https address of the API.")
    bucket = run("s3api", "head-bucket", "--bucket", env["WEB_BUCKET"], "--expected-bucket-owner", account)
    if bucket.returncode != 0:
        raise Misconfigured("The bucket of WEB_BUCKET does not exist or the laboratory cannot use it.")
    return True


def skip(reason):
    print(f"::warning::The web was not published: {reason}.")
    return False


def uploads(dist, bucket):
    """The copies, in order. The page goes last: it never points to a file that is not there yet.

    Nothing is deleted, so a browser that still has the previous page can load its files.
    """
    target = f"s3://{bucket}"
    return [
        ("s3", "cp", str(dist / "assets"), f"{target}/assets", "--recursive", "--cache-control", FOREVER),
        ("s3", "cp", str(dist), target, "--recursive", "--exclude", "assets/*", "--exclude", "index.html",
         "--cache-control", ALWAYS_ASK),
        ("s3", "cp", str(dist / "index.html"), f"{target}/index.html", "--cache-control", ALWAYS_ASK,
         "--content-type", "text/html; charset=utf-8"),
    ]


def upload(dist, bucket, run=aws):
    if not (dist / "index.html").is_file() or not (dist / "assets").is_dir():
        raise Misconfigured(f"{dist} does not hold a build of the web.")
    for arguments in uploads(dist, bucket):
        result = run(*arguments, "--only-show-errors")
        if result.returncode != 0:
            print(result.stderr, file=sys.stderr)
            raise Misconfigured("The copy to the bucket failed; the published page was not replaced.")


def main(command, env):
    try:
        if command == "check":
            publish = "true" if check(env) else "false"
            with open(env["GITHUB_OUTPUT"], "a", encoding="utf-8") as output:
                output.write(f"publicar={publish}\n")
        elif command == "upload":
            upload(DIST, env["WEB_BUCKET"])
        else:
            raise Misconfigured("Use: publish-web.py check|upload")
    except Misconfigured as problem:
        print(f"::error::{problem}")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else "", os.environ))
