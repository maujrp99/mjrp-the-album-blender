#!/usr/bin/env python3
# cópia carimbada do MJRP Harness · versão 2026-11-30 · fonte 9f6c47b0d · não edite aqui — edite no harness e rode `new_project.py --refresh-kernel`
"""stuck_session_selftest.py - proves F351 (UAT-587) on throwaway repositories: the REAL preview guard refuses a page session's preview and lets the
orchestrator and a session with no feature pass; the detector reports a page session stopped on a request, not one answered, busy for a short
while, running a subagent or released; and the orchestrator's wait wakes on it. Without the fix every refusal and report case fails. Exit 0 / 1."""
import json
import os
import subprocess
import sys
import tempfile
import time
from datetime import datetime, timezone
from pathlib import Path

sys.dont_write_bytecode = True
HERE = Path(__file__).resolve().parent
import pathlib as _pl, sys as _sys  # noqa: E401,E402  (this script's folder on sys.path even when it is loaded by path)
_sys.path[:0] = [d for d in [str(_pl.Path(__file__).resolve().parent)] if d not in _sys.path]
import _boot  # noqa: F401, E402

import _passkey  # noqa: E402
import orchestrator_wait as ow  # noqa: E402
import session_lease  # noqa: E402
import stuck_session as ss  # noqa: E402

ENV = {**os.environ, "GIT_AUTHOR_NAME": "t", "GIT_AUTHOR_EMAIL": "t@t", "GIT_COMMITTER_NAME": "t", "GIT_COMMITTER_EMAIL": "t@t",
       "GIT_CONFIG_GLOBAL": os.devnull}
NOW = time.time()
failures = []


def case(name, ok, detail=""):
    print(("  ok   " if ok else "  FAIL ") + name + ("" if ok else f"  -> {str(detail)[:300]}"))
    if not ok:
        failures.append(name)


def git(root, *a):
    return subprocess.run(["git", "-C", str(root), *a], capture_output=True, text=True, env=ENV, check=True)


def guard(cwd, tool="mcp__Claude_Browser__preview_start"):
    return subprocess.run([sys.executable, str(HERE / "hooks" / "preview_guard.py")], capture_output=True, text=True, env=ENV,
                          input=json.dumps({"tool_name": tool, "tool_input": {"name": "proto"}, "cwd": str(cwd)}))


def rec(kind, blocks, ago, **extra):
    at = datetime.fromtimestamp(NOW - ago, timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.000Z")
    return {"type": kind, "timestamp": at, "message": {"content": blocks}, **extra}


def use(tool, ago, ident="t1"):
    return rec("assistant", [{"type": "tool_use", "id": ident, "name": tool}], ago)


def main():
    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp).resolve()
        main_co, page, design = tmp / "repo", tmp / "page", tmp / "design"
        main_co.mkdir()
        git(main_co, "init", "-q", "-b", "main")
        (main_co / ".gitignore").write_text(".mjrp/\n")
        git(main_co, "add", "-A")
        git(main_co, "commit", "-q", "-m", "base")
        git(main_co, "worktree", "add", "-q", "-b", "claude/f77-demo", str(page))
        git(main_co, "worktree", "add", "-q", "-b", "claude/nostalgic-name", str(design))

        r = guard(page)
        case("a sessão de página não abre prévia, e a recusa diz a saída", r.returncode == 2 and "orquestrador" in r.stderr, r)
        case("o orquestrador abre prévia", guard(main_co).returncode == 0)
        case("a sessão sem feature (o Designer) abre prévia", guard(design).returncode == 0)
        case("outra ferramenta passa", guard(page, "mcp__Claude_Browser__get_page_text").returncode == 0)
        session_lease.claim(design, "F78", session="d1")
        case("a reserva também faz a sessão de página", guard(design).returncode == 2)
        session_lease.release(design, "d1")

        home = tmp / "claude"
        os.environ["MJRP_CLAUDE_HOME"] = str(home)
        os.environ["MJRP_SUPERVISOR_HOME"] = str(tmp / "supervisor")     # never the real account: approvals and supervisor are throwaway
        _passkey.approvals_dir = lambda: tmp / "approvals"
        session_lease.acquire(page, "sess-page", "x")
        log = home / "projects" / "any" / "sess-page.jsonl"
        log.parent.mkdir(parents=True)

        def with_log(*records):
            log.write_text("".join(json.dumps(x) + "\n" for x in records), encoding="utf-8")
            return ss.stuck(main_co, NOW)

        found = with_log(use("mcp__Claude_Browser__preview_start", 600), {"type": "queue-operation", "timestamp": "x"})
        case("pedido de prévia sem resposta há 10 min é visto", [f["tool"] for f in found] == ["mcp__Claude_Browser__preview_start"]
             and found[0]["branch"] == "claude/f77-demo", found)
        big = rec("assistant", [{"type": "tool_use", "id": "t1", "name": "AskUserQuestion", "input": {"x": "a" * 600_000}}], 600)
        case("uma linha de 600 mil caracteres não esconde o pedido", len(with_log(big)) == 1)
        case("há 1 min ainda não", with_log(use("mcp__Claude_Browser__preview_start", 60)) == [])
        case("respondido não é parado", with_log(use("AskUserQuestion", 600),
             rec("user", [{"type": "tool_result", "tool_use_id": "t1"}], 500)) == [])
        case("turno interrompido não é parado", with_log(use("AskUserQuestion", 600), rec("user", [{"type": "text", "text": "x"}], 500)) == [])
        case("outra ferramenta espera 15 min", with_log(use("Bash", 600)) == [] and len(with_log(use("Bash", 1000))) == 1)
        case("subagente calado não é parado", with_log(use("Agent", 5000)) == [] and with_log(use("Skill", 5000)) == [])
        case("pedido de dias atrás é história", with_log(use("AskUserQuestion", 3 * 86400)) == [])

        with_log(use("mcp__Claude_Browser__preview_start", 600))
        snap = ow.snapshot(main_co)
        events = ow.news(dict(snap, stuck=[]), snap)
        case("a espera do orquestrador acorda com a sessão parada", any(k == "stuck" and "claude/f77-demo" in t for k, t in events), (snap, events))
        case("a mesma parada não acorda de novo", not any(k == "stuck" for k, _ in ow.news(snap, ow.snapshot(main_co))))
        out = []
        code = ow.run(main_co, 1, interval=0.2, out=out.append)
        case("a primeira espera já acorda com quem está parado", code == ow.EXIT_HAPPENED and "claude/f77-demo" in "\n".join(out), out)
        session_lease.release(page, "sess-page")
        case("sessão liberada não é parada", ss.stuck(main_co, NOW) == [])
    if failures:
        print("stuck_session_selftest: FALHOU — " + "; ".join(failures))
        return 1
    print("stuck_session_selftest: todos os casos passaram")
    return 0


if __name__ == "__main__":
    sys.exit(main())
