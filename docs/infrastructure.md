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

[`cd.yml`](../.github/workflows/cd.yml) runs after a merge into `qa` that changes the
web, once the checks of CI pass, and by hand on `qa`. Production has no publication yet.

It tries the QA of the laboratories A, B and C. Each one is a GitHub environment of this repository,
`MOD-A-QA`, `MOD-B-QA` and `MOD-C-QA`, limited to the `qa` branch, with the names that
`mentorapredict-services` already uses:

| Name | Kind | Value |
| --- | --- | --- |
| `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_SESSION_TOKEN` | Secret | Credentials of the lab session; update them before a merge into `qa` |
| `AWS_ACCOUNT_ID` | Secret | The 12 digits of the account |
| `AWS_REGION` | Variable | `us-east-1` or `us-west-2` |
| `PERMITIR_DESPLIEGUE_AWS` | Variable | `true` to let the workflow change the account |
| `WEB_BUCKET` | Variable | Name of the bucket of the web |
| `VITE_API_BASE_URL` | Variable | `https://` address of the API |
| `VITE_INSTITUTION_NAME` | Variable | Optional |

A laboratory that is off, or whose session ended, is skipped with a warning: the run stays green even
if no laboratory received the web. One that is on but badly configured fails.

The files with a hash in their name are copied first, kept by browsers for a year; `index.html` goes
last and is always asked again. So Cloudflare needs no purge as long as it follows the
`Cache-Control` of the files. Nothing is deleted from the bucket. To go back, run again the jobs of an
earlier run, or revert the change in `qa`.

### Secrets

The publication needs **nothing in AWS Secrets Manager**. Its only secrets are the temporary
credentials of the laboratory, which live in the GitHub environment because they are what opens AWS.
The web itself has no secrets: everything in it is public. A long-lived secret that a later step
needs, such as a Cloudflare token to purge its cache, goes in Secrets Manager (DOC-A-INF-07, 3.4).

### The bucket

`mentorapredict-services` has to provide it:

- Static website with `index.html` as the index and as the error document, so the addresses of the
  application open. S3 answers those with status 404; a rewrite rule in Cloudflare avoids it.
- Public read only of its objects, if possible only from the addresses of Cloudflare.
- The laboratory denies `s3:GetBucketObjectLockConfiguration`, which `aws_s3_bucket` of Terraform
  reads: the bootstrap of the state found it, and the same adaptation may be needed here.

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
| The S3 bucket of the web (above); until it exists the publication has nowhere to go | `mentorapredict-services` |
| The GitHub environments `MOD-*-QA` of this repository and their values | This repository, in GitHub |
| Domain, DNS and rules of Cloudflare | To be decided |
| WAF and protection of the API origin (MPC-550, postponed) | `mentorapredict-services` |
| Public address of the API and its CORS rules; the REST contract of module A | `mentorapredict-services` |
| Return address of the web (`https://<web>/callback`) in `IDN_SIGN_IN_RETURN_URLS`, and the addresses of the sign-in with Keycloak, for each environment | `mentorapredict-services` |

The web is not deployed.

## Local development

The backend runs from a clone of `mentorapredict-services`. Its README explains how to start
identity-service and the optional local Keycloak with Docker Compose. identity-service only returns
to the web application on `http://localhost:5173/callback`. See [`.env.example`](../.env.example) and [`web/README.md`](../web/README.md) to run the web.
