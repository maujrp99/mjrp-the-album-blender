#!/usr/bin/env python3
# cópia carimbada do MJRP Harness · versão 2026-12-13 · fonte 191db6fac · não edite aqui — edite no harness e rode `new_project.py --refresh-kernel`
"""
test_coverage.py - the project's test-coverage file, generated from a MEASURED run of its own suite (F387, S-261).

Born 2026-12-01 (harness-kaizen 08:53): a child's push spent ~9 min in its pre-push suite, and the MJRP asked whether the number of tests
was absurd. The first table by category and kind came from the test FILE names and a keyword classifier (two kinds off by ~40 %, 60 cases
lost to a regex that broke on a test name with `>`), and the agent presented it as fact. The MJRP's rule: every number comes from a measured
run, never by hand («SEM INVENTAR»), with the measured time of each line. This script is the only writer of that file.

What it reads (decided in the contract, never at run time): the `test_coverage:` block of `.mjrp-project.yml`:
  runs:            {<name>: {command: "... {junit} ...", stage: push|nightly, timeout_s: 3600}}   {junit} becomes the JUnit XML path
  tests_glob:      [globs of the test files]     their digest says whether the file is still in step with the tests
  category_depth:  N (optional)                  a category is the test file's folder, cut to N parts (0 or absent: the whole folder)
  kinds:           {<kind>: [patterns]}          per test CASE, first match in the order written; no match is `unit`.
                                                 A pattern is a glob of the test file (`tests/web/**`) or `name:<regex>` against
                                                 `<classname>::<name>` of the case
  budget:          {status: proposal|confirmed, push_seconds: N, max_share: {<kind>: 0.0-1.0}}   judged by test_coverage_check.py
Kinds: unit (unidade) · browser (navegador) · build · boundary (fronteira) · integration (integração).

What it writes: `docs/specs/test-coverage.md` - frontmatter (format test-coverage@1, the run's totals, the tests' digest) and three
tables: the runs (wall time), one row per category (what the tests cover, the count per kind, cases, files, the summed case time in s and
min) and the budget. The «O que cobre» cell comes from `docs/specs/test-coverage-notes.json`, written by `describe` after READING the
tests, stamped with the digest of the category's cases; when the cases change, the cell says it must be reviewed; when nobody wrote
it, the cell shows the cases' own titles and says the description is missing. A file name is never a description.

Usage:
  python3 mjrp-scripts/test_coverage.py run <project>                          run every declared run, measure, write the file
  python3 mjrp-scripts/test_coverage.py build <project> --junit <run>=<xml> [--seconds <run>=<s>]   from XML already written
  python3 mjrp-scripts/test_coverage.py describe <project> <category> "<what the tests assert>"
  python3 mjrp-scripts/test_coverage.py projects [<parent folder>] [--json]    the projects with the file (the daily sheet sync)
Exit: 0 written · 1 written, but a run had failing cases · 2 not evaluable (no contract block, a run wrote no JUnit, unreadable XML).
Standard library plus `_contract` (a `_*.py`, carried to the children with this file). The XML is parsed with xml.etree, never a regex.
"""
import fnmatch
import hashlib
import json
import re
import shutil
import subprocess
import sys
import tempfile
import time
import xml.etree.ElementTree as ET
from datetime import datetime
from pathlib import Path

import pathlib as _pl, sys as _sys  # noqa: E401  (this script's folder on sys.path even when it is loaded by path)
_sys.path[:0] = [d for d in [str(_pl.Path(__file__).resolve().parent)] if d not in _sys.path]
import _boot  # noqa: F401,E402
from _contract import CONTRACT, UnreadableYaml, read_yaml_strict  # noqa: E402

sys.dont_write_bytecode = True

FORMAT = "test-coverage@1"
NOTES_FORMAT = "test-coverage-notes@1"
COVERAGE_REL = "docs/specs/test-coverage.md"
NOTES_REL = "docs/specs/test-coverage-notes.json"
GENERATOR = "mjrp-scripts/test_coverage.py"
KINDS = ("unit", "browser", "build", "boundary", "integration")
KIND_LABEL = {"unit": "Unidade", "browser": "Navegador", "build": "Build", "boundary": "Fronteira", "integration": "Integração"}
STAGES = ("push", "nightly")
NO_DESCRIPTION = "(sem descrição — títulos dos casos:"
TO_REVIEW = "(a rever: os casos mudaram desde a descrição)"
NO_FILE = "(sem arquivo no JUnit)"
TITLES_SHOWN = 3


