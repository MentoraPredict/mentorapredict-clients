# Static analysis with SonarQube

This repository is analyzed by the SonarQube of the **analysis laboratory**, a laboratory apart from
the ones of QA and production. The server is defined and loaded from `mentorapredict-services`:
[its guide](https://github.com/MentoraPredict/mentorapredict-services/blob/dev/infra/sonarqube/README.md)
says how to create it. Nothing is deployed from this repository.

## Configure it here

1. **Have the server running.** Whoever loads it gets the address and one token. The same token
   serves both repositories.
2. **In GitHub**, in this repository, under **Settings > Environments**, open `MOD-A-QA`,
   `MOD-B-QA` or `MOD-C-QA` and add:

   | Name | Kind | Value |
   | --- | --- | --- |
   | `SONAR_ENABLED` | Environment variable | `true`. Without it, CI does not use this environment |
   | `SONAR_HOST_URL` | Environment variable | The address, such as `https://3.220.0.10.sslip.io` |
   | `SONAR_TOKEN` | Environment secret | The token of the server |

   No AWS credentials are needed: CI only talks to SonarQube over HTTPS.

One environment is enough. With more than one, CI analyzes with the first of A, B and C whose server
answers.

## What runs

Job **9 · Análisis SAST** of a pull request to `qa` or `main`, or the workflow *Análisis SAST* by
hand, once it is in `main`. It measures the coverage of `packages/core`, analyzes `packages`, `web`,
`mobile` and `desktop` and waits for the quality gate.

It fails when the gate is not met, or when an environment is enabled and no server answers, which
includes a laboratory that is off. With none enabled it passes without analyzing.

## The quality gate

It is the same as for the services, and judges the new code: what changed in the last 30 days.

| Condition | Limit |
| --- | --- |
| Coverage | At least 80 % |
| Duplicated lines | At most 3 % |
| Vulnerabilities | None |
| Blocker findings, among them a function with cyclomatic complexity over 10 | None |
| Reliability and maintainability | A |

The summary of the run shows each condition, the open vulnerabilities and the findings of the new
code with their file and line. The repository is public, so anyone can read them.

## See it in the server

The address of the server, with the project **MentoraPredict clients**. How to sign in and how to
create an account for each person is in the guide of the server, under *Sign in*.

## Limits

- SonarQube keeps one history per project: it does not analyze branches or comment pull requests.
- The free edition does not follow data from where it comes in to where it is used, so it does not
  find most injections.
- The unit, functional and end-to-end tests are run by CI, not by SonarQube.
