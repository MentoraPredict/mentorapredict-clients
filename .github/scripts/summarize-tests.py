"""Counts the tests of the CI jobs and writes the summary of a run (docs/ci.md).

  summarize-tests.py collect <unitarias|navegador> <log> <out.json>
      In a test job: counts the tests of each package from the log of Turborepo, keeps the failed
      ones and the coverage.
  summarize-tests.py report <results folder>
      In the last job: prints the summary of the run in Markdown, from the files above and the result
      of each job (environment variables).

The log is the one of `turbo run ... --log-prefix=task`: each line starts with `package:task:`. It is
read instead of report files because Turborepo repeats the log of a task it takes from the cache.
The script only reports: it never fails because of the numbers, as the jobs already do.
"""

import json
import os
from pathlib import Path
import re
import sys

FILE_NAME = "resumen-pruebas.json"
TASKS = {"unitarias": "test", "navegador": "e2e"}
# The levels of docs/testing.md and the job that runs each one.
LEVELS = [("unitarias", "Unitarias", "VERIFICAR"), ("componentes", "De componentes (pantallas)", "VERIFICAR"),
          ("funcionales", "Funcionales y de extremo a extremo", "E2E")]
# Levels of docs/testing.md that this CI does not run.
NOT_HERE = [("De extremo a extremo en escritorio", "⚪ No corre aquí: antes de construir el instalador"),
            ("Integración con los servicios reales", "⚪ Todavía no existe"),
            ("Contrato con los servicios (Pact)", "⚪ Todavía no existe"),
            ("En un teléfono (Maestro)", "⚪ Todavía no existe")]
# The thresholds of packages/core/vitest.config.ts. Vitest is the one that fails below them.
MINIMUM_COVERAGE = 80.0
SHOWN_FAILURES = 20
STATES = {"success": "✅ Correcto", "failure": "❌ Falló", "cancelled": "⚠️ Cancelado",
          "skipped": "⚪ Omitido"}

ANSI = re.compile(r"\x1b\[[0-9;]*[A-Za-z]")
PREFIX = re.compile(r"^(?P<package>@?[\w.-]+(?:/[\w.-]+)?):(?P<task>test|e2e):(?P<text>.*)$")
# Vitest: "Tests  1 failed | 9 passed (10)". Jest: "Tests:  1 failed, 9 passed, 10 total".
TOTALS = re.compile(r"^\s*Tests:?\s+(?P<counts>\d+ .*)$")
COUNT = re.compile(r"(\d+) (passed|failed|skipped|todo)")
# Playwright ends with one line for each result: "  9 passed (12.3s)", "  1 flaky".
RESULT = re.compile(r"^\s*(?P<number>\d+) (?P<kind>passed|failed|flaky|skipped|did not run|interrupted)"
                    r"(?: \((?P<time>[\d.]+)(?P<unit>ms|s|m|h)\))?\s*$")
# Vitest: "Duration  14.69s (...)". Jest: "Time:  3.4 s, estimated 4 s".
DURATION = re.compile(r"^\s*(?:Duration|Time:)\s+(?P<time>[\d.]+)\s?(?P<unit>ms|s|m)\b")
SECONDS = {"ms": 0.001, "s": 1, "m": 60, "h": 3600}
COVERAGE = re.compile(r"^All files\s*\|\s*([\d.]+)\s*\|\s*([\d.]+)\s*\|\s*([\d.]+)\s*\|\s*([\d.]+)")
# A test of a screen lives in a .test.tsx file; every other test is a unit test. Vitest gives the
# count of each file; Jest, in verbose mode, one line for each test below the name of the file.
VITEST_FILE = re.compile(r"^\s*[✓❯↓×]\s+\S+\.test\.tsx \((?P<counts>\d+ tests?[^)]*)\)")
JEST_FILE = re.compile(r"^\s*(?:PASS|FAIL)\s+(?:\S+\s+)?(?P<file>\S+\.test\.tsx?)(?:\s+\([\d.]+ m?s\))?\s*$")
JEST_CASE = re.compile(r"^\s+(?P<mark>[✓√✕×○✎]) ")
# The name of a failed test in each runner.
VITEST_FAILURE = re.compile(r"^\s*FAIL\s{2}(?P<test>\S.*? (?:>|\[) .+)$")
JEST_FAILURE = re.compile(r"^\s*● (?P<test>(?!Console$).+)$")
# The browser project comes first only when there are several: "[movil] › e2e/a.e2e.ts:9:1 › name".
PLAYWRIGHT_FAILURE = re.compile(r"^\s{3,}(?P<test>\S.*? › .+?)[\s─]*$")