class NotEvaluable(Exception):
    """The run cannot be measured (no block in the contract, no JUnit, unreadable XML): exit 2, never a file with guesses."""


# ---------------------------------------------------------------- the contract ---------------------------------------------------

def read_config(root):
    """The `test_coverage:` block of the project's contract, validated. Raises NotEvaluable."""
    path = Path(root) / CONTRACT
    if not path.is_file():
        raise NotEvaluable(f"não há {CONTRACT} em {root}")
    try:
        doc = read_yaml_strict(path.read_text(encoding="utf-8"))
    except UnreadableYaml as e:
        raise NotEvaluable(f"{CONTRACT} ilegível: {e}")
    cfg = (doc.get("mjrp_harness") or {}).get("test_coverage")
    if not isinstance(cfg, dict):
        raise NotEvaluable(f"o {CONTRACT} não declara `test_coverage:` (as rodadas, as regras de tipo e o orçamento) — "
                           "o bootstrap o propõe com a `mjrp-ensuring-quality` (`reference/suite-budget.md`)")
    runs = cfg.get("runs")
    if not isinstance(runs, dict) or not runs:
        raise NotEvaluable("`test_coverage.runs` vazio: declare ao menos uma rodada {command, stage}")
    for name, run in runs.items():
        if not isinstance(run, dict) or not str(run.get("command") or "").strip():
            raise NotEvaluable(f"a rodada `{name}` não tem `command`")
        if run.get("stage", "push") not in STAGES:
            raise NotEvaluable(f"a rodada `{name}` tem `stage: {run.get('stage')}` — use push ou nightly")
    kinds = cfg.get("kinds") or {}
    if not isinstance(kinds, dict) or any(k not in KINDS for k in kinds):
        raise NotEvaluable(f"`test_coverage.kinds` aceita só {', '.join(KINDS)}")
    globs = cfg.get("tests_glob")
    if isinstance(globs, str):
        globs = [globs]
    if not globs:
        raise NotEvaluable("`test_coverage.tests_glob` vazio: diga onde estão os arquivos de teste")
    return {"runs": runs, "kinds": {k: _as_list(v) for k, v in kinds.items()}, "tests_glob": list(globs),
            "category_depth": int(cfg.get("category_depth") or 0), "budget": cfg.get("budget") or {}}


def _as_list(v):
    return [v] if isinstance(v, str) else [str(x) for x in (v or [])]


# ---------------------------------------------------------------- reading the JUnit ----------------------------------------------

def glob_match(path, pattern):
    return fnmatch.fnmatchcase(path, pattern) or (pattern.startswith("**/") and fnmatch.fnmatchcase(path, pattern[3:]))


def _rel(root, raw):
    p = Path(raw)
    if p.is_absolute():
        try:
            return p.resolve().relative_to(Path(root).resolve()).as_posix()
        except ValueError:
            return p.as_posix()
    return p.as_posix()


def _file_from_classname(root, classname, cache):
    """pytest's default JUnit (xunit2) has no `file`: `tests.adapters.test_x.TestY` - the longest dotted prefix that is a file on disk."""
    if classname in cache:
        return cache[classname]
    parts, found = classname.split("."), None
    for n in range(len(parts), 0, -1):
        cand = "/".join(parts[:n]) + ".py"
        if (Path(root) / cand).is_file():
            found = cand
            break
    cache[classname] = found
    return found


def read_junit(root, xml_path, run_name):
    """The cases of one JUnit file: [{run, file, classname, name, time, status}], status in passed|failed|skipped. Raises NotEvaluable."""
    try:
        tree = ET.parse(xml_path)
    except (ET.ParseError, OSError) as e:
        raise NotEvaluable(f"o JUnit da rodada `{run_name}` não se lê ({e})")
    cases, cache = [], {}
    for tc in tree.getroot().iter("testcase"):
        classname, name = tc.get("classname") or "", tc.get("name") or ""
        raw_file = tc.get("file")
        file = _rel(root, raw_file) if raw_file else _file_from_classname(root, classname, cache)
        try:
            secs = float(tc.get("time") or 0)
        except ValueError:
            secs = 0.0
        tags = {child.tag for child in tc}
        status = "skipped" if "skipped" in tags else "failed" if tags & {"failure", "error"} else "passed"
        cases.append({"run": run_name, "file": file, "classname": classname, "name": name, "time": secs, "status": status})
    return cases


