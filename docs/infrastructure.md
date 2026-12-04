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

### Settings of a deployed build

Vite writes the `VITE_` values into the files at build time, so each environment needs its own
build. The addresses below are placeholders: the public addresses do not exist yet.

| Variable | Value in a deployment |
| --- | --- |
| `VITE_OIDC_ISSUER` | `https://auth.<domain>/realms/mentora`, the public address of Keycloak, equal to the `iss` claim of its tokens |
| `VITE_OIDC_CLIENT_ID` | `mentora-web` |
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
| Terraform for the S3 bucket of the web | `mentorapredict-services` |
| Domain, DNS and rules of Cloudflare | To be decided |
| WAF and protection of the API origin (MPC-550, postponed) | `mentorapredict-services` |
| Public address of the API and its CORS rules; the REST contract of module A | `mentorapredict-services` |
| Redirect addresses of `mentora-web` in Keycloak for each environment | `mentorapredict-services` |
| Workflow that uploads the web build and purges the Cloudflare cache | This repository, once the resources exist |

The web is not deployed.

## Local development

The backend runs from a clone of `mentorapredict-services`. Its README explains how to start
identity-service and the optional local Keycloak with Docker Compose. Keycloak listens on
`http://localhost:8180`, and its client `mentora-web` expects the web application on
`http://localhost:5173`. See [`.env.example`](../.env.example) and [`web/README.md`](../web/README.md) to run the web.