def counts(name: str = "") -> dict:
    return {"name": name, "tests": 0, "failed": 0, "skipped": 0, "flaky": 0, "seconds": 0.0,
            "cached": False, "component": {"tests": 0, "failed": 0, "skipped": 0}}


def add(total: dict, part: dict) -> dict:
    for key in ("tests", "failed", "skipped", "flaky", "seconds"):
        total[key] += part.get(key, 0)
    return total


def passed(total: dict) -> int:
    return max(total["tests"] - total["failed"] - total["skipped"], 0)


def one_line(text: str, limit: int = 160) -> str:
    """Text of a test that is safe inside a Markdown list or table."""
    text = " ".join(text.split()).replace("`", "'").replace("|", "\\|").replace("<", "&lt;")
    return text if len(text) <= limit else text[: limit - 1] + "…"


# In the test jobs -------------------------------------------------------------------------------

def collect(kind: str, log: str) -> dict:
    modules: dict = {}
    coverage: dict = {}
    failures: list = []
    # Packages whose failed tests (Playwright) or screen tests (Jest) are being listed.
    cached, listing = set(), set()

    def screen(name: str, tests: int, failed: int, skipped: int) -> None:
        part = module(name)["component"]
        part["tests"] += tests
        part["failed"] += failed
        part["skipped"] += skipped

    def module(name: str) -> dict:
        return modules.setdefault(name, counts(name))

    def failed(name: str, test: str) -> None:
        failure = {"module": name, "test": one_line(test)}
        if failure not in failures:
            failures.append(failure)

    for line in log.splitlines():
        found = PREFIX.match(ANSI.sub("", line))
        if not found or found["task"] != TASKS[kind]:
            continue
        name, text = found["package"], found["text"].removeprefix(" ")
        if text.startswith("cache hit"):
            cached.add(name)
        if kind == "navegador":
            result = RESULT.match(text)
            if result:
                number, outcome = int(result["number"]), result["kind"]
                part = module(name)
                part["tests"] += number
                part["failed"] += number if outcome in ("failed", "interrupted") else 0
                part["skipped"] += number if outcome in ("skipped", "did not run") else 0
                part["flaky"] += number if outcome == "flaky" else 0
                if result["time"]:
                    part["seconds"] += float(result["time"]) * SECONDS[result["unit"]]
                # The failed tests are listed under the line "N failed".
                listing.add(name) if outcome == "failed" else listing.discard(name)
            elif name in listing and (test := PLAYWRIGHT_FAILURE.match(text)):
                failed(name, test["test"])
            continue
        if totals := TOTALS.match(text):
            for number, outcome in COUNT.findall(totals["counts"]):
                part = module(name)
                part["tests"] += int(number)
                part["failed"] += int(number) if outcome == "failed" else 0
                part["skipped"] += int(number) if outcome in ("skipped", "todo") else 0
        elif duration := DURATION.match(text):
            module(name)["seconds"] += float(duration["time"]) * SECONDS[duration["unit"]]
        elif row := COVERAGE.match(text.strip()):
            statements, branches, functions, lines = (float(value) for value in row.groups())
            coverage[name] = {"module": name, "lines": lines, "branches": branches,
                              "functions": functions, "statements": statements}
        elif file := VITEST_FILE.match(text):
            found_counts = {outcome: int(number) for number, outcome in COUNT.findall(file["counts"])}
            screen(name, int(file["counts"].split()[0]), found_counts.get("failed", 0),
                   found_counts.get("skipped", 0) + found_counts.get("todo", 0))
        elif file := JEST_FILE.match(text):
            listing.add(name) if file["file"].endswith(".tsx") else listing.discard(name)
        elif name in listing and (case := JEST_CASE.match(text)):
            screen(name, 1, int(case["mark"] in "✕×"), int(case["mark"] in "○✎"))
        elif test := VITEST_FAILURE.match(text) or JEST_FAILURE.match(text):
            listing.discard(name)
            failed(name, test["test"])
        elif text.startswith("Test Suites:"):
            listing.discard(name)
    for name in cached & modules.keys():
        modules[name]["cached"] = True
    return {"kind": kind, "modules": list(modules.values()), "failures": failures,
            "coverage": list(coverage.values())}


