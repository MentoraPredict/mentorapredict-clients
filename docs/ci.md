# Continuous integration and delivery

The full design is DOC-A-INF-07; this is the map of the workflows of this repository.

## Workflows

| Name in GitHub | File | Runs on | Does |
| --- | --- | --- | --- |
| CI | [`ci.yml`](../.github/workflows/ci.yml) | Pull request to `dev`, `qa` and `main`; merge into `dev`; by hand | Checks what the change affects |
| E2E | [`e2e.yml`](../.github/workflows/e2e.yml) | Called by CI; by hand | Playwright and axe |
| Commits y título del PR | [`commitlint.yml`](../.github/workflows/commitlint.yml) | Pull request | Conventional Commits |
| CD · Web en S3 | [`cd.yml`](../.github/workflows/cd.yml) | Merge into `qa`; by hand | Web in the S3 bucket of each laboratory, see [infrastructure](infrastructure.md#publication-in-s3) |
| Móvil · APK | [`mobile-apk.yml`](../.github/workflows/mobile-apk.yml) | Merge into `qa` and `main`; by hand | Android APK, see the [mobile README](../mobile/README.md#distribution) |
| Escritorio · Instalador | [`desktop-installer.yml`](../.github/workflows/desktop-installer.yml) | Merge into `qa` and `main`; by hand | Installer for Windows, see the [desktop README](../desktop/README.md) |
| Versiones · Etiqueta y release | [`release-tags.yml`](../.github/workflows/release-tags.yml) | Merge into `qa` and `main`; by hand | Tag and GitHub Release (DOC-GES-09) |

Shared steps live in `.github/actions/`: `preparar-node` (Node, pnpm and dependencies) and
`android-apk` (native project and Gradle build).

## Jobs of CI

| Job | Runs when | Blocks the merge |
| --- | --- | --- |
| 1 · Detectar cambios | Always. It also runs the tests of the CI scripts | Yes |
| 2 · Secretos y dependencias | Always | Secrets, yes. Vulnerable dependencies only warn |
| 3 · ESLint | A package is affected | Yes |
| 4 · Tipos, pruebas y compilación | A package is affected | Yes |
| 5 · E2E | Pull request to `qa` or `main`, a change in the tests, or by hand | Yes |
| 6 · APK de prueba (móvil) | Pull request to `qa` or `main` that changes the native side of the application | No |
| Resultado de CI | Always | **Required by the branch rules**, with `commitlint` |

Do not rename `Resultado de CI` or `commitlint` without changing the branch rules in GitHub.

## Vulnerable dependencies

Job 2 runs Trivy on `pnpm-lock.yaml`, development dependencies included, and looks for high and
critical vulnerabilities that already have a fix. For now a finding only adds a warning; a scan that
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
| A run by hand, or no commit to compare with | Everything |

A new application takes part as soon as its folder has a `package.json`.

## No repeated runs

- A new push to a pull request cancels the previous run (`concurrency` of GitHub; no extra action).
- Publications (APK, installer and tags) are never cancelled halfway.
- The test APK of a pull request is a job of CI, so the checks run only once.
- Merges into `qa` and `main` do not run CI by themselves; `Móvil · APK`, `CD · Web en S3` and
  `Escritorio · Instalador` call it for their application and what it depends on.
- Turborepo reuses the result of a task whose inputs did not change.
