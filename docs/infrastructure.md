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

This is the target design of the architecture (MPC-535), not a deployed system:

```text
Browser -> CloudFront -> S3                                          static web files
Browser -> CloudFront + WAF -> API Gateway -> VPC Link -> ALB -> ECS  REST API
```

## What is still missing

| Item | Where it belongs |
| --- | --- |
| Terraform for the S3 bucket and the CloudFront distribution of the web | `mentorapredict-services` |
| WAF and protection of the API origin (MPC-550) | `mentorapredict-services` |
| Public address of the API and its CORS rules; the REST contract of module A | `mentorapredict-services` |
| Redirect addresses of `mentora-web` in Keycloak for each environment | `mentorapredict-services` |
| Workflow that uploads the web build and refreshes CloudFront | This repository, once the resources and the web application exist |

`mentorapredict-services` does not have Terraform for the web hosting yet. The web is not deployed.

## Local development

The backend runs from a clone of `mentorapredict-services`. Its README explains how to start
identity-service and the optional local Keycloak with Docker Compose. Keycloak listens on
`http://localhost:8180`, and its client `mentora-web` expects the web application on
`http://localhost:5173`. See [`.env.example`](../.env.example) and [`web/README.md`](../web/README.md) to run the web.