# In the last job --------------------------------------------------------------------------------

def read_results(root: Path) -> tuple:
    """Modules by type and name, coverage and failures of every file under root."""
    modules: dict = {}
    coverage, failures = [], []
    for path in sorted(root.rglob(FILE_NAME)) if root.is_dir() else []:
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
            kind = data["kind"]
        except (ValueError, KeyError):
            continue
        for part in data.get("modules", []):
            modules.setdefault(kind, {})[part["name"]] = part
        coverage += data.get("coverage", [])
        failures += [{**failure, "kind": kind} for failure in data.get("failures", [])]
    return modules, coverage, failures


JOBS = [("CAMBIOS", "1 · Detectar cambios"), ("SECRETOS", "2 · Secretos y dependencias"),
        ("LINT", "3 · ESLint"), ("VERIFICAR", "4 · Tipos, pruebas y compilación"), ("E2E", "5 · E2E")]


def state(job: str, env: dict) -> str:
    result = env.get(job, "")
    if result != "skipped":
        return STATES.get(result, "⚪ Sin resultado")
    if env.get("CAMBIOS") != "success":
        return "⚪ Omitido: falló un trabajo anterior"
    if job == "E2E" and env.get("HAY_E2E") != "true":
        return "⚪ Omitido: solo en PR a qa o main, o si cambian las pruebas"
    if job != "E2E" and env.get("HAY") != "true":
        return "⚪ Omitido: el cambio no le afecta"
    return "⚪ Omitido: falló un trabajo anterior"


def by_level(modules: dict) -> dict:
    """{level: {package: counts}}: the screen tests apart from the other tests of each package."""
    levels = {level: {} for level, _, _ in LEVELS}
    for name, part in modules.get("unitarias", {}).items():
        component = part.get("component") or {}
        unit = {key: part[key] - component.get(key, 0) for key in ("tests", "failed", "skipped")}
        for level, found in (("unitarias", unit), ("componentes", component)):
            if found.get("tests"):
                levels[level][name] = {**counts(name), **found}
    levels["funcionales"] = modules.get("navegador", {})
    return levels


def test_row(label: str, job_state: str, parts: list, job_has_failures: bool) -> str:
    total = counts()
    for part in parts:
        add(total, part)
    if total["failed"]:
        job_state = STATES["failure"]
    elif job_state == STATES["failure"]:
        # The job failed: because of tests of another level, or because of something else.
        job_state = STATES["success"] if job_has_failures else "❌ Falló el trabajo"
    if not total["tests"]:
        if job_state == STATES["success"]:
            job_state = "✅ Correcto (sin pruebas)"
        return f"| {label} | {job_state} | – | – | – | – |"
    return (f"| {label} | {job_state} | {total['tests']} | {passed(total)} | {total['failed']} | "
            f"{total['skipped']} |")


def short(name: str) -> str:
    return name.rsplit("/", 1)[-1]


def application_row(name: str, levels: dict, modules: dict) -> str:
    cells = [str(levels[level][name]["tests"]) if name in levels[level] else "–" for level, _, _ in LEVELS]
    total, notes = counts(), []
    for part in (modules.get(kind, {}).get(name) for kind in TASKS):
        if part:
            add(total, part)
            notes += ["sin cambios: resultado guardado"] if part["cached"] else []
    if total["flaky"]:
        notes.append(f"Inestables (pasaron al reintentar): {total['flaky']}")
    return (f"| {short(name)} | {' | '.join(cells)} | {total['tests']} | {total['failed']} | "
            f"{total['skipped']} | {total['seconds']:.1f} s | {'; '.join(notes) or '–'} |")


