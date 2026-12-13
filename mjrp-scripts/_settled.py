# cópia carimbada do MJRP Harness · versão 2026-12-13 · fonte 37ba7f7eb · não edite aqui — edite no harness e rode `new_project.py --refresh-kernel`
"""
_settled.py - what is closed stays closed: a rule holds only for what is born or changes after it reached the project (F401, UAT-714).

The MJRP, 2026-12-12: «só não peça pra fazerem prototipos e wireframes de coisas passadas, se preciso, mudemos essas regras»; «sem testes e
juizes excessivos para coisas passadas»; «o que já foi já foi». Each refresh of the kernel brought a version of a catalog item, and the sensor
of that version judged every artifact of the child - features closed months before, reports already written, screens already delivered - and
the conform asked for retroactive plans, tests, judges and wireframes. Before this module, a few sensors each had their own constant date
(`SINCE`, `RULE_SINCE`, `SINCE_FEATURE`): the harness's date, the same in every child, never the day the rule reached THAT child.

ONE rule, shared by the sensors that judge per artifact:
  - the CUTOFF of a rule (`rule_cutoff`): the day the version of the catalog item in which the demand was BORN reached the project (the MJRP,
    2026-12-12: «a segunda» - a later bump of the item does not exempt again everything closed before it; only the demand that bump
    introduces gets its own cutoff, so each sensor names the version its demand was born in; the default is 1). In this order:
    the contract's `conformance.received["<item>@<v>"]` (the stamp of the refresh, `new_project.py --refresh-kernel`), for the smallest
    v >= the version asked; the first commit, in the project's repository, of the migration note that leads to that version (in the harness:
    the day the note was committed; in a child: the refresh commit that brought it); the `since` of the item when the version asked is 1.
    None of them: `Unreadable` - the sensor says «não avaliável» (exit 2), never a pass.
  - the CLOSING DATE of an artifact: a feature (`closings`): the day its spec.md reached its current Done/Accepted status (the git history of
    the status line; an edit that keeps the status does not reopen it, a reopening does); a report or any dated file (`born_on`): the date at
    the head of its name, else its first commit. An artifact git does not know (new, uncommitted) has no closing date: it is judged.
  - an artifact CLOSED ON OR BEFORE the cutoff DAY (the day the rule arrived counts as «já foi»; days in America/Sao_Paulo) is skipped and COUNTED (`Ledger`): the sensor prints one line `[já foi] ...` with the count, and
    `conformance_check.py --check-note` repeats it - visible, never silent.
  - `changed_since`: the files of a set of globs born or changed after a date (git, plus what is uncommitted) - for an item judged per project
    (a wireframe, an approved visual reference, an architecture critique): with nothing changed since the cutoff, the item has nothing new
    to judge.

A folder outside any git repository has no history: every artifact in it is new and judged (the old behaviour, never a pass by omission).
git that does not answer (deadline, not installed) is `Unreadable`.
Stdlib only; travels to every child with the kernel (a support module: leading underscore).
"""
import fnmatch
import json
import re
from datetime import date, datetime
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError
from pathlib import Path

import _fm
import _git
from _contract import read_yaml

HERE = Path(__file__).resolve().parent
CATALOG = HERE / "canonical_catalog.json"
NOTES = HERE / "migrations"
CONTRACT = ".mjrp-project.yml"
CLOSED = {"done", "accepted"}
MARK = "[já foi]"          # the line every sensor prints with the count; conformance_check.py picks it up in --check-note
_DATE_HEAD = re.compile(r"^(\d{4}-\d{2}-\d{2})")
_COMMIT = "\x01"


class Unreadable(Exception):
    """The date a rule needs could not be read: «não avaliável», never a pass."""


TZ_NAME = "America/Sao_Paulo"   # the calendar day of every date this module compares (F405: «o dia», never the instant)
_GIT_DAY = ("--date=format-local:%Y-%m-%d", "%cd")
_GIT_ENV = {"TZ": TZ_NAME}


def _as_date(v):
    """A calendar day. A timestamp with an offset or `Z` is converted to the day in America/Sao_Paulo; a plain date or a naive timestamp
    keeps the day written."""
    if isinstance(v, datetime):
        v = v.isoformat()
    if isinstance(v, date):
        return v
    text = str(v).strip()
    if len(text) > 10 and re.search(r"(Z|[+-]\d{2}:?\d{2})$", text):
        try:
            dt = datetime.fromisoformat(text.replace("Z", "+00:00"))
            if dt.tzinfo is not None:
                return dt.astimezone(ZoneInfo(TZ_NAME)).date()
        except (ValueError, ZoneInfoNotFoundError):
            pass
    try:
        return date.fromisoformat(text[:10])
    except ValueError:
        return None