def kind_of(case, kinds):
    """The case's kind by the contract's rules, in the order written; no rule hits: unit. Per CASE, never per file."""
    ident = f"{case['classname']}::{case['name']}"
    for kind, patterns in kinds.items():
        for pat in patterns:
            if pat.startswith("name:"):
                if re.search(pat[5:], ident):
                    return kind
            elif case["file"] and glob_match(case["file"], pat):
                return kind
    return "unit"


def category_of(file, depth):
    if not file:
        return NO_FILE
    parent = Path(file).parent.as_posix()
    if parent in ("", "."):
        return "."
    parts = parent.split("/")
    return "/".join(parts[:depth]) if depth > 0 else parent


def cases_digest(cases):
    h = hashlib.sha256()
    for key in sorted(f"{c['file']}::{c['classname']}::{c['name']}" for c in cases):
        h.update(key.encode("utf-8") + b"\n")
    return "sha256:" + h.hexdigest()[:16]


def tests_digest(root, globs):
    """The digest of the test files the contract points to: their paths and contents. A test added, changed or removed moves it."""
    root = Path(root)
    files = set()
    for g in globs:
        files.update(p for p in root.glob(g) if p.is_file())
    h = hashlib.sha256()
    for p in sorted(files):
        h.update(p.relative_to(root).as_posix().encode("utf-8") + b"\0")
        h.update(hashlib.sha256(p.read_bytes()).digest())
    return "sha256:" + h.hexdigest()[:16], len(files)


# ---------------------------------------------------------------- the table ------------------------------------------------------

def read_notes(root):
    path = Path(root) / NOTES_REL
    if not path.is_file():
        return {}
    try:
        doc = json.loads(path.read_text(encoding="utf-8"))
    except json.JSONDecodeError as e:
        raise NotEvaluable(f"{NOTES_REL} ilegível: {e}")
    return doc.get("categories") or {}


def describe_cell(cat, cases, notes):
    note = notes.get(cat)
    if note and note.get("covers"):
        text = note["covers"].strip()
        return text if note.get("cases_digest") == cases_digest(cases) else f"{text} {TO_REVIEW}"
    titles = []
    for c in cases:
        t = c["name"].strip()
        if t and t not in titles:
            titles.append(t)
    shown = "; ".join(t[:60] for t in titles[:TITLES_SHOWN])
    more = f" (+{len(titles) - TITLES_SHOWN})" if len(titles) > TITLES_SHOWN else ""
    return f"{NO_DESCRIPTION} {shown}{more})"


def build_rows(cases, cfg, notes):
    """One row per category, from the cases that ran (a skipped case counts neither kind nor time)."""
    by_cat = {}
    for c in cases:
        by_cat.setdefault(category_of(c["file"], cfg["category_depth"]), []).append(c)
    rows = []
    for cat in sorted(by_cat):
        allc = by_cat[cat]
        ran = [c for c in allc if c["status"] != "skipped"]
        counts = {k: 0 for k in KINDS}
        for c in ran:
            counts[kind_of(c, cfg["kinds"])] += 1
        rows.append({"category": cat, "covers": describe_cell(cat, allc, notes), "kinds": counts, "cases": len(ran),
                     "files": len({c["file"] for c in allc if c["file"]}), "seconds": round(sum(c["time"] for c in ran), 2),
                     "digest": cases_digest(allc)})
    return rows


def _cell(text):
    return str(text).replace("|", "\\|").replace("\n", " ")


def _mins(s):
    return f"{s / 60:.2f}"