def report(results: Path, env: dict) -> str:
    modules, coverage, failures = read_results(results)
    levels = by_level(modules)
    broken = [label for job, label in JOBS if env.get(job) in ("failure", "cancelled")]
    lines = ["## Resumen de CI", "",
             f"**❌ Con fallos:** {', '.join(broken)}." if broken else "**✅ Ningún trabajo falló.**", "",
             "### Pruebas", "",
             "| Tipo | Estado | Total | Correctas | Fallidas | Omitidas |",
             "| --- | --- | ---: | ---: | ---: | ---: |"]
    for level, label, job in LEVELS:
        job_has_failures = any(part["failed"] for other, _, runs in LEVELS if runs == job
                               for part in levels[other].values())
        lines.append(test_row(label, state(job, env), list(levels[level].values()), job_has_failures))
    lines += [f"| {label} | {why} | – | – | – | – |" for label, why in NOT_HERE]
    lines += ["", "Unitarias: reglas y lógica. De componentes: pantallas con un API simulado. "
                  "Funcionales: la aplicación en un navegador (Playwright), con las reglas de accesibilidad."]

    names = sorted({name for found in modules.values() for name in found})
    if names:
        lines += ["", "### Por aplicación", "",
                  "| Aplicación | Unitarias | De componentes | Funcionales | Total | Fallidas | Omitidas "
                  "| Tiempo | Notas |",
                  "| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |"]
        lines += [application_row(name, levels, modules) for name in names]
    if coverage:
        lines += ["", "### Cobertura", "",
                  "| Paquete | Líneas | Ramas | Funciones | Sentencias | Mínimo |",
                  "| --- | ---: | ---: | ---: | ---: | ---: |"]
        for row in sorted(coverage, key=lambda row: row["module"]):
            values = " | ".join(f"{'✅' if row[key] >= MINIMUM_COVERAGE else '❌'} {row[key]:.2f} %"
                                for key in ("lines", "branches", "functions", "statements"))
            lines.append(f"| {short(row['module'])} | {values} | {MINIMUM_COVERAGE:.0f} % |")
    if failures:
        lines += ["", "### Pruebas fallidas", ""]
        lines += [f"- {short(failure['module'])}: `{failure['test']}`" for failure in failures[:SHOWN_FAILURES]]
        if len(failures) > SHOWN_FAILURES:
            lines.append(f"- y {len(failures) - SHOWN_FAILURES} más, en el registro del trabajo.")

    lines += ["", "### Trabajos", "", "| Trabajo | Resultado |", "| --- | --- |"]
    lines += [f"| {label} | {state(job, env)} |" for job, label in JOBS]
    apk = "⚪ No bloquea: se revisa en su trabajo" if env.get("APK") == "true" else \
        "⚪ Omitido: solo en PR a qa o main"
    lines.append(f"| 6 · APK de prueba (móvil) | {apk} |")
    lines += ["", f"Paquetes afectados: `{env.get('PAQUETES') or 'no disponibles'}`."]
    return "\n".join(lines) + "\n"


def main(arguments: list, env: dict) -> int:
    if len(arguments) == 4 and arguments[0] == "collect" and arguments[1] in TASKS:
        log = Path(arguments[2])
        data = collect(arguments[1], log.read_text(encoding="utf-8", errors="replace") if log.is_file() else "")
        Path(arguments[3]).write_text(json.dumps(data, ensure_ascii=False), encoding="utf-8")
    elif len(arguments) == 2 and arguments[0] == "report":
        # The tables have marks and accents, whatever the encoding of the terminal.
        sys.stdout.reconfigure(encoding="utf-8")
        print(report(Path(arguments[1]), env), end="")
    else:
        print(__doc__, file=sys.stderr)
        return 2
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:], dict(os.environ)))
