# cópia carimbada do MJRP Harness · versão 2026-12-12 · fonte 5963f9164 · não edite aqui — edite no harness e rode `new_project.py --refresh-kernel`
"""
_tracking.py - the single writer of the tracking (F397, S-268): who may write it, where, and the reports the sessions send instead.

The rule (MJRP, 2026-12-12): code lives in branches and worktrees; the tracking (a feature's folder, `uat.md`, `priority.md`, the log,
`MEMORY.md`, the board record, the id reservations, the leases' claims) is written only by the orchestrator and integrator, on `main`
of the main checkout. Sessions and subagents send a report (`tracking_report.py report`) and the orchestrator applies it.

The switch: `mjrp_harness.tracking_writer: on|off` in the contract of the MAIN checkout (the orchestrator flips it on `main`; a branch
cut before the flip still obeys it). Default off: every piece behaves as before F397. Every piece that changes asks `enabled(path)`.

  enabled(path)                 the switch, read from the main checkout's contract (off when absent or unreadable)
  place(path)                   Place(top, main, linked, branch) of the checkout that holds `path`
  place_problem(path)           None at the orchestrator's place (the main checkout, HEAD on main); else why not, in Portuguese
  session_problem(path, sid)    None when no orchestrator is registered, no session id is known, or it is the registered one
  orchestrator_problem(...)     the two above
  register(path, sid)           records the orchestrator's session (`.mjrp/orchestrator.json` of the main checkout), from its place only
  is_tracking(rel)              whether a repository-relative path is tracking
  staged_tracking(root)         the tracking paths the commit in course writes (different from `main`)
  waived(path)                  the MJRP's waiver (Touch ID or passkey) for the gate `tracking-writer` at this repository: rule nº 1
  reports(path, ...)            the reports in the main checkout's `.mjrp/reports/<box>/` (inbox, done, refused)
  delivered(path, branch)       (box, report) of the newest `delivered` report of a branch (inbox or done), or None

Stdlib only; it travels with the support modules. Comments in English, what the MJRP reads in Portuguese.
"""
import json
import os
import re
import subprocess
from pathlib import Path
from typing import NamedTuple

CONTRACT = ".mjrp-project.yml"
SWITCH = re.compile(r"^[ \t]+tracking_writer[ \t]*:[ \t]*[\"']?([A-Za-z]+)", re.M)
ON = {"on", "true", "yes"}
GATE = "tracking-writer"
TRUNK = "main"
ORCHESTRATOR = Path(".mjrp") / "orchestrator.json"
REPORTS = Path(".mjrp") / "reports"
BOXES = ("inbox", "done", "refused")
LOCK = Path(".mjrp") / "tracking.lock"

# What counts as tracking (the impact map of 2026-12-12, § «O que conta como tracking»): the feature folder whole (status, boxes AND the
# text: risk 4 - the text arrives in the report's `patch`), the issue register, the order, the logs and the memory. Project-relative under
# an optional `apps/<app>/`. The board record and the reservations live outside git: board_move and merge_train guard them.
TRACKING_PATHS = (
    re.compile(r"^(?:apps/[^/]+/)?docs/specs/features/F\d+-[^/]+/(?:spec|plan|tasks)\.md$"),
    re.compile(r"^(?:apps/[^/]+/)?docs/specs/(?:uat|priority)\.md$"),
    re.compile(r"^(?:apps/[^/]+/)?docs/log\.md$"),
    re.compile(r"^(?:apps/[^/]+/)?MEMORY\.md$"),
)


class Place(NamedTuple):
    top: Path          # the working tree that holds the path
    main: Path         # the main checkout of the repository
    linked: bool       # the working tree is a linked worktree
    branch: str        # the branch checked out ('' when detached)


def _git(path, *args):
    try:
        got = subprocess.run(["git", "-C", str(path), *args], capture_output=True, text=True, timeout=15)
    except (OSError, subprocess.SubprocessError):
        return None
    return got.stdout.strip() if got.returncode == 0 else None


def _folder(path):
    p = Path(path)
    while not p.is_dir() and p != p.parent:   # a file about to be created: its nearest existing folder
        p = p.parent
    return p


def place(path):
    """Place of the checkout that holds `path`, or None outside a repository."""
    start = _folder(path)
    top = _git(start, "rev-parse", "--show-toplevel")
    git_dir = _git(start, "rev-parse", "--path-format=absolute", "--git-dir")
    common = _git(start, "rev-parse", "--path-format=absolute", "--git-common-dir")
    if not top or not git_dir or not common:
        return None
    common_p = Path(common)
    main = common_p.parent if common_p.name == ".git" else common_p
    branch = _git(top, "symbolic-ref", "--short", "-q", "HEAD") or ""
    return Place(Path(top).resolve(), main.resolve(), Path(git_dir).resolve() != common_p.resolve(), branch)


def main_checkout(path):
    found = place(path)
    return found.main if found else None


def switch_value(text):
    """The switch as a contract's text writes it: True on, False off or absent."""
    m = SWITCH.search(text or "")
    return bool(m) and m.group(1).strip().lower() in ON


def enabled(path):
    """Whether the single writer is on for the repository that holds `path` (the MAIN checkout's contract decides)."""
    main = main_checkout(path)
    if main is None:
        return False
    try:
        return switch_value((main / CONTRACT).read_text(encoding="utf-8"))
    except (OSError, UnicodeDecodeError):
        return False


