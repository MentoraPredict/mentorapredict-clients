# MentoraPredict

MentoraPredict is a school management platform for Ecuadorian schools (basic and high school education) built around a virtual classroom. It connects what happens in class with grades, attendance, family communication and student welfare, and uses those signals to warn teachers and counselors about students at risk of dropping out, before it happens.

This repository, **mentorapredict-clients**, holds the client side of the platform: the web, mobile and desktop applications and the public site. The server side (the microservices, the shared contracts and the infrastructure) lives in [`mentorapredict-services`](https://github.com/MentoraPredict/mentorapredict-services).

> MentoraPredict is an academic project of the Universidad Central del Ecuador (Distributed Programming course). It is not launched as a commercial product.

## Overview

MentoraPredict puts the daily work of teachers and students in one place. Teachers publish materials, assignments and quizzes; students hand in work and read feedback; families follow progress; and the institution closes academic periods, issues official report cards and follows the rules of the Ministry of Education by configuration.

The platform is modular: each institution activates only the modules it needs (enrollment, grading, attendance, communication, student welfare, early warning, analytics, tuition, coexistence, technical high school, and more). The virtual classroom is the core, and everything else connects to it.

## Problem Statement

In Ecuadorian schools, dropout and low performance are rarely sudden. They are a process whose signals already exist inside the institution, but scattered: accumulated absences, falling grades, behavior changes, late tuition payments and family context known by the counseling team. When someone puts these signals together, the student has usually stopped attending.

School management is fragmented:

- Grades live in spreadsheets or notebooks, and report cards are built by hand.
- Attendance is found late, so the regulatory absence threshold is crossed without warning.
- Families are contacted through personal messaging groups, with no traceability and with exposure of minors' data.
- Counseling files are kept on paper, without systematic follow-up or alerts.
- Assignments and materials are spread across messaging groups, email and external classrooms, and none of that reaches grades, families or alerts.
- Regulation changes are noticed late, and handling minors' data without controls is costly under the Ecuadorian data protection law (LOPDP).

## System Objective

Digitalize the full academic cycle of an institution and use its data to detect academic risk early. In short:

1. Digitalize enrollment, grading, attendance and official documents in each institution.
2. Apply the rules of the Ministry of Education by configuration, so report cards are never issued with an outdated calculation rule.
3. Detect risk of dropout or low performance early enough to intervene, with explainable alerts that a person reviews.
4. Protect the data of minors: access is controlled by role and every access to personal data is audited.
5. Work for institutions with limited connectivity: essential operations can be completed offline.
6. Make the virtual classroom the daily workplace, with its results connected to grades, notices and early warning.
7. Keep the product up to date with regulation, always with a human decision.

## Architecture Overview

The server side is a set of **29 microservices** (Java 21 and Spring Boot) organized as a Gradle multiproject monorepo. The services are split into three work modules (A, B and C) that are developed separately and integrate only through events and asynchronous commands.

- **Service design:** hexagonal structure (`domain`, `application`, `infrastructure`, `interfaces`), verified with ArchUnit. A service depends only on `libs/*`, never on another service.
- **Communication:** each module exposes one REST facade (`tenant-service`, `people-service` and `classroom-service`) and talks to its own services with gRPC. Between modules there are no synchronous calls: only Kafka, RabbitMQ and MQTT messages.
- **Contracts:** OpenAPI, Avro and gRPC definitions live in `libs/contracts`. The clients generate their types from the same files.
- **Data:** PostgreSQL with multi-tenancy by institution (row level security). Each database cluster serves services of a single module.
- **Identity:** Keycloak (OIDC and OAuth 2) with optional federation to each institution's identity system or Active Directory.
- **Delivery:** Terraform for infrastructure, Kubernetes (EKS) for runtime and Argo CD for GitOps. Observability uses OpenTelemetry, with the module as a label on every metric, log and trace.
- **Machine learning:** the risk inference service and the data analysis code are written in Python and live in `ml/`.

## Core Platform Capabilities

| Capability | What it does |
| --- | --- |
| Virtual classroom (core) | Classrooms per subject, section and period; units and content; assignments with feedback; quizzes; announcements; activity signals for early warning |
| Institutional core | Institutions, users and roles, people and guardians, academic structure, schedules and audit trail |
| Enrollment | Admission, quotas and enrollment |
| Grading and promotion | Grades, averages, period closing, report cards, certificates and promotion rules |
| Attendance | Per-class records, justifications and absence thresholds |
| Early warning | Academic and behavioral risk, kept separate, with alerts that explain their reasons and are reviewed by a person |
| Communication | Notices, scheduled summons to guardians with confirmation, reminders and contact preferences |
| Student welfare | Counseling cases, automatic referrals and confidential follow-up |
| Coexistence | Behavior code of each institution, due process, sanctions and educative measures, kept apart from academic performance |
| Analytics and reports | Dashboards, official reports and exports |
| Tuition and finance | Charges, late payments and reconciliation with payment gateways |
| Integrations and identity | Ministry of Education and tax integrations, messaging providers, federated login and Active Directory |
| Regulation watch | Internal tool that follows regulation changes and proposes adjustments for a person to decide |
| Technical high school | Project-based learning, training modules, practices and competency assessment for technical specialties |

## Vision

A school where the information that already exists stops being scattered. Teachers work in a classroom that feeds grades, notices and alerts by itself. Families know what happens, when it happens. Counselors receive the right signals, with the reasons behind them, while there is still time to help. And the institution complies with the rules by default, protecting the data of minors.

The prediction supports people, it never replaces them: every alert is explainable and reviewed by a person before any action is taken.

---

# Repository

## Structure

```text
mentorapredict-clients/
├── web/            web application (React + Vite + TypeScript)
│   └── features/   feature folders: a/, b/ and c/ (one per module)
├── mobile/         mobile application (React Native with Expo)
│   └── features/   feature folders: a/, b/ and c/ (one per module)
├── desktop/        desktop application (Electron, packages the web app)
├── docs-site/      reserved for the documentation site (Astro + Contentful)
├── packages/       core/ (shared by web and mobile) and e2e/ (end to end tests)
├── pnpm-workspace.yaml
├── turbo.json
└── package.json
```

The folders `web/`, `mobile/`, `desktop/` and `packages/` are the workspace, filled by the task of each application. The public page of the platform is part of `web/`. `docs-site/` has no application yet and joins the workspace when it has one. When the web app is created with Vite, the feature folders will move to `web/src/features/`.

Rules:

- The API client types are generated from the OpenAPI files of `mentorapredict-services` (`libs/contracts`).
- Do not commit secrets, keys or real data: **this repository is public**.

## Requirements

| Tool | Used for |
| --- | --- |
| Git | Cloning and working with branches |
| Node.js 22.13 or later (CI uses the version of [`.nvmrc`](.nvmrc)) | Running the tools |
| pnpm | Package manager of the workspace. `corepack enable` activates the version of `packageManager` in `package.json` |

Turborepo is not installed separately: it comes as a development dependency of the root `package.json`.
The CI scripts in `.github/scripts` also need Python 3, and the secret scan needs Docker.

## Getting started

```bash
git clone https://github.com/MentoraPredict/mentorapredict-clients.git
cd mentorapredict-clients
git checkout dev
pnpm install
pnpm exec turbo --version
```

Root commands (they run the task in every package that defines it, with cache):

```bash
pnpm build
pnpm lint
pnpm typecheck
pnpm test
pnpm check     # lint, typecheck, test and build
pnpm e2e       # end to end tests with Playwright (docs/testing.md)
pnpm dev
```

A package takes part in a task when its `package.json` has a script with that name. `build` expects
its output in `dist/`; an application that writes elsewhere must declare it in `turbo.json`.
[`.env.example`](.env.example) lists the public settings of the web application.

## Continuous integration

Every pull request to `dev`, `qa` and `main`, and every merge into `dev`, runs
[`ci.yml`](.github/workflows/ci.yml): secret and dependency scans and, only for the applications that
the change affects, ESLint, type check, tests and build. End to end tests run before a release.
See [continuous integration](docs/ci.md) and [testing](docs/testing.md).

On a computer with little memory, `pnpm check --concurrency=1` runs one task at a time.

To run the scan and the script tests locally:

```bash
python .github/scripts/scan-security.py repo
python -m unittest discover -s .github/scripts/tests
```

## Infrastructure

The frontend and the backend share one AWS infrastructure. Its Terraform lives in
`mentorapredict-services`; see [shared infrastructure](docs/infrastructure.md). To publish the web,
the installer and the APK, fill in the [settings of GitHub](.github/ENVIRONMENT-SETUP.md).

Work branches start from `dev`. Before opening your first pull request, read the [contributing guide](CONTRIBUTING.md).

## Folder ownership

| Module | What it does in this repository |
| --- | --- |
| **A. Platform and external services** | Owns the web shell, the base routes, the design system and the common configuration; works in `web/features/a/` |
| **B. People, enrollment and support** | Works on its screens inside `web/features/b/` |
| **C. Classroom, grades and risk** | Works on its screens inside `web/features/c/`, including the classroom web client |

## Branches and approval

- Permanent branches: `dev` (development), `qa` and `main` (production).
- Nobody pushes directly to them: everything goes through a pull request.
- In `dev` and `qa`, each person reviews and merges their own PR.
- The `qa` to `main` step is approved by the course instructor.
