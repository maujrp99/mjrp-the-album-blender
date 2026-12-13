#!/usr/bin/env python3
# cópia carimbada do MJRP Harness · versão 2026-12-13 · fonte 37ba7f7eb · não edite aqui — edite no harness e rode `new_project.py --refresh-kernel`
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
HTML_COMMENT = re.compile(r"<!--.*?-->", re.S)


def _statuses(text):
    """Every `status:` value of the text, ignoring HTML comments (UAT-662: the spec template explains the status in a comment)."""
    return STATUS_LINE.findall(HTML_COMMENT.sub("", text))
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


PROJECT_DOC = re.compile(r"^(?:apps/[^/]+/)?docs/(?:specs/prd|log)\.md$")                        # UAT-655: the PRD and the project's log, anchored
REQ_NODE = re.compile(r"^(?:apps/[^/]+/)?docs/specs/requirements/[^/]+/(S-\d+)-[^/]+\.md$", re.I)  # a requirement node, one folder under requirements/
UNDELIVERED = {"backlog", "draft", "prioritized"}                                                # a node still not delivered: the sketch may write it


def _clean_front(text):
    """The front matter dict read by the graph's own reader (`_fm`), or None when the guard cannot trust it (UAT-655 recheck 2: two parsers): no block the graph takes, a
    line of dashes other than a plain `---` inside it, or any key (quoted or not, any case, any spacing, any indent) more than once."""
    import _fm
    raw, _body = _fm.split(text)
    if raw is None or any(re.match(r"^\s*-{3,}\s*$", ln) for ln in raw.splitlines()):
        return None
    keys = [k.lower() for k in re.findall(r"^[ \t]*[\"']?([A-Za-z][\w-]*)[\"']?[ \t]*:", raw, re.M)]
    if len(keys) != len(set(keys)):
        return None
    data, _ = _fm.parse_with_body(text)
    return data if isinstance(data, dict) else None


def _fm_status(body):
    """The ONE status of a node or spec as the graph reads it, lower-cased; None when the front matter is not clean (see `_clean_front`) or has no status."""
    data = _clean_front(body)
    st = data.get("status") if data else None
    return str(st).strip().lower() if st is not None else None


def _imports(spec_text):
    """The requirement ids a spec imports: what the graph's reader sees plus, to be safe, any `imports` key the raw block shows in any spelling (quoted, indented, CRLF)."""
    import _fm
    data, _ = _fm.parse_with_body(spec_text or "")
    found = {i.upper() for i in re.findall(r"S-\d+", str(data.get("imports", "")) if isinstance(data, dict) else "")}
    raw = _fm.split(spec_text or "")[0] or ""
    hit = re.search(r"^[ \t]*[\"']?imports[\"']?[ \t]*:(.*(?:\r?\n[ \t]*-.*)*)", raw, re.M | re.I)
    if hit:
        found |= {i.upper() for i in re.findall(r"S-\d+", hit.group(1))}
    return found


def _sketch_extra(top, rel, tool, ti, feature, folder, spec_text, current):
    """UAT-655: the sketch also writes the requirement it creates or imports, the PRD and the log. A node keeps its status (never moves forward: that is the MJRP's), a new one is born
    Backlog/Draft/Prioritized with an id nobody has, and an import unlocks only a node no other open feature imports."""
    if PROJECT_DOC.match(rel):
        return feature
    node = REQ_NODE.match(rel)
    if not node:
        return None
    text = result_text(tool, ti, current)
    if text is None:
        return None
    new_st = _fm_status(text)
    if new_st not in UNDELIVERED:
        return None
    nid = node.group(1).upper()
    prefix = rel.split("docs/", 1)[0]
    if current:
        if nid not in _imports(spec_text) or _fm_status(current) != new_st:
            return None                                  # not imported by the spec, or a status move
        for other in (Path(top) / prefix / "docs/specs/features").glob("F*/spec.md"):
            if other.parent == folder:
                continue
            try:
                body = other.read_text(encoding="utf-8")
            except (OSError, UnicodeDecodeError):
                continue
            if nid in _imports(body) and _fm_status(body) not in ("done", "accepted", "cancelled"):
                return None                              # another open feature imports it: the node is its own
    else:
        data = _clean_front(text) or {}
        if str(data.get("id", "")).strip().upper() != nid:
            return None                                  # the id the graph reads is not the file's own
        if any(Path(top, prefix, "docs/specs/requirements").glob(f"*/{nid}-*.md")) or any(Path(top, prefix, "docs/specs/requirements").glob(f"*/{nid.lower()}-*.md")):
            return None                                  # the id already exists elsewhere
    return feature


def _sketch_outside(top, rel, tool, ti):
    """The sketch's writes outside the feature's folder (UAT-655): judged against the spec of the feature the branch carries, which must be a Draft with no closed task."""
    if not (PROJECT_DOC.match(rel) or REQ_NODE.match(rel)):
        return None
    import board_move as bm
    branch = _git(top, "symbolic-ref", "--short", "-q", "HEAD") or ""
    prefix = rel.split("docs/", 1)[0]
    for item in bm.branch_features(branch):
        for folder in (Path(top) / prefix / "docs/specs/features").glob(f"{item.upper()}-*"):
            try:
                spec_text = (folder / "spec.md").read_text(encoding="utf-8")
                target = Path(top) / rel
                current = target.read_text(encoding="utf-8") if target.is_file() else ""
                tasks = (folder / "tasks.md").read_text(encoding="utf-8") if (folder / "tasks.md").is_file() else ""
            except (OSError, UnicodeDecodeError):
                return None
            st = _statuses(spec_text)
            if not (st and st[0].strip("\"' ").lower() == "draft") or CLOSED_TASK.search(tasks):
                return None
            return _sketch_extra(top, rel, tool, ti, item.upper(), folder, spec_text, current)
    return None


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
        return _sketch_outside(top, rel, tool, ti)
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
        on_disk = _statuses(spec_text)
        if not (on_disk and on_disk[0].strip("\"' ").lower() == "draft"):
            return None
    if len(CLOSED_TASK.findall(text)) > len(CLOSED_TASK.findall(current)):
        return None
    if any(st.strip("\"' ").lower() != "draft" for st in _statuses(text)):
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
        if bm._tracking.enabled(top) and bm._tracking.orchestrator_problem(top):   # F397 (S-268): with the single writer on, the session cannot move the card - it asks the orchestrator
            return (f"state-first: a {item} está {where}, e a regra 39 pede o card em «Em andamento» antes da primeira escrita. Com o escritor "
                    f"único ligado (F397), quem move é o orquestrador: `python3 mjrp-scripts/tracking_report.py report {item} started "
                    f"--text \"<o que esta sessão vai fazer>\"` e espere o apply dele.")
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
