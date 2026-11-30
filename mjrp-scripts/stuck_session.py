#!/usr/bin/env python3
# cópia carimbada do MJRP Harness · versão 2026-11-30 · fonte 31b2c139a · não edite aqui — edite no harness e rode `new_project.py --refresh-kernel`
"""
stuck_session.py - a page session stopped on a request only its own window shows (F351, UAT-587, orchestrator rule 31).

    python3 mjrp-scripts/stuck_session.py [--root .]      exit 0 nothing, 1 sessions stopped, 2 not evaluable

Incident: on 2026-11-16 and 17 the page sessions of F267 and F264 asked the app for a preview permission in a window the MJRP does not watch;
they stayed stopped for hours, the orchestrator's messages queued behind the request and the board showed them with nobody.

Read from outside, with no hook of the stopped session: for each session lease not released in a LINKED worktree (the main checkout is the
orchestrator, which he watches), the tail of its transcript is read for a tool call with no result. It is «stopped» when that call has waited
ASK_AFTER (a tool that asks the human) or OTHER_AFTER (any other tool: the app may be asking permission; longer than a Bash command may run).
Subagent tools are left out: they are silent for long while working. A call older than MAX_AGE is history. It only READS; it is imported by
`orchestrator_wait.py`, which wakes the orchestrator. Stdlib only (vendored with the kernel). Prose in Portuguese.
"""
import argparse
import json
import os
import re
import sys
import time
from datetime import datetime
from pathlib import Path

import pathlib as _pl, sys as _sys  # noqa: E401  (this script's folder on sys.path even when it is loaded by path)
_sys.path[:0] = [d for d in [str(_pl.Path(__file__).resolve().parent)] if d not in _sys.path]
import _boot  # noqa: F401, E402

import session_lease  # noqa: E402

ASK_TOOLS = ("preview_start", "request_access", "request_directory", "request_full_control", "AskUserQuestion", "ExitPlanMode")
SUBAGENT_TOOLS = ("Agent", "Task", "Workflow", "Skill")   # a skill may run in a subagent: silent while it works
ASK_AFTER = 3 * 60
OTHER_AFTER = 15 * 60
MAX_AGE = 48 * 3600
TAIL_BYTES = 4 * 1024 * 1024   # a single transcript line reaches hundreds of KB: a short tail hides the pending call


class Unevaluable(Exception):
    """The worktrees could not be listed, or a transcript not read: never «nobody is stopped»."""


def transcript_of(folder, session, claude_home=None):
    """The transcript of `session` started in `folder`, or None (the platform names the folder after the cwd, non-alphanumerics as dashes)."""
    base = Path(claude_home or os.environ.get("MJRP_CLAUDE_HOME") or Path.home() / ".claude") / "projects"
    guess = base / re.sub(r"[^A-Za-z0-9]", "-", str(folder)) / f"{session}.jsonl"
    if guess.is_file():
        return guess
    found = sorted(base.glob(f"*/{session}.jsonl")) if base.is_dir() and re.fullmatch(r"[\w\-]+", session or "") else []
    return found[0] if found else None


def pending_calls(path):
    """[(tool name, epoch)] of the tool calls of the open turn that have no result, from the tail of a transcript."""
    try:
        with open(path, "rb") as f:
            f.seek(0, os.SEEK_END)
            f.seek(max(0, f.tell() - TAIL_BYTES))
            tail = f.read().decode("utf-8", errors="replace")
    except OSError as exc:
        raise Unevaluable(f"não li o transcript {path}: {exc}") from exc
    pending = {}
    for line in tail.splitlines():
        try:
            rec = json.loads(line)
        except ValueError:
            continue
        if not isinstance(rec, dict) or rec.get("isSidechain") or rec.get("isMeta"):
            continue
        kind = rec.get("type")
        if kind == "system" and rec.get("subtype") == "stop_hook_summary":
            pending.clear()
            continue
        if kind not in ("assistant", "user"):
            continue                                    # a queued message or a title does not answer the request
        msg = rec.get("message") if isinstance(rec.get("message"), dict) else {}
        content = msg.get("content")
        blocks = [b for b in content if isinstance(b, dict)] if isinstance(content, list) else []
        if kind == "assistant":
            for b in blocks:
                if b.get("type") == "tool_use":
                    try:
                        at = datetime.fromisoformat(str(rec.get("timestamp")).replace("Z", "+00:00")).timestamp()
                    except ValueError:
                        continue
                    pending[b.get("id")] = (str(b.get("name") or "?"), at)
        elif any(b.get("type") == "tool_result" for b in blocks):
            for b in blocks:
                pending.pop(b.get("tool_use_id"), None)
        else:
            pending.clear()                             # a new prompt or an interruption: the old turn is over
    return list(pending.values())


def _limit(tool):
    short = tool.rsplit("__", 1)[-1]
    if short in SUBAGENT_TOOLS:
        return None
    return ASK_AFTER if short in ASK_TOOLS else OTHER_AFTER


def stuck(root, now=None, claude_home=None):
    """[dict(session, branch, worktree, tool, since)] of the page sessions of the repository of `root` stopped on a request."""
    now = time.time() if now is None else now
    trees = session_lease.worktrees(root)
    if trees is None:
        raise Unevaluable("o git não listou os worktrees")
    out = []
    for path, branch in trees[1:]:
        held = session_lease.leases(path)
        alive = any(state == "active" for _, state in held)
        for lease, state in held:
            if state == "released" or (state == "stale" and alive):     # a session that died beside a newer one is history
                continue
            session = str(lease.get("session") or "")
            transcript = transcript_of(path, session, claude_home)
            if transcript is None:
                continue                                # a lease made by hand (`claim`) has no transcript
            try:
                calls = pending_calls(transcript)
            except Unevaluable:                         # one unreadable transcript is named; the others are still judged
                out.append({"session": session, "branch": branch or Path(path).name, "worktree": str(path), "tool": None, "since": None})
                continue
            waiting = sorted((at, tool) for tool, at in calls
                             if _limit(tool) is not None and _limit(tool) <= now - at <= MAX_AGE)
            if waiting:
                at, tool = waiting[0]
                out.append({"session": session, "branch": branch or Path(path).name, "worktree": str(path), "tool": tool, "since": at})
    return out


def describe(item):
    """One stable line (no age: the same stop is the same news)."""
    if item["tool"] is None:
        return f"{item['branch']}: não avaliável, o transcript não se lê (sessão {item['session'][:8]})"
    since = time.strftime("%d/%m %H:%M", time.localtime(item["since"]))
    return f"{item['branch']}: {item['tool']} sem resposta desde {since} (sessão {item['session'][:8]})"


def main(argv=None):
    ap = argparse.ArgumentParser(description="sessões de página paradas num pedido")
    ap.add_argument("--root", default=".")
    args = ap.parse_args(argv)
    try:
        found = stuck(Path(args.root).resolve())
    except Unevaluable as exc:
        print(f"stuck_session: não avaliável — {exc}")
        return 2
    for item in found:
        print(describe(item))
    if not found:
        print("stuck_session: nenhuma sessão de página parada num pedido")
    return 1 if found else 0


if __name__ == "__main__":
    sys.exit(main())
