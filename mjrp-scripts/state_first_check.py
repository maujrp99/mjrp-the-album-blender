#!/usr/bin/env python3
# cópia carimbada do MJRP Harness · versão 2026-11-30 · fonte 49ee0ed03 · não edite aqui — edite no harness e rode `new_project.py --refresh-kernel`
"""state_first_check.py - «o estado primeiro» (F295, S-245, orchestrator rule 39): no write in a feature's worktree while its card is not «Em andamento».

Born from an incident (ADR-0002 asks for one): the orchestrator delegated sessions without telling them to mark the state, and the board kept
saying «Priorizada» for work that was running (2026-11-17/18). The state changes by a move on the board (`board_move.py`), and the first step of
whoever starts is that move; this is the judge that makes it a fact, not a hope.

  python3 mjrp-scripts/state_first_check.py check [<worktree>]     the net of the pre-commit (an agent with no hooks): exit 0 ok | 1 refused | 2 not evaluable
  (library) judge(path)                                      the refusal line for a write at `path`, or None - the PreToolUse hook's judge

It applies only in a LINKED worktree whose branch carries the feature (`branch-convention@2`, the same names the board reads); the main checkout,
a conversation, a reading and any file outside a worktree of a feature pass. A project with no board record at all passes too (no board, nothing to
tell). The card must be «Em andamento» or one of the «Esperando…» the owner chose; a card the delivery already left for the judge, the merge or the
OK is later in the line, not a start, so it passes (a fix after the judge must not be refused). The refusal gives the command that moves the card.
Exit codes are the sensors' (0 ok, 1 refused, 2 not evaluable). Stdlib only; comments in English, what the MJRP reads in Portuguese.
"""
import re
import subprocess
import sys
from pathlib import Path

import pathlib as _pl, sys as _sys  # noqa: E401  (this script's folder on sys.path even when it is loaded by path)
_sys.path[:0] = [d for d in [str(_pl.Path(__file__).resolve().parent)] if d not in _sys.path]
import _boot  # noqa: F401, E402

sys.dont_write_bytecode = True

NOT_STARTED = (None, "prep", "queued", "reopened")   # the card never started, or came back: the work has not been marked as running


def _git(path, *args):
    got = subprocess.run(["git", "-C", str(path), *args], capture_output=True, text=True, timeout=10)
    return got.stdout.strip() if got.returncode == 0 else None


def feature_worktree(path):
    """(top, branch) of the linked worktree that holds `path`, or None: the main checkout and anything outside a repository pass."""
    start = Path(path)
    while not start.is_dir() and start != start.parent:      # the file about to be created: its nearest existing folder
        start = start.parent
    top = _git(start, "rev-parse", "--show-toplevel")
    git_dir = _git(start, "rev-parse", "--path-format=absolute", "--git-dir")
    common = _git(start, "rev-parse", "--path-format=absolute", "--git-common-dir")
    if not top or not git_dir or not common or git_dir == common:
        return None
    return Path(top), _git(top, "symbolic-ref", "--short", "-q", "HEAD") or ""


SKETCH_FILE = re.compile(r"^(?:apps/[^/]+/)?docs/specs/features/(F\d+)-[^/]+/[^/]+\.md$", re.I)   # a markdown file directly in a feature's folder of the project (not any depth)
STATUS_LINE = re.compile(r"^[ \t]*status[ \t]*:[ \t]*(\S.*?)[ \t]*$", re.M | re.I)
CLOSED_TASK = re.compile(r"^[ \t]*(?:(?:[-*+]|\d+[.)])[ \t]*)?\[[xX]\]", re.M)


def result_text(tool, ti, current):
    """The WHOLE file as the write would leave it (UAT-653 recheck): Write brings it; Edit and MultiEdit are applied to the current text. None when it cannot be
    known (an old_string that is not found, or found twice with no replace_all, a tool that is not a plain text write): not conferred is never approval."""
    if tool == "Write":
        return ti.get("content") if isinstance(ti.get("content"), str) else None
    if tool not in ("Edit", "MultiEdit") or current is None:
        return None
    edits = [ti] if tool == "Edit" else ti.get("edits")
    if not isinstance(edits, list) or not edits:
        return None
    text = current
    for e in edits:
        old, new = (e or {}).get("old_string"), (e or {}).get("new_string")
        if not isinstance(old, str) or not isinstance(new, str) or not old or old not in text:
            return None
        if text.count(old) > 1 and not e.get("replace_all"):
            return None
        text = text.replace(old, new) if e.get("replace_all") else text.replace(old, new, 1)
    return text