def render(project, cfg, runs, rows, digest, now, commit):
    push = round(sum(r["wall"] for r in runs if r["stage"] == "push"), 2)
    nightly = round(sum(r["wall"] for r in runs if r["stage"] == "nightly"), 2)
    total = {k: sum(r["kinds"][k] for r in rows) for k in KINDS}
    cases = sum(r["cases"] for r in rows)
    fm = ["---", f"format: {FORMAT}", f"generated_by: {GENERATOR}", f"project: {project}", f'generated_at: "{now}"',
          f'commit: "{commit}"', f'tests_digest: "{digest}"', f"cases: {cases}",
          f"failures: {sum(r['failed'] for r in runs)}", f"push_seconds: {push}", f"nightly_seconds: {nightly}"]
    fm += [f"kind_{k}: {total[k]}" for k in KINDS] + ["---", ""]
    out = fm + [f"# Cobertura de testes — {project}", "",
                f"> Gerado por `python3 {GENERATOR} run .` de uma rodada medida em {now} (commit {commit or 'sem git'}). Não edite à mão: "
                "cada número vem do JUnit da rodada. «O que cobre» vem de `" + NOTES_REL + "`, escrita lendo os testes "
                f"(`{GENERATOR} describe`); sem ela, a célula mostra os títulos dos casos e diz que a descrição falta. "
                "O tempo de uma categoria é a soma dos tempos dos casos dela; o da rodada, o tempo de parede.", "",
                "## Rodadas", "", "| Rodada | Etapa | Casos | Falhas | Pulados | Tempo (s) | Tempo (min) |", "|---|---|---:|---:|---:|---:|---:|"]
    for r in runs:
        out.append(f"| {_cell(r['name'])} | {r['stage']} | {r['cases']} | {r['failed']} | {r['skipped']} | {r['wall']:.2f} | {_mins(r['wall'])} |")
    head = " | ".join(KIND_LABEL[k] for k in KINDS)
    out += ["", "## Por categoria", "", f"| Categoria | O que cobre | {head} | Casos | Arquivos | Tempo (s) | Tempo (min) |",
            "|---|---|" + "---:|" * (len(KINDS) + 4)]
    for r in rows:
        ks = " | ".join(str(r["kinds"][k]) for k in KINDS)
        out.append(f"| {_cell(r['category'])} | {_cell(r['covers'])} | {ks} | {r['cases']} | {r['files']} | {r['seconds']:.2f} | {_mins(r['seconds'])} |")
    secs = round(sum(r["seconds"] for r in rows), 2)
    out.append(f"| **Total** |  | {' | '.join(str(total[k]) for k in KINDS)} | {cases} | {sum(r['files'] for r in rows)} | {secs:.2f} | {_mins(secs)} |")
    budget = cfg.get("budget") or {}
    out += ["", "## Orçamento", ""]
    if budget.get("push_seconds") is not None:
        out.append(f"- Push: {push:.2f} s medidos de {budget['push_seconds']} s ({budget.get('status', 'sem status')}).")
    else:
        out.append("- Push: o contrato não declara `budget.push_seconds`.")
    for k, cap in (budget.get("max_share") or {}).items():
        share = total.get(k, 0) / cases if cases else 0
        out.append(f"- {KIND_LABEL.get(k, k)}: {share:.1%} dos casos (teto {float(cap):.0%}).")
    nightly_runs = [r["name"] for r in runs if r["stage"] == "nightly"]
    out.append(f"- À noite: {', '.join(nightly_runs) if nightly_runs else 'nada'}.")
    out += ["", "## Impressões digitais", "", "A impressão digital dos casos de cada categoria: `describe` a grava junto da descrição, "
            "e a descrição volta a «a rever» quando os casos mudam.", "", "| Categoria | Casos (digest) |", "|---|---|"]
    out += [f"| {_cell(r['category'])} | {r['digest']} |" for r in rows]
    return "\n".join(out) + "\n"


# ---------------------------------------------------------------- reading the file back (the judge and the sync) -----------------

def parse_coverage(text):
    """(frontmatter dict, runs rows, category rows, {category: cases digest}) of a coverage file; the Total row is left out."""
    fm, body = {}, text
    if text.startswith("---\n"):
        end = text.find("\n---", 4)
        if end > 0:
            for line in text[4:end].splitlines():
                if ":" in line:
                    k, v = line.split(":", 1)
                    fm[k.strip()] = v.strip().strip('"')
            body = text[end + 4:]
    tables, current, name = {}, None, None
    for line in body.splitlines():
        if line.startswith("## "):
            name, current = line[3:].strip(), None
            continue
        if line.startswith("|") and name:
            cells = [c.strip().replace("\\|", "|") for c in re.split(r"(?<!\\)\|", line.strip().strip("|"))]
            if current is None:
                current = tables.setdefault(name, {"head": cells, "rows": []})
            elif not all(re.fullmatch(r":?-+:?", c) for c in cells if c):
                current["rows"].append(dict(zip(current["head"], cells)))
    runs = (tables.get("Rodadas") or {}).get("rows", [])
    cats = [r for r in (tables.get("Por categoria") or {}).get("rows", []) if r.get("Categoria") != "**Total**"]
    digests = {r.get("Categoria"): r.get("Casos (digest)") for r in (tables.get("Impressões digitais") or {}).get("rows", [])}
    return fm, runs, cats, digests


