# Continuous integration and delivery

The full design is DOC-A-INF-07; this is the map of the workflows of this repository.

## Workflows

| Name in GitHub | File | Runs on | Does |
| --- | --- | --- | --- |
| CI | [`ci.yml`](../.github/workflows/ci.yml) | Pull request to `dev`, `qa` and `main`; merge into `dev`; by hand | Checks what the change affects |
| E2E | [`e2e.yml`](../.github/workflows/e2e.yml) | Called by CI; by hand | Playwright and axe |
| Análisis SAST | [`sast.yml`](../.github/workflows/sast.yml) | Called by CI; by hand, once it is in `main` | SonarQube, see [SonarQube](sonarqube.md) |
| Commits y título del PR | [`commitlint.yml`](../.github/workflows/commitlint.yml) | Pull request | Conventional Commits |
| CD | [`cd.yml`](../.github/workflows/cd.yml) | Merge into `qa` and `main` that changes an application; by hand | Publishes the installer and the APK, their public downloads and the web, and then tags the version |
| Móvil · APK | [`mobile-apk.yml`](../.github/workflows/mobile-apk.yml) | Called by CD; by hand (test APK) | Android APK, see the [mobile README](../mobile/README.md#distribution) |
| Escritorio · Instalador | [`desktop-installer.yml`](../.github/workflows/desktop-installer.yml) | Called by CD; by hand | Installer for Windows, see the [desktop README](../desktop/README.md) |
| Versiones · Etiqueta y release | [`release-tags.yml`](../.github/workflows/release-tags.yml) | Called by CD; by hand | Tag and GitHub Release (DOC-GES-09) |

Shared steps live in `.github/actions/`: `preparar-node` (Node, pnpm and dependencies) and
`android-apk` (native project and Gradle build).

## Jobs of CI

| Job | Runs when | Blocks the merge |
| --- | --- | --- |
| 1 · Detectar cambios | Always. It also runs the tests of the CI scripts | Yes |
| 2 · Secretos y dependencias | Always | Secrets, yes. Vulnerable dependencies only warn |
| 3 · ESLint | A package is affected | Yes |
| 4 · Tipos y compilación | A package is affected | Yes |
| 5 · Pruebas unitarias | A package is affected | Yes |
| 6 · Pruebas funcionales | A package is affected | Yes |
| 7 · Pruebas E2E | Pull request to `qa` or `main`, a change in the tests, or by hand | Yes |
| 8 · APK de prueba (móvil) | Pull request to `qa` or `main` that changes the native side of the application | No |
| 9 · Análisis SAST | Only with the repository variable `CI_SONARQUBE`: pull request to `qa` or `main`. Without an environment that has `SONAR_ENABLED` it passes without analyzing | No, unless `SONAR_BLOCKING` is `true` |
| Resultado de CI | Always | **Required by the branch rules**, with `commitlint` |

Do not rename `Resultado de CI` or `commitlint` without changing the branch rules in GitHub.

## Delivery

| Job of CD | Does |
| --- | --- |
| Producción pide aprobación | Only from `main`: fails if `MOD-<lab>-PROD` has no required reviewers |
| 1 · Escritorio | Builds the installer for Windows |
| 2 · Móvil | Builds the signed APK |
| 3 · Descargas | Uploads what 1 and 2 built to the public release of the branch |
| 4 · Web | Builds the web with the published downloads, copies it to S3 and checks that it opens |
| 5 · Versión | Tag and GitHub Release, only when 1 to 4 ended well |

A failed build of an application does not stop jobs 3 and 4: what was built is published, and the rest
stays as in the previous publication.

## Public downloads

The APK and the installers are public files of two GitHub Releases of this repository, written by
[`publish-downloads.py`](../.github/scripts/publish-downloads.py). Later they will move to S3.

| Release | Written from | Files |
| --- | --- | --- |
| `descargas-qa` | `qa` | `MentoraPredict.apk`, `MentoraPredict-Setup-<lab>.exe` for each laboratory in use, `descargas.json` |
| `descargas-prod` | `main` | `MentoraPredict.apk`, `MentoraPredict-Setup-<lab>.exe` of the production laboratory, `descargas.json` |

- The CD creates each release the first time, as a pre-release that is never "latest". They are not
  versions: their tags do not take part in the calculation of the version.
- The names do not change, so neither do the addresses:
  `https://github.com/<owner>/<repository>/releases/download/<release>/<file>`. Each publication
  replaces the files.
- `descargas.json` holds the version and the SHA-256 of each file. The web is built with it
  ([web README](../web/README.md#public-page-of-the-platform)).
- A file whose build failed keeps its previous entry. One whose upload failed leaves the manifest, so
  the web does not offer it until the next publication.
- The APK talks to one laboratory (`APPS_LAB` in QA, `PRODUCTION_LAB` in production), so the web of
  every QA laboratory offers the same APK.

## Summary of a run

The page of a CI run shows one report, written by the last job (`Resultado de CI`) with
[`summarize-tests.py`](../.github/scripts/summarize-tests.py):

| Section | Shows |
| --- | --- |
| Pruebas | Total, passed, failed and skipped tests of each level: unit, functional (screens) and end to end. The levels this CI does not run say why |
| Por aplicación | Tests of each level by package, time, flaky tests and results reused from the cache |
| Cobertura | Coverage of `packages/core` against its minimum |
| Pruebas fallidas | The name of each failed test |
| Trabajos | The result of every job, and why one was skipped |

Jobs 5 and 6 run the scripts `test:unit` and `test:component` of each package. The functional tests of job 6
are the component tests of the screens, in `*.test.tsx` files; every other test of Vitest or Jest is a unit test. A new package with tests
needs those scripts, and the tests of the CI scripts check it.

Jobs 5, 6 and 7 count their own tests from the log of Turborepo and leave the numbers in an artifact
`resultados-*`. The report only informs: the last step of the job is the one that passes or fails.

## Vulnerable dependencies

Job 2 runs Trivy on `pnpm-lock.yaml`, development dependencies included, and looks for high and
critical vulnerabilities that already have a fix. CI passes `--report-only-vulnerabilities`: a
finding does not block, it adds a warning to the run and is listed in the job summary. A scan that
cannot finish fails the job. To accept a finding for a limited time, add it with a reason and an
expiry date to [`exceptions.json`](../.github/trivy/exceptions.json).

```bash
python .github/scripts/scan-security.py dependencies   # needs Docker
```

## Only what changed

[`detect-changes.py`](../.github/scripts/detect-changes.py) reads the workspace of pnpm and passes
Turborepo one `--filter` for each affected package.

| Change | Checked |
| --- | --- |
| `web/`, `mobile/` or `desktop/` | That application |
| A package of `packages/` | The package and everything that depends on it |
| `package.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml`, `turbo.json`, `.nvmrc`, `ci.yml`, `e2e.yml`, `preparar-node` or the script itself | Everything |
| Only documentation (any `README.md`, `docs/`) | Nothing but the security scans |
| No commit to compare with | Everything |
| A run by hand | What is chosen: `ALL`, `web`, `mobile` or `desktop` |

A new application takes part as soon as its folder has a `package.json`.

A run by hand of one application also checks what it depends on, and runs its end to end tests if it
has them: `desktop` carries the web, so it checks `web` too. `mobile` has no end to end tests yet,
and those of the desktop application run in its installer workflow, not here.

## No repeated runs

- A new push to a pull request cancels the previous run (`concurrency` of GitHub; no extra action).
- Publications and tags are never cancelled halfway.
- The test APK of a pull request is a job of CI, so the checks run only once.
- A merge into `qa` or `main` does not run the tests again. The rules of those branches require the
  branch of a pull request to be up to date, so what the CI checked is what gets merged.
- Turborepo reuses the result of a task whose inputs did not change.