def is_sketch_write(top, path, tool, ti):
    """UAT-653: «feature nova nasce na main»: the SKETCH of a feature (the spec, plan and tasks `new_feature.py` writes, still `status: Draft`) is written
    before the card is «Em andamento» and before the «Priorizada». The judge reads the file AS IT WOULD BE LEFT (the edit applied to the current text), and it
    is a sketch only when ALL hold: the file is a markdown file in the feature's own folder of the project; the spec on disk is `status: Draft` (or does not
    exist yet); the resulting text has no status other than Draft and no closed task (`[x]`) beyond the ones the file already had; and the resulting text is
    known. Code, a closed task and the move to `In progress` stay refused."""
    try:
        rel = Path(path).resolve().relative_to(Path(top).resolve()).as_posix()
    except ValueError:
        return None
    hit = SKETCH_FILE.search(rel)
    if not hit:
        return None
    target = Path(top) / rel
    try:
        current = target.read_text(encoding="utf-8") if target.is_file() else ""
        spec = target.parent / "spec.md"
        spec_text = spec.read_text(encoding="utf-8") if spec.is_file() else None
    except (OSError, UnicodeDecodeError):
        return None
    text = result_text(tool, ti, current)
    if text is None:
        return None
    if spec_text is not None:
        on_disk = STATUS_LINE.search(spec_text)
        if not (on_disk and on_disk.group(1).strip("\"' ").lower() == "draft"):
            return None
    if len(CLOSED_TASK.findall(text)) > len(CLOSED_TASK.findall(current)):
        return None
    if any(st.strip("\"' ").lower() != "draft" for st in STATUS_LINE.findall(text)):
        return None
    return hit.group(1).upper()


def refusal(top, branch, path=None, tool=None, ti=None):
    """The refusal line for the worktree `top` on `branch`, or None. Raises board_move.NotEvaluable when the board cannot be read."""
    import board_move as bm
    features = bm.branch_features(branch)
    sketch = is_sketch_write(top, path, tool, ti) if path is not None else None
    for item in features:
        board = bm.Board(top, item=item)
        if not board.path.is_file():
            continue                                     # this project keeps no board record: nothing to tell
        state = board.state(item)
        if state not in NOT_STARTED:
            continue
        if sketch == item.upper():
            continue                                     # UAT-653: the sketch of the feature is written before it starts
        step = (f"python3 mjrp-scripts/board_move.py move {item} in_progress --why \"<o que esta sessão vai fazer>\""
                if bm.edge(board.graph, state or board.graph.get("initial"), "in_progress")
                else f"python3 mjrp-scripts/board_move.py next {item}")
        where = f"«{bm.label(board.graph, state)}»" if state else "sem registro no board"
        return (f"state-first: a {item} está {where}, e a regra 39 pede o card em «Em andamento» antes da primeira escrita. "
                f"Mova o card: {step} (ou `python3 mjrp-scripts/session_lease.py claim --feature {item}`).")
    return None


def judge(path, tool=None, ti=None):
    """The refusal line for the write `tool` with input `ti` at `path` (no tool: no sketch exemption), or None (also when it cannot judge: the hook says so and passes)."""
    found = feature_worktree(path)
    if not found:
        return None
    return refusal(*found, path=path, tool=tool, ti=ti)


def main(argv):
    if len(argv) < 2 or argv[1] != "check":
        print(__doc__.split("\n\n")[0], file=sys.stderr)
        return 2
    wt = Path(argv[2]) if len(argv) > 2 else Path(".")
    found = feature_worktree(wt)
    if not found:
        return 0
    try:
        line = refusal(*found)
    except Exception as exc:  # noqa: BLE001  (a board that cannot be read is not a verdict)
        if type(exc).__name__ == "NotEvaluable":
            return 0
        print(f"state-first: não avaliou ({exc})", file=sys.stderr)
        return 2
    if line:
        print(line, file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