def _contract(root):
    p = Path(root) / CONTRACT
    if not p.is_file():
        return {}
    data = read_yaml(p.read_text(encoding="utf-8")) or {}
    return (data.get("mjrp_harness") or data) if isinstance(data, dict) else {}


def _catalog_item(item_id, catalog=None):
    try:
        doc = json.loads(Path(catalog or CATALOG).read_text(encoding="utf-8"))
    except (OSError, ValueError) as e:
        raise Unreadable(f"o catálogo canônico não se lê ({e.__class__.__name__})")
    return next((i for i in doc.get("items") or [] if i.get("id") == item_id), None)


def _in_repo(root):
    try:
        r = _git.run(root, "rev-parse", "--is-inside-work-tree")
    except _git.GitError as e:
        raise Unreadable(f"o git não respondeu ({e})")
    return r.code == 0 and r.out.strip() == "true"


def _first_commit(root, path):
    """The day `path` first entered git (None when git does not know it). Raises Unreadable when git does not answer."""
    try:
        # the oldest commit that touched it (not `--diff-filter=A`: a file added by the resolution of a merge shows no A commit; and
        # `--follow` loses such a file, so it is only the second try, for a renamed one)
        days = []
        for extra in ((), ("--follow",)):
            r = _git.run(root, "log", *extra, _GIT_DAY[0], f"--format={_GIT_DAY[1]}", "--", str(path), env=_GIT_ENV)
            days = r.out.split() if r.code == 0 else []
            if days:
                break
    except _git.GitError as e:
        raise Unreadable(f"o git não respondeu ({e})")
    return _as_date(days[-1]) if days else None


def note_dates(item_id, notes_dir=None):
    """{version: path of the migration note that leads to it} of one item."""
    out = {}
    nd = Path(notes_dir) if notes_dir else NOTES
    for p in sorted(nd.glob("CM-*.md")) if nd.is_dir() else []:
        f = _fm.parse(p.read_text(encoding="utf-8"))
        if str(f.get("item") or "") == item_id:
            try:
                out[int(f.get("to"))] = p
            except (TypeError, ValueError):
                continue
    return out


def rule_cutoff(root, item_id, version=1, cfg=None, catalog=None, notes_dir=None):
    """The day the version `version` of the catalog item `item_id` - the version in which the demand the caller applies was BORN (default 1,
    never the current one) - reached the project at `root`. Raises Unreadable."""
    item = _catalog_item(item_id, catalog)
    if item is None:
        raise Unreadable(f"o item {item_id} não está no catálogo")
    version = int(version or 1)
    cfg = _contract(root) if cfg is None else cfg
    received = ((cfg.get("conformance") or {}).get("received") or {}) if isinstance(cfg, dict) else {}
    stamps = sorted((int(k.split("@", 1)[1]), _as_date(v)) for k, v in (received.items() if isinstance(received, dict) else [])
                    if str(k).startswith(f"{item_id}@") and str(k).split("@", 1)[1].isdigit() and _as_date(v))
    for v, day in stamps:
        if v >= version:
            return day
    notes = note_dates(item_id, notes_dir)
    for v in sorted(notes):
        if v >= version:
            day = _first_commit(notes[v].parent, notes[v]) if _in_repo(notes[v].parent) else None
            if day:
                return day
    if version == 1 and _as_date(item.get("since")):
        return _as_date(item.get("since"))
    raise Unreadable(f"a data em que {item_id}@{version} chegou ao projeto: sem `conformance.received`, sem a nota de migração no git "
                     "e sem `since`")


def _status(text):
    return str((_fm.parse(text) or {}).get("status") or "").strip().strip("'\"").casefold()


def _status_events(root, rel, follow=False):
    """[(day, path relative to root, status written)] of the commits that changed a `status:` line under `rel`, newest first."""
    args = ["log", "--relative", "-p", "-U0", "--no-color", "--no-ext-diff", _GIT_DAY[0], f"--format={_COMMIT}{_GIT_DAY[1]}", "-G^status:"]
    if follow:
        args.append("--follow")
    try:
        r = _git.run(root, *args, "--", str(rel), env=_GIT_ENV)
    except _git.GitError as e:
        raise Unreadable(f"o git não respondeu ({e})")
    events, day, path = [], None, None
    for line in r.out.splitlines() if r.code == 0 else []:
        if line.startswith(_COMMIT):
            day, path = _as_date(line[1:]), None
        elif line.startswith("+++ "):
            path = line[4:].strip()
            path = path[2:] if path.startswith("b/") else (None if path == "/dev/null" else path)
        elif line.startswith("+status:") and path and day:
            value = line[len("+status:"):].split("#", 1)[0].strip().strip("'\"").casefold()
            events.append((day, path, value))
    return events