# ---------------------------------------------------------------- commands -------------------------------------------------------

def _commit(root):
    try:
        p = subprocess.run(["git", "-C", str(root), "rev-parse", "--short", "HEAD"], capture_output=True, text=True, timeout=10)
        return p.stdout.strip() if p.returncode == 0 else ""
    except (OSError, subprocess.TimeoutExpired):
        return ""


def _now():
    try:
        from zoneinfo import ZoneInfo
        return datetime.now(ZoneInfo("America/Sao_Paulo")).strftime("%Y-%m-%d %H:%M")
    except Exception:                               # no tz database: the local clock, which on the MJRP's Mac is Brasília
        return datetime.now().strftime("%Y-%m-%d %H:%M")


def summarize_run(name, stage, cases, wall):
    return {"name": name, "stage": stage, "wall": round(wall, 2), "cases": sum(c["status"] != "skipped" for c in cases),
            "failed": sum(c["status"] == "failed" for c in cases), "skipped": sum(c["status"] == "skipped" for c in cases)}


def write_file(root, cfg, measured, now=None, commit=None):
    """measured: [(run name, cases, wall seconds)]. Writes the coverage file; returns (path, runs summary)."""
    root = Path(root)
    runs, all_cases = [], []
    for name, cases, wall in measured:
        runs.append(summarize_run(name, cfg["runs"].get(name, {}).get("stage", "push"), cases, wall))
        all_cases += cases
    rows = build_rows(all_cases, cfg, read_notes(root))
    digest, _ = tests_digest(root, cfg["tests_glob"])
    text = render(root.name, cfg, runs, rows, digest, now or _now(), _commit(root) if commit is None else commit)
    path = root / COVERAGE_REL
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(".md.tmp")
    tmp.write_text(text, encoding="utf-8")
    tmp.replace(path)
    return path, runs


def cmd_run(root):
    cfg = read_config(root)
    tmpdir = Path(tempfile.mkdtemp(prefix="test-coverage-"))
    try:
        measured = []
        for name, run in cfg["runs"].items():
            if "{junit}" not in run["command"]:
                raise NotEvaluable(f"o comando da rodada `{name}` não tem `{{junit}}`: sem o JUnit não há o que medir")
            xml = tmpdir / f"{re.sub(r'[^A-Za-z0-9_.-]', '_', name)}.xml"
            cmd = run["command"].replace("{junit}", str(xml))
            print(f"test_coverage: rodando `{name}` ({run.get('stage', 'push')}): {cmd}", flush=True)
            start = time.monotonic()
            try:
                p = subprocess.run(cmd, shell=True, cwd=str(root), capture_output=True, text=True,
                                   timeout=int(run.get("timeout_s") or 3600))
            except subprocess.TimeoutExpired:
                raise NotEvaluable(f"a rodada `{name}` passou de {run.get('timeout_s') or 3600} s")
            wall = time.monotonic() - start
            if not xml.is_file():
                tail = "\n".join((p.stdout + p.stderr).strip().splitlines()[-5:])
                raise NotEvaluable(f"a rodada `{name}` saiu {p.returncode} sem escrever o JUnit:\n{tail}")
            measured.append((name, read_junit(root, xml, name), wall))
        path, runs = write_file(root, cfg, measured)
    finally:
        shutil.rmtree(tmpdir, ignore_errors=True)      # created here, removed here (ADR-0023: whoever creates, deletes)
    return path, runs


def cmd_build(root, junits, seconds):
    cfg = read_config(root)
    measured = []
    for name, xml in junits.items():
        if name not in cfg["runs"]:
            raise NotEvaluable(f"a rodada `{name}` não está em `test_coverage.runs` do contrato")
        cases = read_junit(root, xml, name)
        wall = seconds.get(name)
        if wall is None:                                   # no wall clock given: the suite's own total, from the XML root
            wall = _junit_total(xml, cases)
        measured.append((name, cases, float(wall)))
    return write_file(root, cfg, measured)


