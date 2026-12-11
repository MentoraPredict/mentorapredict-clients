"""Publishes the build of the web in the S3 bucket of one laboratory (docs/infrastructure.md).

  check   before building: says in GITHUB_OUTPUT whether the laboratory receives the web, and the
          address of the API and the path the web has to be built with
  upload  after building: copies web/dist to the bucket

When a laboratory is left out and when it fails: lab_address.py.
"""

import os
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent))

import lab_address
from lab_address import Misconfigured, aws


DIST = Path("web/dist")
# Vite writes the hash of the content in the names under assets/, so those files never change.
FOREVER = "public,max-age=31536000,immutable"
# The browser, and Cloudflare, ask again before using their copy.
ALWAYS_ASK = "no-cache"


def bucket_name(env):
    """WEB_BUCKET, or the name mentorapredict-services gives the bucket of that environment (ENTORNO)."""
    return env.get("WEB_BUCKET") or (f"mentora-{env.get('ENTORNO') or 'qa'}-web-"
                                     f"{env.get('AWS_ACCOUNT_ID', '')}-{env.get('AWS_REGION', '')}")


def check(env, run=aws):
    """The address of the API to publish the web, or None to leave the laboratory out."""
    address = lab_address.find(env, run)
    if address is None:
        return None
    bucket = run("s3api", "head-bucket", "--bucket", bucket_name(env),
                 "--expected-bucket-owner", env.get("AWS_ACCOUNT_ID", ""))
    if bucket.returncode != 0:
        raise Misconfigured("The bucket of the web does not exist or the laboratory cannot use it: deploy "
                            "the environment from mentorapredict-services first, or set WEB_BUCKET.")
    return address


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
            lab_address.write(env, lab_address.outputs(env, check(env)))
        elif command == "upload":
            upload(DIST, bucket_name(env))
        else:
            raise Misconfigured("Use: publish-web.py check|upload")
    except Misconfigured as problem:
        print(f"::error::{problem}")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else "", os.environ))