def place_problem(path):
    """None at the orchestrator's place: the main checkout (never a linked worktree) with HEAD on `main`."""
    found = place(path)
    if found is None:
        return f"{path} não está num repositório git"
    if found.linked:
        return (f"o worktree {found.top.name} (branch {found.branch or 'destacado'}) não é o checkout principal: só o orquestrador "
                f"grava o tracking, na {TRUNK} de {found.main}")
    if found.branch != TRUNK:
        return f"o checkout principal está em {found.branch or 'HEAD destacado'}, não na {TRUNK}: o tracking se grava só na {TRUNK}"
    return None


def orchestrator_record(path):
    main = main_checkout(path)
    if main is None:
        return None
    try:
        data = json.loads((main / ORCHESTRATOR).read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None
    return data if isinstance(data, dict) and data.get("session") else None


def session_problem(path, session=None):
    """None when no orchestrator session is registered, no session id is known, or `session` is the registered one."""
    session = session if session is not None else os.environ.get("CLAUDE_SESSION_ID")
    record = orchestrator_record(path)
    if not record or not session:
        return None
    if str(record.get("session")) == str(session):
        return None
    return (f"a sessão {session} não é a orquestradora ({record.get('session')}, registrada em {record.get('at', '?')}): "
            "só o orquestrador grava o tracking; mande um relato (`python3 mjrp-scripts/tracking_report.py report ...`)")


def orchestrator_problem(path, session=None):
    return place_problem(path) or session_problem(path, session)


def register(path, session, at=""):
    """Records the orchestrator's session id in the main checkout (tmp + os.replace). Refused off the orchestrator's place."""
    problem = place_problem(path)
    if problem:
        raise PermissionError(problem)
    target = main_checkout(path) / ORCHESTRATOR
    target.parent.mkdir(parents=True, exist_ok=True)
    tmp = target.with_name(target.name + f".tmp{os.getpid()}")
    tmp.write_text(json.dumps({"session": str(session), "at": at}, ensure_ascii=False) + "\n", encoding="utf-8")
    os.replace(tmp, target)
    return target


def is_tracking(rel):
    rel = str(rel).replace("\\", "/")
    rel = rel[2:] if rel.startswith("./") else rel
    return any(p.match(rel) for p in TRACKING_PATHS)


def _git_strict(root, *args):
    got = subprocess.run(["git", "-C", str(root), *args], capture_output=True, text=True, timeout=30)
    if got.returncode != 0:
        raise RuntimeError(f"git {' '.join(args)}: {got.stderr.strip()[:200]}")
    return got.stdout


def staged_tracking(root, only=None):
    """The tracking paths the commit in course changes AND leaves different from `main` (repository-relative); `only` narrows the
    patterns (a compiled regex on the path). A path whose staged content equals `main`'s adopts the orchestrator's tracking: not a write.
    Raises RuntimeError when git cannot tell."""
    changed = [p for p in _git_strict(root, "-c", "core.quotePath=false", "diff", "--cached", "--name-only", "--no-renames").splitlines() if p]
    tracking = [p for p in changed if is_tracking(p) and (only is None or only.search(p))]
    if not tracking:
        return []
    if subprocess.run(["git", "-C", str(root), "rev-parse", "-q", "--verify", TRUNK], capture_output=True).returncode != 0:
        return tracking
    differs = set(_git_strict(root, "-c", "core.quotePath=false", "diff", "--cached", "--name-only", "--no-renames", TRUNK, "--",
                              *tracking).splitlines())
    return [p for p in tracking if p in differs]


def waived(path):
    """Rule nº 1 of the harness (MJRP, 2026-12-12): his Touch ID or passkey unlocks any gate. The waiver of `tracking-writer` for this
    repository at this HEAD, spent now; False when there is none or anything is in doubt."""
    try:
        import sys
        import waiver
        wid = waiver.passes(GATE, root=str(_folder(path)))
    except Exception:  # noqa: BLE001 - a doubt of the waiver is never a pass
        return False
    if wid:
        print(waiver.broken_line(GATE, wid), file=sys.stderr)
        return True
    return False


def reports_dir(path, box="inbox"):
    main = main_checkout(path)
    return None if main is None else main / REPORTS / box


def reports(path, boxes=("inbox", "done")):
    """[(box, path, data)] of the readable reports in the given boxes, oldest first by file name."""
    out = []
    for box in boxes:
        folder = reports_dir(path, box)
        if folder is None or not folder.is_dir():
            continue
        for f in sorted(folder.glob("*.json")):
            try:
                data = json.loads(f.read_text(encoding="utf-8"))
            except (OSError, ValueError):
                continue
            if isinstance(data, dict):
                out.append((box, f, data))
    return sorted(out, key=lambda x: x[1].name)


def delivered(path, branch):
    """(box, report) of the newest `delivered` report of `branch` still valid - in the inbox (sent, not applied yet) or done (applied by the
    orchestrator) - or None. A refused one does not count."""
    found = [(box, d) for box, _f, d in reports(path) if d.get("type") == "delivered" and d.get("branch") == branch]
    return found[-1] if found else None
