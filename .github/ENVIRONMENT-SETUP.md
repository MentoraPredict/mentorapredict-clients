# Settings of GitHub

Everything this repository needs to publish the web, the Windows installer and the Android APK. A merge
into `qa` publishes the three of pre-production; a merge into `main`, the three of production. Each
environment must be deployed from `mentorapredict-services` first; the address of its API is found by
itself.

A **secret** is hidden and cannot be read again; a **variable** stays visible.

## 1. For the whole repository

**Settings > Secrets and variables > Actions > Variables > New repository variable.**

| Name | Value | Required |
| --- | --- | --- |
| `AWS_REGION` | The region of `mentorapredict-services` | Yes |
| `INSTITUTION_NAME_QA` | Name shown by the web and the applications of pre-production | No |
| `INSTITUTION_NAME_PROD` | Name shown by the applications of production | No |
| `APPS_LAB` | Main laboratory of pre-production, the one the APK talks to: `A`, `B` or `C` | No, `A` |
| `PRODUCTION_LAB` | Laboratory of production: `A`, `B` or `C` | No, `A` |

## 2. For each laboratory: `MOD-A-QA`, `MOD-B-QA`, `MOD-C-QA`

**Settings > Environments >** the environment. Only the laboratories in use need anything.

| Name | Kind | Value | Changes |
| --- | --- | --- | --- |
| `AWS_ACCESS_KEY_ID` | Secret | Credentials of the laboratory | Every session |
| `AWS_SECRET_ACCESS_KEY` | Secret | Credentials of the laboratory | Every session |
| `AWS_SESSION_TOKEN` | Secret | Credentials of the laboratory | Every session |
| `AWS_ACCOUNT_ID` | Secret | The 12 digits of the account | With a new laboratory |
| `PERMITIR_DESPLIEGUE_AWS` | Variable | `true` | |

The publication **fails** when the address of the API cannot be found: a laboratory that is on without
these or with an ended session, or the main one turned off. Another laboratory that is off is left out
with a warning; turn off (`false`) the ones nobody is using. Each one in use gets its
own web, at `<address of the API>/web/`, and its own installer, the file
`mentorapredict-escritorio-preproduccion-<lab>-<number>` of the run.

## 3. For production: `MOD-A-PROD`

Only the laboratory of production (`PRODUCTION_LAB`), with the same four secrets and
`PERMITIR_DESPLIEGUE_AWS` as above, and the credentials of that environment in
`mentorapredict-services`. If production was rebuilt in the recovery region, add the variable
`AWS_REGION` here with that region.

## 4. To sign the Android APK: `MOVIL-QA` and `MOVIL-PROD`

| Name | Kind | Value |
| --- | --- | --- |
| `ANDROID_KEYSTORE_BASE64` | Secret | The signing keystore |
| `ANDROID_KEYSTORE_PASSWORD` | Secret | Its password |
| `ANDROID_KEY_ALIAS` | Secret | Alias of the key |
| `ANDROID_KEY_PASSWORD` | Secret | Password of the key |

How to create the keystore: [Android signing](../docs/android-signing.md). Without these secrets only
the APK fails.

## 6. Static security analysis (SonarQube)

Only to analyze pull requests to `qa` and `main`; the server and its use are in
[SonarQube](../docs/sonarqube.md). In `MOD-A-QA`, `MOD-B-QA` or `MOD-C-QA`:

| Name | Kind | Value |
| --- | --- | --- |
| `SONAR_ENABLED` | Variable | `true`. Without it, CI does not use this environment |
| `SONAR_HOST_URL` | Variable | The `https` address of the server |
| `SONAR_TOKEN` | Secret | The token of the server, the same as in `mentorapredict-services` |

The analysis runs on the pull request, not on `qa`: if the environment is limited to the branch `qa`
(section 5), add `refs/pull/*/merge` to its branches. A pull request of this repository can then
reach the other secrets of that environment.

## Only with a domain

Nothing of this is needed today.

| Name | Where | Value |
| --- | --- | --- |
| `API_URL` | `MOD-<lab>-QA` or `MOD-<lab>-PROD` | The address on the domain. It replaces the one found in AWS |
| `WEB_BASE_PATH` | `MOD-<lab>-QA` or `MOD-<lab>-PROD` | Only if the web is not served under `/web/` of the API |
| `WEB_BUCKET` | `MOD-<lab>-QA` or `MOD-<lab>-PROD` | Only if the bucket is not `mentora-<qa or prod>-web-<account>-<region>` |

A domain also needs changes in `mentorapredict-services` (MPC-553).

## 5. Protections

| Where | What |
| --- | --- |
| **Settings > Environments >** `MOD-A-PROD` | **Required reviewers**, with the people who approve production. Without them a merge into `main` fails |
| **Settings > Environments >** each environment | **Deployment branches and tags > Selected branches**: `qa` for the ones ending in `QA`, `main` for the ones ending in `PROD` |
| **Settings > Rules >** the rules of `qa` and `main` | **Require branches to be up to date before merging**. The CD does not repeat the tests because of this |

## After a change

- Values are read when the workflow builds: open the run in **Actions** and use **Re-run all jobs**.
- With a new laboratory session, update the three credentials here and in `mentorapredict-services`.
- The button **Run workflow** appears only once the workflow is also in `main`.
- The version is tagged only when the web, the installer and the APK were published.
