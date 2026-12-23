"""Counts the tests of the CI jobs and writes the summary of a run (docs/ci.md).

  summarize-tests.py collect <unitarias|componentes|e2e> <log> <out.json>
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
# The levels of docs/testing.md: the Turborepo task and the job (variable) that run each one. The
# component tests are shown as "Funcionales", the name mentorapredict-services gives them.
TASKS = {"unitarias": "test:unit", "componentes": "test:component", "e2e": "e2e"}
LEVELS = [("unitarias", "Unitarias", "UNITARIAS"), ("componentes", "Funcionales (pantallas)", "COMPONENTES"),
          ("e2e", "De extremo a extremo (E2E)", "E2E")]
# Levels that this CI does not run.
NOT_HERE = [("E2E de la aplicación de escritorio", "⚪ No corre aquí: antes de construir el instalador"),
            ("Integración con los servicios reales", "⚪ Todavía no existe"),
            ("Contrato con los servicios (Pact)", "⚪ Todavía no existe"),
            ("E2E en un teléfono (Maestro)", "⚪ Todavía no existe")]
JOBS = [("CAMBIOS", "1 · Detectar cambios"), ("SECRETOS", "2 · Secretos y dependencias"),
        ("LINT", "3 · ESLint"), ("TIPOS", "4 · Tipos y compilación"), ("UNITARIAS", "5 · Pruebas unitarias"),
        ("COMPONENTES", "6 · Pruebas funcionales"), ("E2E", "7 · Pruebas E2E"),
        ("SAST", "9 · Análisis SAST")]
# The thresholds of packages/core/vitest.config.ts. Vitest is the one that fails below them.
MINIMUM_COVERAGE = 80.0
SHOWN_FAILURES = 20
STATES = {"success": "✅ Correcto", "failure": "❌ Falló", "cancelled": "⚠️ Cancelado",
          "skipped": "⚪ Omitido"}

ANSI = re.compile(r"\x1b\[[0-9;]*[A-Za-z]")
PREFIX = re.compile(r"^(?P<package>@?[\w.-]+(?:/[\w.-]+)?):(?P<task>test:unit|test:component|e2e):(?P<text>.*)$")
# Vitest: "Tests  1 failed | 9 passed (10)". Jest: "Tests:  1 failed, 9 passed, 10 total".
# It only finds where the counts start: they are the rest of the line.
TOTALS = re.compile(r"^\s*+Tests:?+\s++(?=\d++ )")
COUNT = re.compile(r"(\d+) (passed|failed|skipped|todo)")
# Playwright ends with one line for each result: "  9 passed (12.3s)", "  1 flaky".
RESULT = re.compile(r"^\s*(?P<number>\d+) (?P<kind>passed|failed|flaky|skipped|did not run|interrupted)"
                    r"(?: \((?P<time>[\d.]+)(?P<unit>ms|s|m|h)\))?\s*$")
# Vitest: "Duration  14.69s (...)". Jest: "Time:  3.4 s, estimated 4 s".
DURATION = re.compile(r"^\s*(?:Duration|Time:)\s+(?P<time>[\d.]+)\s?(?P<unit>ms|s|m)\b")
SECONDS = {"ms": 0.001, "s": 1, "m": 60, "h": 3600}
COVERAGE = re.compile(r"^All files\s*\|\s*([\d.]+)\s*\|\s*([\d.]+)\s*\|\s*([\d.]+)\s*\|\s*([\d.]+)")
# The name of a failed test in each runner.
VITEST_FAILURE = re.compile(r"^\s*+FAIL\s{2}(?=\S)")
# What tells the name of a test from the name of a file: "file > suite > test" or "file [ file ]".
VITEST_SEPARATOR = re.compile(r" [>\[] .")
JEST_FAILURE = re.compile(r"^\s*● (?P<test>(?!Console$).+)$")
# The browser project comes first only when there are several: "[movil] › e2e/a.e2e.ts:9:1 › name".
PLAYWRIGHT_FAILURE = re.compile(r"^\s{3,}+(?=\S)")


def counts(name: str = "") -> dict:
    return {"name": name, "tests": 0, "failed": 0, "skipped": 0, "flaky": 0, "seconds": 0.0,
            "cached": False}


def add(total: dict, part: dict) -> dict:
    for key in ("tests", "failed", "skipped", "flaky", "seconds"):
        total[key] += part.get(key, 0)
    return total


def passed(total: dict) -> int:
    return max(total["tests"] - total["failed"] - total["skipped"], 0)


def vitest_failure(text: str) -> str | None:
    """Name of the failed test in a line of Vitest, or None."""
    start = VITEST_FAILURE.match(text)
    if not start:
        return None
    test = text[start.end():]
    return test if VITEST_SEPARATOR.search(test) else None


def playwright_failure(text: str) -> str | None:
    """Name of the failed test in a line of Playwright, without the rule that closes it, or None."""
    start = PLAYWRIGHT_FAILURE.match(text)
    if not start:
        return None
    test = text[start.end():]
    separator = test.find(" › ")
    # The shortest name has one character after the first "›".
    shortest = separator + len(" › ") + 1
    if separator < 0 or len(test) < shortest:
        return None
    end = len(test)
    while end > shortest and (test[end - 1] == "─" or test[end - 1].isspace()):
        end -= 1
    return test[:end]


def jest_failure(text: str) -> str | None:
    """Name of the failed test in a line of Jest, or None."""
    found = JEST_FAILURE.match(text)
    return found["test"] if found else None


def one_line(text: str, limit: int = 160) -> str:
    """Text of a test that is safe inside a Markdown list or table."""
    text = " ".join(text.split()).replace("`", "'").replace("|", "\\|").replace("<", "&lt;")
    return text if len(text) <= limit else text[: limit - 1] + "…"


# In the test jobs -------------------------------------------------------------------------------

def collect(kind: str, log: str) -> dict:
    modules: dict = {}
    coverage: dict = {}
    failures: list = []
    # `listing`: packages whose failed tests of Playwright are being listed.
    cached, listing = set(), set()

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
        if kind == "e2e":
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
            elif name in listing and (test := playwright_failure(text)):
                failed(name, test)
            continue
        if totals := TOTALS.match(text):
            for number, outcome in COUNT.findall(text[totals.end():]):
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
        elif test := vitest_failure(text) or jest_failure(text):
            failed(name, test)
    for name in cached & modules.keys():
        modules[name]["cached"] = True
    return {"kind": kind, "modules": list(modules.values()), "failures": failures,
            "coverage": list(coverage.values())}


# In the last job --------------------------------------------------------------------------------

def read_results(root: Path) -> tuple:
    """Modules by level and name, coverage and failures of every file under root."""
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
        failures += data.get("failures", [])
    return modules, coverage, failures


# What the analysis answered when it does not block: the job succeeds and this says what happened.
SAST_STATES = {"": "⚪ Sin análisis: ningún ambiente tiene SONAR_ENABLED",
               "gate": "⚠️ Quality gate no superado (no bloquea)",
               "down": "⚠️ Sin analizar: falta configuración o el servidor no responde (no bloquea)",
               "error": "⚠️ El análisis no llegó al servidor (no bloquea)"}


def state(job: str, env: dict) -> str:
    result = env.get(job, "")
    if job == "SAST" and result == "skipped":
        return "⚪ Omitido: solo en PR a qa o main y con CI_SONARQUBE"
    if job == "SAST" and result == "success":
        return SAST_STATES.get(env.get("SAST_ESTADO", ""), STATES["success"])
    if result != "skipped":
        return STATES.get(result, "⚪ Sin resultado")
    if env.get("CAMBIOS") != "success":
        return "⚪ Omitido: falló un trabajo anterior"
    if job == "E2E" and env.get("HAY_E2E") != "true":
        return "⚪ Omitido: solo en PR a qa o main, o si cambian las pruebas"
    if job != "E2E" and env.get("HAY") != "true":
        return "⚪ Omitido: el cambio no le afecta"
    return "⚪ Omitido: falló un trabajo anterior"


def test_row(label: str, job_state: str, parts: list) -> str:
    total = counts()
    for part in parts:
        add(total, part)
    if total["failed"]:
        job_state = STATES["failure"]
    if not total["tests"]:
        if job_state == STATES["success"]:
            job_state = "✅ Correcto (sin pruebas)"
        return f"| {label} | {job_state} | – | – | – | – |"
    return (f"| {label} | {job_state} | {total['tests']} | {passed(total)} | {total['failed']} | "
            f"{total['skipped']} |")


def short(name: str) -> str:
    return name.rsplit("/", 1)[-1]


def application_row(name: str, modules: dict) -> str:
    cells, total, notes = [], counts(), []
    for level, _, _ in LEVELS:
        part = modules.get(level, {}).get(name)
        cells.append(str(part["tests"]) if part else "–")
        if part:
            add(total, part)
            if part["cached"] and "sin cambios: resultado guardado" not in notes:
                notes.append("sin cambios: resultado guardado")
    if total["flaky"]:
        notes.append(f"Inestables (pasaron al reintentar): {total['flaky']}")
    return (f"| {short(name)} | {' | '.join(cells)} | {total['tests']} | {total['failed']} | "
            f"{total['skipped']} | {total['seconds']:.1f} s | {'; '.join(notes) or '–'} |")


def report(results: Path, env: dict) -> str:
    modules, coverage, failures = read_results(results)
    broken = [label for job, label in JOBS if env.get(job) in ("failure", "cancelled")]
    lines = ["## Resumen de CI", "",
             f"**❌ Con fallos:** {', '.join(broken)}." if broken else "**✅ Ningún trabajo falló.**", "",
             "### Pruebas", "",
             "| Tipo | Estado | Total | Correctas | Fallidas | Omitidas |",
             "| --- | --- | ---: | ---: | ---: | ---: |"]
    lines += [test_row(label, state(job, env), list(modules.get(level, {}).values()))
              for level, label, job in LEVELS]
    lines += [f"| {label} | {why} | – | – | – | – |" for label, why in NOT_HERE]
    lines += ["", "Unitarias: reglas y lógica. Funcionales: cada pantalla con un API simulado. "
                  "E2E: recorridos completos en un navegador (Playwright), con las reglas de accesibilidad."]

    names = sorted({name for found in modules.values() for name in found})
    if names:
        lines += ["", "### Por aplicación", "",
                  "| Aplicación | Unitarias | Funcionales | E2E | Total | Fallidas | Omitidas "
                  "| Tiempo | Notas |",
                  "| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- |"]
        lines += [application_row(name, modules) for name in names]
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
    rows = [f"| {label} | {state(job, env)} |" for job, label in JOBS]
    apk = "⚪ No bloquea: se revisa en su trabajo" if env.get("APK") == "true" else \
        "⚪ Omitido: solo en PR a qa o main"
    # Its number goes before the analysis, which is the last of the list.
    rows.insert(-1, f"| 8 · APK de prueba (móvil) | {apk} |")
    lines += rows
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