def _closing_of(events):
    """The day of the oldest commit of the newest run of closed statuses; None when the newest status written is not closed."""
    closing = None
    for day, _path, status in events:
        if status not in CLOSED:
            break
        closing = day
    return closing


def closings(root, features_rel="docs/specs/features"):
    """{feature folder name: the day its spec.md reached its current Done/Accepted status} - only for the closed specs git knows, whose
    status on disk is the one git last recorded. Raises Unreadable when git does not answer."""
    root = Path(root)
    base = root / features_rel
    closed = {s.parent.name: s for s in sorted(base.glob("*/spec.md")) if _status(s.read_text(encoding="utf-8", errors="replace")) in CLOSED}
    if not closed or not _in_repo(root):
        return {}
    by_folder = {}
    for day, path, status in _status_events(root, features_rel):
        parts = Path(path).parts
        rel_parts = Path(features_rel).parts
        if len(parts) == len(rel_parts) + 2 and parts[-1] == "spec.md":
            by_folder.setdefault(parts[-2], []).append((day, path, status))
    out = {}
    for name, spec in closed.items():
        events = by_folder.get(name)
        if not events:                       # renamed folder: its history lives under the old name
            events = _status_events(root, spec.relative_to(root).as_posix(), follow=True)
        day = _closing_of(events)
        disk = _status(spec.read_text(encoding="utf-8", errors="replace"))
        if day and events and events[0][2] == disk:
            out[name] = day
    return out


def born_on(root, rel):
    """The day a file was written: the date at the head of its name, else its first commit; None when git does not know it (new)."""
    m = _DATE_HEAD.match(Path(rel).name)
    if m and _as_date(m.group(1)):
        return _as_date(m.group(1))
    if not _in_repo(root):
        return None
    return _first_commit(root, rel)


def changed_since(root, globs, since):
    """The files (relative to root) matching `globs` with a commit after `since` or an uncommitted change. Raises Unreadable."""
    root = Path(root)
    if not _in_repo(root):
        return sorted({p.relative_to(root).as_posix() for g in globs for p in root.glob(g) if p.is_file()})
    try:
        log = _git.run(root, "log", "--relative", f"--since={since.isoformat()} 23:59:59", "--name-only", "--format=", "--", ".")
        st = _git.run(root, "status", "--porcelain", "--untracked-files=all", "--", ".")
    except _git.GitError as e:
        raise Unreadable(f"o git não respondeu ({e})")
    prefix = (_git.text_or_none(root, "rev-parse", "--show-prefix") or "").strip()
    touched = {l.strip() for l in log.out.splitlines() if l.strip()}
    for l in st.out.splitlines():
        p = l[3:].split(" -> ")[-1].strip().strip('"')
        touched.add(p[len(prefix):] if prefix and p.startswith(prefix) else p)
    return sorted(p for p in touched if any(fnmatch.fnmatch(p, g) or Path(p).match(g) for g in globs) and (root / p).exists())


class Ledger:
    """The count of the artifacts one sensor skipped because they closed before the cutoff of the rule it applies. The cutoff is read only
    when an artifact with a closing date asks for it (a project with nothing closed never needs it)."""

    def __init__(self, root, item_id, version=1, cutoff=None, cfg=None):
        self.root, self.item, self.version, self.cfg = Path(root), item_id, version, cfg
        self._cutoff = cutoff
        self.skipped = []

    @property
    def cutoff(self):
        if self._cutoff is None:
            self._cutoff = rule_cutoff(self.root, self.item, self.version, cfg=self.cfg)
        return self._cutoff

    def is_settled(self, closed_on):
        """The bare comparison, uncounted: closed on or before the cutoff day."""
        return _as_date(closed_on) <= self.cutoff

    def settled(self, closed_on, what):
        """True (and counted) when `closed_on` is on or before the cutoff DAY (the day the rule arrived counts as «já foi»; F405, UAT-721);
        an artifact with no closing date is judged. Days, never instants."""
        if closed_on is None:
            return False
        if self.is_settled(closed_on):
            self.skipped.append(what)
            return True
        return False

    def line(self, kind="artefato(s)"):
        """The visible line, or None when nothing was skipped."""
        if not self.skipped:
            return None
        shown = ", ".join(self.skipped[:5]) + (f" e mais {len(self.skipped) - 5}" if len(self.skipped) > 5 else "")
        rule = f"{self.item}@{self.version or 1}"
        return (f"{MARK} {len(self.skipped)} {kind} fechado(s) até {self.cutoff.isoformat()} (o dia em que a regra de {rule} chegou ao "
                f"projeto) não julgado(s): o que já foi já foi ({shown})")
