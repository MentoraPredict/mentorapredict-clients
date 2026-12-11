"""Says whether a laboratory is ready and which address its API has (.github/ENVIRONMENT-SETUP.md).

Writes in GITHUB_OUTPUT: ready and, when it is, api_url and base_path (where the web is served under
that address). A laboratory that is on and gives no address fails: its session ended, or something is
missing. One that is off is left out with a warning, unless the publication needs it (LAB_REQUIRED).

The address is asked to the account of the laboratory, of QA or of production (ENTORNO). API_URL, once
there is a domain, replaces it.
"""

import os
import subprocess
import sys
from urllib.parse import urlparse


# By ENTORNO: how mentorapredict-services starts the name of its API Gateway, and its stage.
APIS = {"qa": ("mp-stg-", "qa"), "prod": ("mp-prod-", "prod")}


class Misconfigured(Exception):
    pass


def aws(*arguments):
    return subprocess.run(["aws", *arguments], capture_output=True, text=True)


def given_address(env):
    address = env.get("API_URL", "").strip().rstrip("/")
    if address and not address.startswith("https://"):
        raise Misconfigured("The variable API_URL needs the https address of the API.")
    return address


def find(env, run=aws):
    """The https address of the API, or None for a laboratory that is off and is not needed."""
    environment = env.get("ENTORNO") or "qa"
    if env.get("PERMITIR_DESPLIEGUE_AWS") != "true":
        if env.get("LAB_REQUIRED") == "true":
            raise Misconfigured("The laboratory this publication needs is off (PERMITIR_DESPLIEGUE_AWS).")
        print("::warning::Left out: the laboratory is off (PERMITIR_DESPLIEGUE_AWS).")
        return None
    if not env.get("AWS_ACCESS_KEY_ID"):
        raise Misconfigured("The environment has no credentials of the laboratory.")
    identity = run("sts", "get-caller-identity", "--query", "Account", "--output", "text")
    if identity.returncode != 0:
        raise Misconfigured("The credentials do not work: the session of the laboratory probably ended.")
    if identity.stdout.strip() != env.get("AWS_ACCOUNT_ID", ""):
        raise Misconfigured("The credentials belong to another account than AWS_ACCOUNT_ID.")
    if given_address(env):
        return given_address(env)
    region = env.get("AWS_REGION", "")
    if not region:
        raise Misconfigured("The variable AWS_REGION is missing.")
    prefix, stage = APIS[environment]
    query = f"items[?starts_with(name, '{prefix}') && ends_with(name, '-api')].id"
    found = run("apigateway", "get-rest-apis", "--region", region, "--query", query, "--output", "text")
    identifiers = found.stdout.split() if found.returncode == 0 else []
    if len(identifiers) != 1:
        raise Misconfigured(f"The account has no single API of {environment}: deploy it from "
                            "mentorapredict-services first, or set API_URL.")
    return f"https://{identifiers[0]}.execute-api.{region}.amazonaws.com/{stage}"


def base_path(env, address):
    """Where API Gateway serves the web: /qa/web/ on its own address, /web/ on a domain."""
    return env.get("WEB_BASE_PATH") or f"{urlparse(address).path.rstrip('/')}/web/"


def outputs(env, address):
    if address is None:
        return {"ready": "false"}
    return {"ready": "true", "api_url": address, "base_path": base_path(env, address)}


def write(env, values):
    with open(env["GITHUB_OUTPUT"], "a", encoding="utf-8") as output:
        output.writelines(f"{name}={value}\n" for name, value in values.items())


def main(env):
    try:
        write(env, outputs(env, find(env)))
    except Misconfigured as problem:
        print(f"::error::{problem}")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main(os.environ))
