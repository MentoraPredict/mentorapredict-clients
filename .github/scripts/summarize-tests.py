"""Writes in Markdown how many tests of each package passed, from the log of a Turborepo run (docs/ci.md).

  summarize-tests.py <log> <title>

The log is the one of `turbo run ... --log-prefix=task`: each line starts with `package:task:`. It is
read instead of report files because Turborepo repeats the log of a task it takes from the cache.
"""

import re
import sys
from pathlib import Path


ANSI = re.compile(r"\x1b\[[0-9;]*[A-Za-z]")
PREFIX = re.compile(r"^(?P<package>@?[\w.-]+(?:/[\w.-]+)?):(?:test|e2e):(?P<text>.*)$")
# Vitest: "Tests  1 failed | 9 passed (10)". Jest: "Tests:  1 failed, 9 passed, 10 total".
TOTALS = re.compile(r"^\s*Tests:?\s+(?P<counts>\d+ .*)$")
# Playwright ends with one line for each result: "  9 passed (12.3s)", "  1 flaky".
RESULT = re.compile(r"^\s*(\d+) (passed|failed|flaky|skipped|did not run)(?: \([\d.]+m?s?\))?\s*$")
COUNT = re.compile(r"(\d+) (passed|failed|flaky|skipped|todo|did not run)")
COLUMNS = {"passed": "passed", "flaky": "passed", "failed": "failed", "skipped": "skipped",
           "todo": "skipped", "did not run": "skipped"}


def count(log: str) -> dict:
    """{package: {"passed": n, "failed": n, "skipped": n}} of the tests the log reports."""
    packages = {}
    for line in log.splitlines():
        found = PREFIX.match(ANSI.sub("", line))
        if not found:
            continue
        totals = TOTALS.match(found["text"])
        if totals:
            results = COUNT.findall(totals["counts"])
        else:
            result = RESULT.match(found["text"])
            results = [result.groups()] if result else []
        for number, kind in results:
            row = packages.setdefault(found["package"], {"passed": 0, "failed": 0, "skipped": 0})
            row[COLUMNS[kind]] += int(number)
    return packages


def table(title: str, packages: dict) -> str:
    if not packages:
        return f"### {title}\n\nNo se ejecutó ninguna prueba.\n"
    total = {column: sum(row[column] for row in packages.values()) for column in ("passed", "failed", "skipped")}
    rows = [f"| `{name}` | {row['passed']} | {row['failed']} | {row['skipped']} |"
            for name, row in sorted(packages.items())]
    rows.append(f"| **Total** | **{total['passed']}** | **{total['failed']}** | **{total['skipped']}** |")
    return "\n".join([f"### {title}", "", "| Paquete | Pasaron | Fallaron | Omitidas |",
                      "| --- | ---: | ---: | ---: |", *rows, ""])


def main(arguments: list) -> None:
    log, title = arguments
    sys.stdout.buffer.write(table(title, count(Path(log).read_text(encoding="utf-8", errors="replace"))).encode("utf-8"))


if __name__ == "__main__":
    main(sys.argv[1:])
