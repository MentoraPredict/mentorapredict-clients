# Shared infrastructure

MentoraPredict has one AWS infrastructure for two repositories:

| Repository | Side | Owns |
| --- | --- | --- |
| [`mentorapredict-services`](https://github.com/MentoraPredict/mentorapredict-services) | Backend | Microservices, shared contracts and **all the Terraform code and state** (`infra/terraform`) |
| `mentorapredict-clients` (this one) | Frontend | Applications and their builds |

## Rules for this repository

- No Terraform and no Terraform state. A change of AWS resources is a change in
  `mentorapredict-services`, so every resource has a single owner.
- No AWS account IDs, keys or secrets: the repository is public.
- Everything inside a browser build is public. A `VITE_` variable is not a place for secrets.
- Client types come from the OpenAPI files of `mentorapredict-services` (`libs/contracts`).

## How the web application fits

This is the planned design, not a deployed system:

```text
Browser -> Cloudflare -> S3                                    static web files
Browser -> Cloudflare -> API Gateway -> VPC Link -> ALB -> ECS REST API
```

### Cloudflare instead of CloudFront (2026-12-03)

The AWS lab does not let us use CloudFront: its role lacks `cloudfront:ListDistributions` and a
distribution could not be created. Cloudflare takes its place at the edge. ADR-0037 and the
infrastructure documents still describe CloudFront and are pending reconciliation.

Still to decide or verify:

- A domain managed in Cloudflare, needed to put it in front of S3 and API Gateway.
- How Cloudflare reaches API Gateway. Rewriting the `Host` header with Origin Rules needs the
  Enterprise plan; the options are a custom domain in API Gateway with a certificate in ACM, or a
  Cloudflare Worker.
- How to stop direct calls to API Gateway that skip Cloudflare.
- The way in for the Keycloak sign-in pages and WebSocket, which used a CloudFront VPC origin to
  reach the internal ALB.
- The S3 static website endpoint only speaks HTTP, so the connection from Cloudflare to S3 is not
  encrypted if that endpoint is the origin.

### Publication in S3

[`cd.yml`](../.github/workflows/cd.yml) runs after a merge into `qa` or `main` that changes the
applications, and by hand on those branches. The publication of the web ends opening the published page
and its script. Its page of downloads links to the [public releases](ci.md#public-downloads), not to S3.

Every secret and variable, with where to write it, is in
[settings of GitHub](../.github/ENVIRONMENT-SETUP.md).

From `qa` it tries the QA of the laboratories A, B and C; from `main`, the production of the laboratory
of `PRODUCTION_LAB` (`A` by default). Each one is a GitHub environment of this repository,
`MOD-<lab>-QA`, limited to the `qa` branch, or `MOD-<lab>-PROD`, limited to `main`, with the names that
`mentorapredict-services` already uses:

| Name | Kind | Value |
| --- | --- | --- |
| `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_SESSION_TOKEN` | Secret | Credentials of the lab session; update them before a merge into `qa` or `main` |
| `AWS_ACCOUNT_ID` | Secret | The 12 digits of the account |
| `PERMITIR_DESPLIEGUE_AWS` | Variable | `true` to let the workflow change the account |
| `AWS_REGION` | Repository variable | `us-east-1` or `us-west-2` |

The address of the API, the path of the web and the name of the bucket are found by
[`lab_address.py`](../.github/scripts/lab_address.py) and
[`publish-web.py`](../.github/scripts/publish-web.py).

A laboratory that is on and cannot receive the web fails, also when its session ended. One that is off
is skipped with a warning, except the main one (`APPS_LAB` or `PRODUCTION_LAB`), which fails.

The files with a hash in their name are copied first, kept by browsers for a year; `index.html` goes
last and is always asked again. So Cloudflare needs no purge as long as it follows the
`Cache-Control` of the files. Nothing is deleted from the bucket. To go back, run again the jobs of an
earlier run, or revert the change in `qa`.

### Secrets

The publication needs **nothing in AWS Secrets Manager**. Its only secrets are the temporary
credentials of the laboratory, which live in the GitHub environment because they are what opens AWS.
The web itself has no secrets: everything in it is public. A long-lived secret that a later step
needs, such as a Cloudflare token to purge its cache, goes in Secrets Manager (DOC-A-INF-07, 3.4).

### QA without a domain (MPC-662)

While there is no domain, API Gateway serves the files of the bucket at `https://<api>/qa/web/` and
the API at `https://<api>/qa/v1/...`. One HTTPS address for both is what the session cookie
(`SameSite=Strict`) and the sign-in with Keycloak need. The address of the S3 website itself does not
work: it only speaks HTTP. Cloudflare has no part until there is a domain.

The publication asks the account of the laboratory for its API Gateway and builds the web with
`https://<api>/qa` as the address and `/qa/web/` as the path. Once there is a domain, the variable
`API_URL` of `MOD-*-QA` replaces the address, and the path follows it. Production is the same with
`prod` in place of `qa`.

identity-service must also accept `https://<api>/qa/web/callback` as a return address
(`IDN_SIGN_IN_RETURN_URLS`).

### The bucket

`mentorapredict-services` creates it when it deploys each environment, with the name
`mentora-<qa or prod>-web-<account>-<region>`: a static website with `index.html` as the index and as the error
document, and public read of its objects. It is not a Terraform resource, because the laboratory
denies a read that `aws_s3_bucket` needs. An address
of the application loaded directly answers the page with status 404, and the browser shows it.

API Gateway has no binary media types for these files, and the build only has text files (HTML,
JavaScript, CSS and SVG). An image or a font in the build needs that setting first.

### Settings of a deployed build

Vite writes the `VITE_` values into the files at build time, so each environment needs its own
build. The addresses below are placeholders: the public addresses do not exist yet.

| Variable | Value in a deployment |
| --- | --- |
| `VITE_API_BASE_URL` | **Required.** `https://api.<domain>`, the public address of the REST API; it must allow the origin of the web (CORS) |
| `VITE_INSTITUTION_NAME` | Name of the institution of the installation (optional) |

A build that is not served from `localhost` shows a configuration error without an HTTPS address in
`VITE_API_BASE_URL`: a static site has nothing behind `/api`.

`IDENTITY_PROXY_TARGET` is only for the development server. The optional modules of the plan are not
a setting of the build: the back end will provide them (MPC-655), and until then the web hides
their sections.

## What is still missing

| Item | Where it belongs |
| --- | --- |
| Creating the bucket and applying `70-edge` in each laboratory; until then the publication has nowhere to go | `mentorapredict-services` |
| The GitHub environments `MOD-*-QA` and `MOD-*-PROD` of this repository and their values | This repository, in GitHub |
| Domain, DNS and rules of Cloudflare | To be decided |
| WAF and protection of the API origin (MPC-550, postponed) | `mentorapredict-services` |
| Public address of the API and its CORS rules; the REST contract of module A | `mentorapredict-services` |
| Return address of the web (`https://<web>/callback`) in `IDN_SIGN_IN_RETURN_URLS`, and the addresses of the sign-in with Keycloak, for each environment | `mentorapredict-services` |

The web is not deployed.

## Local development

The backend runs from a clone of `mentorapredict-services`. Its README explains how to start
identity-service and the optional local Keycloak with Docker Compose. identity-service only returns
to the web application on `http://localhost:5173/callback`. See [`.env.example`](../.env.example) and [`web/README.md`](../web/README.md) to run the web.