def _junit_total(xml, cases):
    root = ET.parse(xml).getroot()
    if root.get("time"):
        return float(root.get("time"))
    for c in root.iter():
        if c.tag == "testsuite" and c.get("time"):
            return float(c.get("time"))
    return sum(c["time"] for c in cases)


def cmd_describe(root, category, text):
    """Records what a category's tests assert, written after reading them, stamped with the digest of its CURRENT cases."""
    path = Path(root) / COVERAGE_REL
    if not path.is_file():
        raise NotEvaluable(f"não há {COVERAGE_REL}: rode `{GENERATOR} run .` antes de descrever")
    _, _, cats, digests = parse_coverage(path.read_text(encoding="utf-8"))
    if category not in {r.get("Categoria") for r in cats} or not digests.get(category):
        raise NotEvaluable(f"a categoria `{category}` não está em {COVERAGE_REL} (ou não tem a impressão digital dos casos)")
    digest = digests[category]
    notes_path = Path(root) / NOTES_REL
    doc = json.loads(notes_path.read_text(encoding="utf-8")) if notes_path.is_file() else {"format": NOTES_FORMAT, "categories": {}}
    doc.setdefault("categories", {})[category] = {"covers": text.strip(), "cases_digest": digest, "at": _now()}
    notes_path.write_text(json.dumps(doc, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return notes_path


def find_projects(parent):
    """The projects under `parent` (and their nested apps/*) that have a coverage file: the daily sync's list."""
    parent, out = Path(parent), []
    candidates = []
    for d in sorted(p for p in parent.iterdir() if p.is_dir() and not p.name.startswith(".")):
        candidates.append(d)
        candidates += sorted(a for a in (d / "apps").glob("*") if a.is_dir())
    for d in candidates:
        f = d / COVERAGE_REL
        if f.is_file():
            fm, runs, cats, _ = parse_coverage(f.read_text(encoding="utf-8"))
            out.append({"project": d.name, "path": str(d), "file": str(f), "generated_at": fm.get("generated_at"),
                        "commit": fm.get("commit"), "cases": fm.get("cases"), "push_seconds": fm.get("push_seconds"),
                        "runs": runs, "rows": cats})
    return out


def _pairs(argv, flag):
    out = {}
    for i, a in enumerate(argv):
        if a == flag and i + 1 < len(argv) and "=" in argv[i + 1]:
            k, v = argv[i + 1].split("=", 1)
            out[k] = v
    return out


def main(argv):
    if not argv or argv[0] not in ("run", "build", "describe", "projects"):
        print(__doc__.split("Usage:")[1].split("Exit:")[0].rstrip())
        return 2
    cmd = argv[0]
    try:
        if cmd == "projects":
            rest = [a for a in argv[1:] if not a.startswith("--")]
            parent = Path(rest[0]) if rest else Path(__file__).resolve().parents[2]
            found = find_projects(parent)
            if "--json" in argv:
                print(json.dumps(found, ensure_ascii=False, indent=2))
            else:
                for p in found:
                    print(f"{p['project']}: {p['cases']} casos, push {p['push_seconds']} s, gerado {p['generated_at']} — {p['file']}")
            return 0
        if len(argv) < 2 or not Path(argv[1]).is_dir():
            raise NotEvaluable("diga a pasta do projeto")
        root = Path(argv[1]).resolve()
        if cmd == "describe":
            if len(argv) < 4:
                raise NotEvaluable('uso: describe <projeto> <categoria> "<o que os testes afirmam>"')
            print(f"test_coverage: descrição gravada em {cmd_describe(root, argv[2], argv[3])}")
            return 0
        if cmd == "run":
            path, runs = cmd_run(root)
        else:
            junits = _pairs(argv, "--junit")
            if not junits:
                raise NotEvaluable("build pede ao menos um --junit <rodada>=<arquivo.xml>")
            path, runs = cmd_build(root, junits, {k: float(v) for k, v in _pairs(argv, "--seconds").items()})
    except NotEvaluable as e:
        print(f"test_coverage: não avaliável — {e}")
        return 2
    failed = sum(r["failed"] for r in runs)
    print(f"test_coverage: {path} escrito — " + "; ".join(f"{r['name']}: {r['cases']} casos em {r['wall']:.1f} s" for r in runs)
          + (f"; {failed} caso(s) falharam" if failed else ""))
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
