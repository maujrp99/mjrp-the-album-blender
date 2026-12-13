#!/usr/bin/env python3
# cópia carimbada do MJRP Harness · versão 2026-12-13 · fonte 191db6fac · não edite aqui — edite no harness e rode `new_project.py --refresh-kernel`
"""
merge_train.py - the tools of the integrator's train (F60, S-161): the mechanical parts of merging
several branches into main, so that the integrator decides instead of retyping.

Born from the 2026-10-23/24 trains, run by hand with an unversioned helper (`logmerge2.py`): the
logs conflicted on every branch, `uat.md` rows collided on the same id, and a second session's commit
landed in the middle of an open merge. The rules that worked are here, versioned and tested.

Subcommands
  log-union PATH...          resolve the conflict markers of a log file: the entries of both sides, date-ordered
                             (newest first), none lost. Whole entries only; anything else stays marked, exit 1.
  log-merge BASE OURS THEIRS 3-way merge of a log by entry (git merge driver signature: the result goes to OURS).
                             Wired by `install-driver` + `.gitattributes`; a clone without the driver merges as usual.
  uat-merge BASE OURS THEIRS merge uat.md: text 3-way, rows kept whole, cells 3-way by column name, an id both sides
                             created for different rows is renumbered (theirs gets the next free id). `--git PATH`
                             reads the three stages of a conflicted merge; `--out` writes the result.
  next-uat-id                the next free UAT id: reads uat.md on main and on every unmerged local branch (not archive/)
                             through `git show`; `--reserve` writes the id to a reservation shared by all worktrees.
  next-item-id               the same for a new story, feature or epic (`--kind`, `--project`, F145, CC-ADR-0036): the highest on main, on the
                             open branches and in the checkout; `--reserve` keeps it, the epic per project with the contract's `id_prefix`.
  next-adr-id                the next free ADR id of a project (`--project`, F300, UAT-595): the highest on main, on the open branches and in the
                             checkout; `--reserve` keeps it for the one who asked. An ADR that waits for the MJRP is born on main with it.
  preflight                  before a train: an open merge, orphan locks, a running git. Exit 1 on any finding.
  check-open-merge MSGFILE   the commit-msg hook: warns (never blocks) when a merge is open and this commit is not it.
  memory-merge BASE OURS THEIRS  3-way merge of a MEMORY.md (git merge driver signature; UAT-503): the sentences two branches prepended to the
                             same `## Now` block are joined (newer first), the list lines both added too; a block one side rewrote keeps the markers.
  install-driver             sets `merge.mjrp-log.driver` and `merge.mjrp-memory.driver` in the clone's git config and ties `docs/log.md`
                             and `MEMORY.md` to them in `.gitattributes`; says «instalado» only when `git check-attr` confirms (F218).
  merge BRANCH               one call per branch: preflight, the fix-wait gate (F318, S-250: with a bug fix merged and not yet pushed, only
                             another bug fix goes in; the rest waits for the push), the retroactive step of the fast-lane features the branch takes to Done
                             (F101: refused before the merge starts), `merge --no-ff`, and the check of the UAT ids when it went in
                             clean; on a conflict, lists each conflicted file with the subcommand that resolves it (F60 TASK-10).
  train-of BRANCH            prints the train the branch would take (F403): complexity x criticality = points, the band, the machine's floor
                             by what it touched, and the higher of the two; `merge` runs that train (direct lane, light train, full train).
  push-ready                 exit 1 while the daily full verification of main (main_daily_verify.py, F403) is red: the push is not asked for.
  approve BRANCH             the iPhone's approval, opened by the train (F263, UAT-510): for a branch that needs the MJRP's OK on the screen, brings
                             `main` INTO the branch first, and only then opens the remote approval request for the tip that results, so a later
                             `main` never costs the MJRP a second approval. The signature stays the exact commit's (nothing here touches what the
                             passkey signs). `merge` does the same by itself when the second listener is up (`--touch-id` skips it). Exit 0 request
                             open (or the tip is already approved), 1 the branch cannot be prepared, 2 not evaluable (no listener: nothing changed).
  dist-resolve [--rebuild]   a conflict in a build folder (`apps/control-center/web/dist`, hashed file names). Where either side no
                             longer versions it (the Control Center's since F57, CC-ADR-0027) it keeps the removal: the build leaves the
                             index, the disk keeps it (derived). Where both sides version it: drops both sides, builds again from the
                             sources already merged, stages the result (F60 TASK-10).
  uat-check [--path P]       after a merge (open or committed) that touches a uat.md: a repeated id, or an id the merge
                             brought that no one reserved, exits 1 - a clean text merge needs this too (F60 TASK-10).
  session-check WORKTREE     before archiving a page session (F101): the worktree clean, the branch in main or delivered, the closing
                             log entry with `Session:` that names the worktree's branch (F198) not older than the last commit of work,
                             the lease released, the app's ## Now in
                             step, and (F184) the tasks of the feature a `claude/fNN-` branch is named after marked or waiting. Exit 0 archive, 1 not yet (each item said), 2 not evaluable.
  clean-worktrees [--apply]  the end of the train: lists the linked worktrees whose branch is merged into main and that are clean
                             (class 3, ADR-0023) and, with `--apply`, tears each down through `_safe.discard`; the others stay,
                             with the reason. Never the main checkout, never the one it runs in. A worktree held only by the `.mjrp/`
                             of an ended session or by stamped copies in its `_backups/` is released first: the copies move into the
                             main checkout's `_backups/` (F120). `merge BRANCH` runs it by itself when the merge lands on `main`.

Nothing is deleted: a lock is renamed (`--retire-orphans`), a renumbering is recorded in a NEW log entry, never by
editing an old one. Comments and docstrings are English; what the human reads is Portuguese.
"""
import argparse
import datetime as dt
import fcntl
import json
import os
import re
import shlex
import subprocess
import sys
import tempfile
from pathlib import Path

import _clock
import _git
import machine_load
from session_close import clean_worktrees, session_check  # the close check and the worktree cleanup are the kernel's since F206 (children too)

ENTRY_HEAD = re.compile(r"(?=^## \[)", re.M)
STAMP = re.compile(r"^## \[(\d{4}-\d{2}-\d{2} \d{2}:\d{2})\]")
ROW = re.compile(r"^\|\s*(UAT-(\d+))\s*\|")
CELL_SPLIT = re.compile(r"(?<!\\)\|")
MARK_OURS = re.compile(r"^<{7}( .*)?$")
MARK_BASE = re.compile(r"^\|{7}( .*)?$")
MARK_MID = re.compile(r"^={7}$")
MARK_THEIRS = re.compile(r"^>{7}( .*)?$")
DRIVER = "mjrp-log"
MEMORY_DRIVER = "mjrp-memory"
# F218 (UAT-539): the drivers act only on the paths `.gitattributes` ties to them. (path git asks about, driver, line the kernel writes);
# `**/` matches at the root too, so one line covers the project's log and memory and those of the apps inside it.
DRIVER_ATTRIBUTES = (("docs/log.md", DRIVER, f"**/docs/log.md merge={DRIVER}"),
                     ("MEMORY.md", MEMORY_DRIVER, f"**/MEMORY.md merge={MEMORY_DRIVER}"))
DRIVER_ATTRIBUTES_HEADER = ("# merge drivers (F218): the log merges by entry, newest first; the ## Now joins the blocks both sides prepended to.\n"
                            "# They act only where `python3 mjrp-scripts/merge_train.py install-driver` ran (the refresh of the kernel runs it).\n")
DRIVER_SCRIPT = "mjrp-scripts/merge_train.py"     # what the configured drivers run, relative to the checkout that merges
DIST_PATH = "apps/control-center/web/dist"      # the Control Center's build: not versioned since F57 (CC-ADR-0027 § 1)
DIST_BUILD_ENV = "MJRP_DIST_BUILD"              # overrides the build command (the selftests use a fake one)
DIST_BUILD_DEFAULT = "npm run build"            # runs in the folder above the dist (apps/control-center/web)
DIST_BUILD_TIMEOUT = 900


# --------------------------------------------------------------------------------------------- git helpers

# F71 R9: the deadline of every git call here, in seconds; expiry is an error the caller already treats as "git did not answer".
GIT_TIMEOUT = 60
# UAT-490 (2026-11-05): the `git merge` of the train runs the pre-merge-commit hook - the retroactive and visual checks, and the
# dialog that waits for the MJRP's finger - and under load (other sessions on the machine) that takes more than the 60 s of a plain git
# call: the merge died mid-way and left its result prepared, uncommitted. The merge has its own ceiling; one that still passes it is
# undone (`_timed_out_merge`), never left half done. The visual gate's dialog (PRESENCE_TIMEOUT + PRESENCE_MARGIN) must end before it.
MERGE_TIMEOUT = 300


def git(args, cwd=None, check=True, timeout=None):
    r = _git.run(cwd, *args, timeout=timeout or GIT_TIMEOUT)
    if check and not r.ok:
        raise _git.GitError(f"git {' '.join(args)}: {r.err.strip()}")
    return r


def git_path(name, cwd=None):
    """Absolute path of a file inside the git dir of THIS worktree (MERGE_HEAD is per worktree)."""
    p = git(["rev-parse", "--git-path", name], cwd=cwd).stdout.strip()
    return Path(p) if os.path.isabs(p) else Path(cwd or ".").resolve() / p


def common_dir(cwd=None):
    p = git(["rev-parse", "--git-common-dir"], cwd=cwd).stdout.strip()
    return Path(p) if os.path.isabs(p) else Path(cwd or ".").resolve() / p


def show(ref, path, cwd=None):
    r = git(["show", f"{ref}:{path}"], cwd=cwd, check=False)
    return r.stdout if r.returncode == 0 else None


def now_br():
    """Brasilia time as AAAA-MM-DD HH:MM (the logs are in it, whatever the machine's zone)."""
    return _clock.stamp()


# --------------------------------------------------------------------------------------------- log entries

def split_log(text):
    """(preamble, [entry, ...]) - an entry runs from its `## [` line to the next one, raw."""
    parts = ENTRY_HEAD.split(text)
    if parts and not parts[0].startswith("## ["):
        return parts[0], [p for p in parts[1:] if p]
    return "", [p for p in parts if p]


def header(entry):
    return entry.split("\n", 1)[0]


def stamp(entry):
    m = STAMP.match(entry)
    return m.group(1) if m else ""


def join_log(preamble, entries, last_of_inputs=()):
    """Raw concatenation (a file merged with itself comes back byte for byte). The only entries padded with a blank
    line are those that closed one of the input files - they had no successor there, and may have one now."""
    out = [preamble] if preamble else []
    for i, e in enumerate(entries):
        e = e if e.endswith("\n") else e + "\n"
        if i < len(entries) - 1 and e in last_of_inputs and not e.endswith("\n\n"):
            e += "\n"
        out.append(e)
    return "".join(out)


def keyed(entries):
    """[(text, n)]: the n-th occurrence of the same text, so identical entries are counted, not collapsed (the real
    logs repeat some headers, and some whole entries)."""
    seen, out = {}, []
    for e in entries:
        seen[e] = seen.get(e, 0) + 1
        out.append((e, seen[e]))
    return out


def merge_entries(base, ours, theirs):
    """3-way merge of two entry lists by CONTENT; returns (merged_entries, conflicts) - conflicts is always empty.

    An entry is its whole text. What a side added (not in base) stays; what either side removed from base goes; an edited
    entry is a removal plus an addition, so when both sides edited the same entry both versions stay (the doubled header
    is the signal, and nothing is lost). Ours keeps its order (minimal churn); an entry only theirs added is inserted
    before the first ours-entry that is older, so the file stays newest-first. Base empty (the marker mode) is a union."""
    kb, ko, kt = set(keyed(base)), keyed(ours), keyed(theirs)
    set_o, set_t = {k for k in ko}, {k for k in kt}
    gone = {k for k in kb if k not in set_o or k not in set_t}          # removed (or edited) by either side
    merged = [k for k in ko if k not in gone]
    present = set(merged)
    pos = 0
    for k in kt:
        if k in present:
            pos = merged.index(k) + 1
            continue
        if k in gone or k in kb:
            continue
        i = pos
        while i < len(merged) and stamp(merged[i][0]) >= stamp(k[0]):
            i += 1
        merged.insert(i, k)
        present.add(k)
        pos = i + 1
    return [e for e, _ in merged], []


def merge_preamble(b, o, t):
    if o == t or t == b:
        return o, True
    if o == b:
        return t, True
    return f"<<<<<<< ours\n{o}=======\n{t}>>>>>>> theirs\n", False


def log_merge(base_txt, ours_txt, theirs_txt):
    bp, be = split_log(base_txt)
    op, oe = split_log(ours_txt)
    tp, te = split_log(theirs_txt)
    pre, pre_ok = merge_preamble(bp, op, tp)
    entries, conflicts = merge_entries(be, oe, te)
    lasts = {x[-1] for x in (be, oe, te) if x}
    return join_log(pre, entries, lasts), (pre_ok and not conflicts)


def split_regions(text):
    """Yield ('text', str) and ('conflict', ours, base_or_None, theirs) pieces of a file with git markers."""
    lines = text.splitlines(keepends=True)
    i, buf = 0, []
    out = []
    while i < len(lines):
        if MARK_OURS.match(lines[i].rstrip("\n")):
            if buf:
                out.append(("text", "".join(buf)))
                buf = []
            ours, base, theirs, cur = [], None, [], "o"
            i += 1
            while i < len(lines):
                s = lines[i].rstrip("\n")
                if MARK_BASE.match(s) and cur == "o":
                    cur, base = "b", []
                elif MARK_MID.match(s) and cur in ("o", "b"):
                    cur = "t"
                elif MARK_THEIRS.match(s) and cur == "t":
                    break
                else:
                    {"o": ours, "b": base, "t": theirs}[cur].append(lines[i])
                i += 1
            out.append(("conflict", "".join(ours), None if base is None else "".join(base), "".join(theirs)))
        else:
            buf.append(lines[i])
        i += 1
    if buf:
        out.append(("text", "".join(buf)))
    return out


def log_union_file(path):
    """Resolves the conflict regions of one log. Returns the number of regions left unresolved."""
    p = Path(path)
    left = 0
    out = []
    for piece in split_regions(p.read_text(encoding="utf-8")):
        if piece[0] == "text":
            out.append(piece[1])
            continue
        _, o, b, t = piece
        pieces = [x for x in (o, t) if x.strip()]
        headless = any(not x.lstrip().startswith("## [") for x in pieces)
        if headless:
            left += 1
            out.append(f"<<<<<<< ours\n{o}" + (f"||||||| base\n{b}" if b is not None else "") + f"=======\n{t}>>>>>>> theirs\n")
            continue
        be = split_log(b)[1] if b else []
        merged, conflicts = merge_entries(be, split_log(o)[1], split_log(t)[1])
        if conflicts:
            left += 1
        # git keeps the blank line that follows a region outside it, unless both sides had it inside
        out.append(join_log("", merged, {x for x in (split_log(o)[1][-1:] + split_log(t)[1][-1:])}).rstrip("\n") + ("\n\n" if o.endswith("\n\n") and t.endswith("\n\n") else "\n"))
    p.write_text("".join(out), encoding="utf-8")
    return left


# --------------------------------------------------------------------------------------------- uat.md

def parse_row(line):
    """(cells, end): the cells between the pipes; `end` is "|" when the row is closed by a pipe (the older rows end
    in the anchor cell, with no closing pipe, and are written back the same way)."""
    parts = CELL_SPLIT.split(line.rstrip("\n"))[1:]
    if parts and parts[-1].strip() == "":
        return parts[:-1], "|"
    return parts, ""


def header_names(line):
    return [c.strip() for c in parse_row(line)[0]]


def row_dict(line, names):
    """({column name: raw cell}, end); the cells past the header (the ^UAT-n anchor) are `_anchor`, `_anchor2`..."""
    cells, end = parse_row(line)
    d = {}
    for i, c in enumerate(cells):
        key = names[i] if i < len(names) else ("_anchor" if i == len(names) else f"_anchor{i - len(names) + 1}")
        d[key] = c
    return d, end


def row_line(d, names, end="|"):
    cols = [k for k in names if k in d] + [k for k in d if k not in names]
    return "|" + "|".join(d[k] for k in cols) + end


def table_rows(text):
    """{id: (line, header_names_in_force)} for every UAT row in a text."""
    rows, names = {}, []
    for ln in text.split("\n"):
        if re.match(r"^\|\s*ID\s*\|", ln):
            names = header_names(ln)
        m = ROW.match(ln)
        if m:
            rows[m.group(1)] = (ln, names)
    return rows


def max_uat(texts):
    ids = [int(m.group(2)) for t in texts if t for ln in t.split("\n") for m in [ROW.match(ln)] if m]
    anchors = [int(x) for t in texts if t for x in re.findall(r"\^UAT-(\d+)\b", t)]
    return max(ids + anchors + [0])


def merge_cell(name, bv, ov, tv):
    """3-way of one cell; None means 'the column does not exist on that side'. Returns (value, ok)."""
    n = lambda x: None if x is None else x.strip()  # noqa: E731
    if n(ov) == n(tv):
        return (ov if ov is not None else tv), True
    if bv is not None and n(ov) == n(bv):
        return tv, True
    if bv is not None and n(tv) == n(bv):
        return ov, True
    if bv is None and tv is None:
        return ov, True
    if bv is None and ov is None:
        return tv, True
    return f" <<<<<<< ours {ov.strip()} ======= {tv.strip()} >>>>>>> theirs ", False


def renumber(line, old, new):
    """The id cell and the block anchor of a row; the description is left as it was."""
    line = re.sub(rf"^(\|\s*){re.escape(old)}(\s*\|)", rf"\g<1>{new}\g<2>", line, count=1)
    return re.sub(rf"\^{re.escape(old)}\b", f"^{new}", line)


def skeleton(text):
    return "\n".join(f"@@ROW {ROW.match(ln).group(1)}@@" if ROW.match(ln) else ln for ln in text.split("\n"))


def git_merge_file(base, ours, theirs):
    with tempfile.TemporaryDirectory() as d:
        paths = []
        for name, txt in (("ours", ours), ("base", base), ("theirs", theirs)):
            p = Path(d) / name
            p.write_text(txt, encoding="utf-8")
            paths.append(str(p))
        r = _git.run(None, "merge-file", "-p", "--diff3", "-L", "ours", "-L", "base", "-L", "theirs", *paths, timeout=GIT_TIMEOUT)
        return r.out, r.code


def resolve_skeleton_conflicts(text):
    """A conflict hunk made only of row placeholders is a union (ids ascending); the `Atualizado` stamp takes the
    newest; anything else stays marked. Returns (text, unresolved_count)."""
    out, left = [], 0
    for piece in split_regions(text):
        if piece[0] == "text":
            out.append(piece[1])
            continue
        _, o, b, t = piece
        lines = [x for x in (o + t).splitlines() if x.strip()]
        if lines and all(x.startswith("@@ROW ") for x in lines):
            seen, rows = set(), []
            for x in o.splitlines() + t.splitlines():
                if x.strip() and x not in seen:
                    seen.add(x)
                    rows.append(x)
            rows.sort(key=lambda x: int(re.search(r"UAT-(\d+)", x).group(1)))
            out.append("\n".join(rows) + "\n")
            continue
        ol, tl = o.strip().splitlines(), t.strip().splitlines()
        if len(ol) == 1 and len(tl) == 1 and "**Atualizado**" in ol[0] and "**Atualizado**" in tl[0]:
            out.append((max(ol[0], tl[0], key=lambda s: re.findall(r"\d{4}-\d{2}-\d{2} \d{2}:\d{2}", s)[-1:] or [""])) + "\n")
            continue
        left += 1
        out.append(f"<<<<<<< ours\n{o}" + (f"||||||| base\n{b}" if b is not None else "") + f"=======\n{t}>>>>>>> theirs\n")
    return "".join(out), left


# --------------------------------------------------------------------------------------------- MEMORY.md (UAT-503)

MEMORY_BLOCK = re.compile(r"^(\*\*[^*\n]+\.\*\* )(.*)$", re.S)     # `**Where the Work Stopped.** (stamp) text ...`
MEMORY_STAMP = re.compile(r"\((\d{4}-\d{2}-\d{2} \d{2}:\d{2})\)|\*\*(\d{4}-\d{2}-\d{2} \d{2}:\d{2})\*\*")


def _stamp_of(text):
    m = MEMORY_STAMP.search(text)
    return (m.group(1) or m.group(2)) if m else ""


def _join_memory_block(b, o, t):
    """One line of the `## Now` that both sides changed: every branch PREPENDS its sentence to the block (`**Head.** (stamp) new ...
    old body`). When both bodies end with the base body and the heads agree, the result is the head, the two new sentences (the newer
    stamp first) and the base body. None when a side rewrote the block instead (a person decides)."""
    mb, mo, mt = (MEMORY_BLOCK.match(x.rstrip("\n")) for x in (b, o, t))
    if not (mb and mo and mt) or not (mb.group(1) == mo.group(1) == mt.group(1)):
        return None
    base = mb.group(2)
    if not (mo.group(2).endswith(base) and mt.group(2).endswith(base)):
        return None
    po, pt = mo.group(2)[:len(mo.group(2)) - len(base)], mt.group(2)[:len(mt.group(2)) - len(base)]
    first, second = (po, pt) if _stamp_of(po) >= _stamp_of(pt) else (pt, po)
    if first and not first.endswith(" "):
        first += " "
    if second and not second.endswith(" "):
        second += " "
    return mb.group(1) + first + second + base + "\n"


def _resolve_memory_region(o, b, t):
    """The text that replaces one conflict region of MEMORY.md, or None. (1) block lines, one for one: each is a prepend on both
    sides; (2) list lines both sides only ADDED at the same place (`- ...` of the Ways of Working): both, the newer stamp first."""
    ol, tl = o.splitlines(keepends=True), t.splitlines(keepends=True)
    bl = b.splitlines(keepends=True) if b else []
    if bl and len(ol) == len(bl) == len(tl):
        joined = [_join_memory_block(x, y, z) if y != z else y for x, y, z in zip(bl, ol, tl)]
        if all(j is not None for j in joined):
            return "".join(joined)
    if not bl and ol and tl and all(x.startswith("- ") for x in ol + tl):
        added = ol + [x for x in tl if x not in ol]
        return "".join(sorted(added, key=_stamp_of, reverse=True) if all(_stamp_of(x) for x in added) else added)
    return None


def memory_merge(base, ours, theirs):
    """3-way merge of a MEMORY.md by what each branch really does to it (UAT-503). Returns (text, unresolved regions): the text has
    the git markers (diff3) in every region it could not join."""
    merged, _ = git_merge_file(base, ours, theirs)
    out, left = [], 0
    for piece in split_regions(merged):
        if piece[0] == "text":
            out.append(piece[1])
            continue
        _, o, b, t = piece
        joined = _resolve_memory_region(o, b, t)
        if joined is None:
            left += 1
            out.append(f"<<<<<<< ours\n{o}" + (f"||||||| base\n{b}" if b is not None else "") + f"=======\n{t}>>>>>>> theirs\n")
        else:
            out.append(joined)
    return "".join(out), left


class UatLostRows(RuntimeError):
    """The uat.md a merge would write has fewer issue rows than its inputs (UAT-551): the merge stops, the file is not written."""
    def __init__(self, ids):
        self.ids = list(ids)
        super().__init__(f"o resultado perderia {len(self.ids)} linha(s) de issue: {', '.join(self.ids)}")


def lost_ids(sources, result):
    """The ids that some source holds and the result does not, in numeric order. The renumbered row keeps its old id in `ours`, so a
    renumbering never reads as a loss."""
    have = set(_row_ids(result))
    want = {i for t in sources for i in _row_ids(t)}
    return sorted(want - have, key=lambda x: int(x.split("-")[1]))


def uat_merge(base, ours, theirs, free_start=0):
    """Returns (text, report) - report: renumbered {old: new}, conflicts [..], unresolved int."""
    sk, _ = git_merge_file(skeleton(base), skeleton(ours), skeleton(theirs))
    sk, unresolved = resolve_skeleton_conflicts(sk)
    rb, ro, rt = table_rows(base), table_rows(ours), table_rows(theirs)
    next_id = max(free_start, max_uat([base, ours, theirs])) + 1
    renum, conflicts, out, emitted = {}, [], [], set()
    names_now = []
    for ln in sk.split("\n"):
        if re.match(r"^\|\s*ID\s*\|", ln):
            names_now = header_names(ln)
        m = re.match(r"^@@ROW (UAT-\d+)@@$", ln)
        if not m:
            out.append(ln)
            continue
        i = m.group(1)
        if i in emitted:
            continue
        emitted.add(i)
        b, o, t = rb.get(i), ro.get(i), rt.get(i)
        if o and t and not b and o[0].strip() != t[0].strip():
            # both sides created this id for different rows: ours keeps it, theirs is renumbered
            new = f"UAT-{next_id}"
            next_id += 1
            renum[i] = new
            out.append(o[0])
            out.append(renumber(t[0], i, new))
            continue
        if o and t:
            names = names_now or o[1] or t[1]
            bd = row_dict(b[0], b[1])[0] if b else {}
            (od, end), (td, _) = row_dict(o[0], o[1]), row_dict(t[0], t[1])
            merged, ok = {}, True
            for k in list(dict.fromkeys(list(od) + list(td))):
                v, good = merge_cell(k, bd.get(k) if b else None, od.get(k), td.get(k))
                ok &= good
                if v is not None:
                    merged[k] = v
            if not ok:
                conflicts.append(i)
            out.append(row_line(merged, names, end))
        else:
            out.append((o or t or b)[0])  # one side only (or deleted on one: a row is never deleted)
    # UAT-551 (F232): a row is never deleted, so the result holds every id the three texts hold. A result that lost one (an empty
    # file, say, when the three inputs came from a path git does not hold in conflict) is not a merge: stop, write nothing.
    text = "\n".join(out)
    lost = lost_ids([base, ours, theirs], text)
    if lost:
        raise UatLostRows(lost)
    # UAT-502: a cell both sides changed is marked inside the row and listed in `conflicts`; it is also unresolved, or the report says 0
    return text, {"renumbered": renum, "conflicts": conflicts, "unresolved": unresolved + len(conflicts)}


def added_references(old_ids, base_ref, their_ref, cwd=None):
    """{old id: ["path:line: text"]} - the lines the branch ADDED (git diff base...their, -U0) that cite an old id as a whole
    word (`UAT-28` is not `UAT-285`), uat.md included; only the renumbered row itself is left out. After the merge the old
    id also names the issue that is on main, so these lines are listed, never rewritten blindly. None when git cannot say."""
    r = git(["diff", "-U0", "--no-color", "--no-ext-diff", f"{base_ref}...{their_ref}"], cwd=cwd, check=False)
    if r.returncode != 0:
        return None
    pats = {o: re.compile(rf"(?<![\w-]){re.escape(o)}(?!\d)") for o in old_ids}
    row = {o: re.compile(rf"^\|\s*{re.escape(o)}\s*\|") for o in old_ids}
    found = {o: [] for o in old_ids}
    path, line = "", 0
    for ln in r.stdout.split("\n"):
        if ln.startswith("+++ "):
            path = ln[6:] if ln.startswith("+++ b/") else ""
        elif ln.startswith("@@"):
            m = re.search(r"\+(\d+)", ln)
            line = int(m.group(1)) if m else 0
        elif ln.startswith("+") and not ln.startswith("+++"):
            for o in old_ids:
                if pats[o].search(ln) and not (path.endswith("uat.md") and row[o].match(ln[1:])):
                    found[o].append(f"{path}:{line}: {ln[1:].strip()[:140]}")
            line += 1
    return found


def log_note_entry(renum, branch, refs=None):
    lines = [f"## [{now_br()}] decision — ids de UAT renumerados na integração de `{branch}`", "",
             "> Participantes: Claude (Claude Code), integrador · Branch: main", ""]
    for old, new in renum.items():
        lines.append(f"- `{old}` da `{branch}` colidiu com outra issue de mesmo id e virou `{new}` (ordem de chegada).")
        if refs is None:
            lines.append(f"  - Não foi possível listar as referências do ramo ao id velho `{old}`: confira à mão.")
        elif refs.get(old):
            lines.append(f"  - As referências listadas abaixo ainda citam o id velho `{old}` e valem para a issue do ramo "
                         f"(hoje `{new}`); a reescrever em um commit seguinte, sem tocar nas que citam a issue da `main`:")
            lines.extend(f"    - `{x}`" for x in refs[old])
        else:
            lines.append(f"  - Nenhuma linha acrescentada pelo ramo cita `{old}` fora da própria linha da issue.")
    return "\n".join(lines) + "\n\n"


def insert_log_entry(path, entry):
    p = Path(path)
    pre, entries = split_log(p.read_text(encoding="utf-8"))
    merged, _ = merge_entries([], entries, [entry])
    p.write_text(join_log(pre, merged), encoding="utf-8")


# --------------------------------------------------------------------------------------------- next-uat-id

def open_branches(cwd=None):
    """Every local branch not yet merged into main, except `archive/` (retired ones). The repo also uses harness/, review/,
    docs/, chore/... and a judge on a review/ branch opens issues: a prefix list would miss their ids."""
    r = git(["for-each-ref", "--no-merged=main", "--format=%(refname:short)", "refs/heads"], cwd=cwd, check=False)
    return [x for x in r.stdout.split() if x and x != "main" and not x.startswith("archive/")]


def uat_paths(cwd=None, explicit=None):
    if explicit:
        return explicit
    r = git(["ls-tree", "-r", "--name-only", "main"], cwd=cwd).stdout.split("\n")
    return [p for p in r if p.endswith("docs/specs/uat.md")]


def reservation_file(cwd=None):
    return common_dir(cwd) / "mjrp-uat-reservations.json"


def _reservations(path, cwd, take=None, add=()):
    """Reads (and, when asked, extends) the reservations of one uat.md under a lock shared by every worktree.
    `take`: reserve one new id above `take`; `add`: reserve these ids. Returns (reserved ids, the new id or None)."""
    rf = reservation_file(cwd)
    rf.parent.mkdir(parents=True, exist_ok=True)
    with open(rf, "a+") as fh:
        fcntl.flock(fh, fcntl.LOCK_EX)
        fh.seek(0)
        raw = fh.read().strip()
        data = json.loads(raw) if raw else {}
        mine = data.get(path, [])
        new = None
        if take is not None:
            new = max([take] + mine) + 1
            mine = mine + [new]
        mine = sorted(set(mine) | set(add))
        if take is not None or add:
            data[path] = mine
            fh.seek(0)
            fh.truncate()
            fh.write(json.dumps(data, indent=1))
        fcntl.flock(fh, fcntl.LOCK_UN)
    return mine, new


def reserve_ids(path, ids, cwd=None):
    """The ids uat-merge hands out are taken too, so another worktree asking next-uat-id does not receive the same one."""
    _reservations(path, cwd, add=[int(i.split("-")[1]) if isinstance(i, str) else int(i) for i in ids])


def next_uat_id(cwd=None, path=None, reserve=False, branches=True):
    paths = uat_paths(cwd, [path] if path else None)
    if len(paths) != 1:
        raise RuntimeError(f"uat.md ambiguous or absent on main: {paths} - pass --path")
    path = paths[0]
    refs = ["main"] + (open_branches(cwd) if branches else [])
    texts = {r: show(r, path, cwd) for r in refs}
    top = max_uat(texts.values())
    if reserve:
        mine, new = _reservations(path, cwd, take=top)
        top = new - 1
    else:
        mine, _ = _reservations(path, cwd)
        top = max([top] + mine)
        new = top + 1
    return f"UAT-{new}", {"path": path, "highest": top, "seen_in": [r for r, t in texts.items() if t]}


# --------------------------------------------------------------------------------------------- next-item-id

_ITEM_FILE = {"story": re.compile(r"(?:^|/)docs/specs/requirements/(?:[^/]+/)*S-(\d+)(?:-[^/]*)?\.md$"),
              "feature": re.compile(r"(?:^|/)docs/specs/features/F(\d+)-[^/]+/")}
_EPIC_IN_PRD = re.compile(r"^#{2,4} (?:[A-Z]+-)?EP-(\d+)\b|^\| \*\*(?:[A-Z]+-)?EP-(\d+)\b", re.M)
_EPIC_INTAKE = 90  # `EP-90` is the intake row of the harness's table, not an epic
_ID_PREFIX = re.compile(r"^\s*id_prefix:\s*([A-Z]+)\b", re.M)


def _highest_of_files(kind, refs, cwd):
    """The highest story or feature number of the repository: an id is unique in it (ADR-0020 D.3), on main, on the open branches and in
    the checkout, whose new files the «+ Criar» of the Control Center leaves uncommitted."""
    pattern = _ITEM_FILE[kind]
    lists = [git(["ls-tree", "-r", "--name-only", ref], cwd=cwd, check=False).stdout for ref in refs]
    lists.append(git(["ls-files", "-co", "--exclude-standard", ":(top)"], cwd=cwd, check=False).stdout)
    return max((int(m.group(1)) for text in lists for line in text.split("\n") if (m := pattern.search(line))), default=0)


def _highest_epic(project, refs, cwd):
    rel = "docs/specs/prd.md" if project in (".", "") else f"{project.rstrip('/')}/docs/specs/prd.md"
    top = Path(git(["rev-parse", "--show-toplevel"], cwd=cwd).stdout.strip())
    disk = top / rel
    texts = [show(ref, rel, cwd) for ref in refs] + [disk.read_text(encoding="utf-8") if disk.is_file() else ""]
    numbers = [int(a or b) for text in texts for a, b in _EPIC_IN_PRD.findall(text or "")]
    return max((n for n in numbers if n < _EPIC_INTAKE), default=0)


def _id_prefix(project, cwd):
    top = Path(git(["rev-parse", "--show-toplevel"], cwd=cwd).stdout.strip())
    contract = top / project / ".mjrp-project.yml"
    found = _ID_PREFIX.search(contract.read_text(encoding="utf-8")) if contract.is_file() else None
    return f"{found.group(1)}-" if found else ""


def next_item_id(kind, project=".", cwd=None, reserve=False, branches=True):
    """The next free id of a new `story`, `feature` or `epic` (F145, CC-ADR-0036 § 3). The reservation shares the file of the UAT ids, under
    a key of its own: story and feature by the repository, the epic by its project's PRD."""
    refs = ["main"] + (open_branches(cwd) if branches else [])
    top = _highest_epic(project, refs, cwd) if kind == "epic" else _highest_of_files(kind, refs, cwd)
    key = f"next-item-id:epic:{project}" if kind == "epic" else f"next-item-id:{kind}"
    if reserve:
        _, new = _reservations(key, cwd, take=top)
    else:
        mine, _ = _reservations(key, cwd)
        new = max([top] + mine) + 1
    return {"story": f"S-{new:02d}", "feature": f"F{new:02d}"}.get(kind) or f"{_id_prefix(project, cwd)}EP-{new:02d}"


# --------------------------------------------------------------------------------------------- next-adr-id

def _adr_dir(project):
    return "docs/decisions" if project in (".", "") else f"{project.rstrip('/')}/docs/decisions"


def _highest_adr(project, refs, cwd):
    """The highest ADR number of a project's `docs/decisions/`: an ADR number is unique in the project, on main, on the open branches and in
    the checkout (UAT-595: two branches wrote a CC-ADR-0057)."""
    pattern = re.compile(rf"^{re.escape(_adr_dir(project))}/(\d{{4}})-[^/]*\.md$")
    lists = [git(["ls-tree", "-r", "--name-only", ref], cwd=cwd, check=False).stdout for ref in refs]
    lists.append(git(["ls-files", "-co", "--exclude-standard", ":(top)"], cwd=cwd, check=False).stdout)
    return max((int(m.group(1)) for text in lists for line in text.split("\n") if (m := pattern.match(line))), default=0)


def next_adr_id(project=".", cwd=None, reserve=False, branches=True):
    """The next free ADR id of `project` (F300, UAT-595): `CC-ADR-0061`, with the project's `id_prefix` when its contract declares one. An ADR
    that waits for the MJRP is born on `main` with this number, never only on a branch; `--reserve` keeps the number for the one who asked,
    in the reservation shared by every worktree (the file of the UAT ids, under a key of its own)."""
    refs = ["main"] + (open_branches(cwd) if branches else [])
    top = _highest_adr(project, refs, cwd)
    key = f"next-adr-id:{project}"
    if reserve:
        _, new = _reservations(key, cwd, take=top)
    else:
        mine, _ = _reservations(key, cwd)
        new = max([top] + mine) + 1
    prefix = _id_prefix(project, cwd)
    return f"{prefix}ADR-{new:04d}"


# --------------------------------------------------------------------------------------------- preflight / hook

def find_locks(cwd=None):
    gd = common_dir(cwd)
    wd = git_path("HEAD", cwd).parent
    found = []
    for base in {gd, wd}:
        for p in base.rglob("*.lock"):
            if "objects" in p.parts:
                continue
            found.append(p)
    return sorted(set(found))


def unique_orphan_name(p):
    """<lock>.orphan-AAAAMMDD; if that name exists (an orphan of the same day), add the time, then a counter. A rename
    over an existing file would erase it - the rule of the repo is that nothing is overwritten."""
    now = dt.datetime.now()
    base = p.with_name(p.name + ".orphan-" + now.strftime("%Y%m%d"))
    for cand in (base, p.with_name(base.name + now.strftime("-%H%M%S"))):
        if not cand.exists():
            return cand
    n = 2
    while True:
        cand = p.with_name(f"{base.name}-{now.strftime('%H%M%S')}-{n}")
        if not cand.exists():
            return cand
        n += 1


def _repo_roots(cwd=None):
    """Every directory whose git processes can hold a lock of this repository: the main checkout and each linked worktree."""
    roots = {str(common_dir(cwd).resolve().parent)}
    r = git(["worktree", "list", "--porcelain"], cwd=cwd, check=False)
    for line in r.stdout.splitlines():
        if line.startswith("worktree "):
            roots.add(str(Path(line[9:]).resolve()))
    return roots


def active_git_processes(cwd=None):
    """[(pid, args)] of the git processes alive in this repository (R22, F72). 2026-10-25: `--retire-orphans` renamed any lock older
    than 120 s without looking for a live git, though the docstring promised to: a long merge or a gc owns its `index.lock` for
    minutes. A process counts when its program is git (`git`, `git-*`) and its working directory, or its --git-dir/-C, is inside
    this repository. A process whose directory cannot be read counts as active (when in doubt, the lock is not touched).
    `ps` and `lsof` ship with macOS and Linux; with neither, the answer is "unknown" and the caller does not retire."""
    me = {os.getpid(), os.getppid()}
    ps = subprocess.run(["ps", "-axo", "pid=,args="], capture_output=True, text=True, timeout=20)
    if ps.returncode != 0:
        raise RuntimeError("ps não respondeu")
    roots = _repo_roots(cwd)
    found = []
    for line in ps.stdout.splitlines():
        parts = line.strip().split(None, 1)
        if len(parts) < 2 or not parts[0].isdigit() or int(parts[0]) in me:
            continue
        pid, args = int(parts[0]), parts[1]
        prog = os.path.basename(args.split(None, 1)[0])
        if not (prog == "git" or prog.startswith("git-")):
            continue
        if any(root in args for root in roots):
            found.append((pid, args))
            continue
        where = subprocess.run(["lsof", "-a", "-d", "cwd", "-p", str(pid), "-Fn"], capture_output=True, text=True, timeout=20)
        names = [l[1:] for l in where.stdout.splitlines() if l.startswith("n")]
        if not names and not _still_running(pid):   # it ended between `ps` and `lsof`: not alive (2026-10-25, the flaky R22 case)
            continue
        if not names or any(n == r or n.startswith(r + os.sep) for n in names for r in roots):
            found.append((pid, args))
    return found


def _still_running(pid):
    """True while the process exists (or cannot be signalled for lack of permission: then it exists)."""
    try:
        os.kill(pid, 0)
    except ProcessLookupError:
        return False
    except PermissionError:
        return True
    return True


def _live_git(cwd=None):
    """The live git processes, or a one-item list saying the check could not run (then the lock is left alone)."""
    try:
        return active_git_processes(cwd)
    except (OSError, RuntimeError, subprocess.SubprocessError) as e:
        return [(0, f"não consegui conferir os processos ({e})")]


def preflight(cwd=None, retire=False, min_age=120):
    """Findings before a train. A lock older than `min_age` seconds AND with no git process alive in the repository is an orphan:
    no git operation of ours holds a lock for minutes (the 2026-10-24 one stayed for hours), but a long merge or a gc can. A fresh
    lock means someone is working: wait. An old lock with a live git is reported and not touched (R22)."""
    findings = []
    mh = git_path("MERGE_HEAD", cwd)
    if mh.exists():
        msg = git_path("MERGE_MSG", cwd)
        body = msg.read_text(encoding="utf-8") if msg.exists() else ""
        subj = body.splitlines()[0] if body else "?"
        findings.append(f"merge aberto neste checkout ({subj}): não é seu - veja de quem é antes de commitar")
    for p in find_locks(cwd):
        try:
            age = int(dt.datetime.now().timestamp() - p.stat().st_mtime)
        except FileNotFoundError:   # F403: the lock vanished between the listing and the stat (its git finished): no lock
            continue
        if age < min_age:
            findings.append(f"trava presente: {p} ({age}s) - alguém está no git; espere")
        elif retire and _live_git(cwd):
            pid, args = _live_git(cwd)[0]
            findings.append(f"trava velha com git vivo: {p} ({age}s) - o processo {pid} ({args[:60]}) pode ser o dono; não aposentada")
        elif retire:
            new = unique_orphan_name(p)
            try:
                p.rename(new)
            except FileNotFoundError:   # F403: gone before the rename - nothing left to retire
                continue
            findings.append(f"trava órfã aposentada: {p.name} -> {new.name} ({age}s)")
        else:
            findings.append(f"trava órfã: {p} ({age}s) - use --retire-orphans (renomeia, não apaga)")
    findings += dirty_daily_checks(cwd)
    findings += dirty_uat(cwd)
    findings += dirty_created_items(cwd)
    findings += dirty_answers(cwd)
    return findings


def dirty_daily_checks(cwd=None):
    """The doctor rewrites `daily-checks/sensor-*.md` in the main checkout (a derived trace, tracked), and that dirties the index
    before the merge (first real train, 2026-10-24). The finding says what to do and does not touch the files: a commit by
    pathspec that only holds derived files needs no log entry; discarding would lose the trace."""
    r = git(["status", "--porcelain", "--", ":(top)daily-checks"], cwd=cwd, check=False)
    files = [ln[3:] for ln in r.stdout.split("\n") if ln.strip()] if r.returncode == 0 else []
    if not files:
        return []
    return [f"daily-checks/ sujo ({', '.join(files)}): é o rastro derivado que o doctor reescreve, e sujaria o índice do merge. "
            "Commite à parte, só ele, antes do trem: `git commit -m \"daily-checks: rastro do doctor\" -- daily-checks/` "
            "(só toca derivado: o commit-msg não pede entrada de log). Não descarte: é o histórico dos avisos."]


def dirty_uat(cwd=None):
    """The «+ Criar» of the Control Center (F144, CC-ADR-0035) adds an issue row to a `docs/specs/uat.md` of the checkout and never
    commits it: the integrator does, before the train. `git merge` refuses a file with a local edit the merge rewrites, and almost every
    branch touches a `uat.md`; the finding names the file and the commit to make. It does not touch the files."""
    r = git(["status", "--porcelain", "--", ":(top,glob)**/docs/specs/uat.md", ":(top)docs/specs/uat.md"], cwd=cwd, check=False)
    files = sorted({ln[3:] for ln in r.stdout.split("\n") if ln.strip()}) if r.returncode == 0 else []
    return [f"{f} sujo: é a issue que o «+ Criar» do Control Center acrescentou (ou uma edição sem commit), e o merge do trem a "
            f"recusaria. Commite antes do trem, por pathspec, com a entrada no log do projeto dono: `git commit -m \"uat: issue criada "
            f"pelo «+ Criar»\" -- {f} <o docs/log.md do projeto>`. Não descarte: é a issue do MJRP." for f in files]


def dirty_created_items(cwd=None):
    """The «+ Criar» (F145, CC-ADR-0036 § 5) also leaves a story, a feature, a task or an epic in the checkout, uncommitted: the `prd.md`, a
    node under `requirements/`, a folder or a `tasks.md` under `features/`. Same as `dirty_uat`: the integrator commits them before the train."""
    specs = ("prd.md", "requirements", "features")
    spec = [":(top,glob)**/docs/specs/" + (n if n == "prd.md" else f"{n}/**") for n in specs] + [f":(top)docs/specs/{n}" for n in specs]
    r = git(["status", "--porcelain", "--", *spec], cwd=cwd, check=False)
    files = sorted({ln[3:] for ln in r.stdout.split("\n") if ln.strip()}) if r.returncode == 0 else []
    if not files:
        return []
    return [f"{', '.join(files)} sujo: é o item que o «+ Criar» do Control Center gravou (ou uma edição sem commit), e nasce na `main`. "
            "Commite antes do trem, por pathspec, com a entrada no log do projeto dono. Não descarte: é o item do MJRP."]


def dirty_answers(cwd=None):
    """The answers of the Control Center's screen (F166, CC-ADR-0039 section 6) leave a log and a report edited in the checkout, no commit: the
    session that applies them commits them, and a merge would refuse the log. It names the commit to make and does not touch the files."""
    r = git(["diff", "--name-only", "-G", r"^## \[[^]]+\] answer — ", "--", ":(top,glob)**/docs/log.md", ":(top)docs/log.md"], cwd=cwd, check=False)
    logs = sorted(ln for ln in r.stdout.split("\n") if ln.strip()) if r.returncode == 0 else []
    return [f"{f} sujo com resposta da tela (entrada `answer`), e o merge do trem o recusaria. Commite antes do trem, por pathspec, com o "
            f"relatório da mesma pergunta: `git commit -m \"answer: respostas da tela\" -- {f} <o relatório em reports/audits/>`." for f in logs]


def _merge_names(merge_subject, cwd=None):
    """What a message of the merge itself may mention: the branch names in MERGE_MSG, the branches pointing at MERGE_HEAD and
    its short hash."""
    names = set(re.findall(r"'([^']+)'", merge_subject))
    r = git(["for-each-ref", "--points-at", "MERGE_HEAD", "--format=%(refname:short)", "refs/heads"], cwd=cwd, check=False)
    names |= {x for x in r.stdout.split() if x}
    h = git(["rev-parse", "--short=7", "MERGE_HEAD"], cwd=cwd, check=False).stdout.strip()
    if h:
        names.add(h)
    return {n.lower() for n in names if len(n) >= 4}


def check_open_merge(msgfile, cwd=None):
    """Warning only. This commit is the merge itself - and stays silent - when its subject starts with 'merge' (any case:
    the repo writes 'merge: ...'), repeats MERGE_MSG's, or when the message names a branch or the hash of MERGE_HEAD (the
    integrator rewrites the subject after a conflict). Anything else closes somebody's merge."""
    mh = git_path("MERGE_HEAD", cwd)
    if not mh.exists():
        return None
    msg = Path(msgfile).read_text(encoding="utf-8", errors="replace")
    subject = next((x for x in msg.splitlines() if x.strip() and not x.startswith("#")), "")
    mm = git_path("MERGE_MSG", cwd)
    body = mm.read_text(encoding="utf-8", errors="replace") if mm.exists() else ""
    merge_subject = body.splitlines()[0] if body.strip() else ""
    if re.match(r"(?i)\s*merge\b", subject) or (merge_subject and subject == merge_subject):
        return None
    low = msg.lower()
    # whole names only: 'other' is a branch, 'another' is not a mention of it
    if any(re.search(rf"(?<![\w/-]){re.escape(n)}(?![\w-])", low) for n in _merge_names(merge_subject, cwd)):
        return None
    return ("AVISO (merge_train): há um merge aberto neste checkout"
            + (f" ({merge_subject})" if merge_subject else "")
            + f" e este commit ('{subject[:60]}') não parece ser o merge.\n"
            "  O commit vai ser feito e FECHA esse merge, levando tudo o que está no índice. Se o merge era de outra sessão:\n"
            "  1) não faça `reset` nem `--amend`; 2) `git show --stat HEAD` mostra o que entrou; 3) avise o dono do merge\n"
            "  antes de qualquer outro comando; 4) se for preciso desfazer, é `git revert -m 1 HEAD`, decisão dele.\n"
            "  Depois disso, trabalhe em um worktree seu: o checkout principal é do integrador.")


# --------------------------------------------------------------------------------------------- web/dist

def toplevel(cwd=None):
    return Path(git(["rev-parse", "--show-toplevel"], cwd=cwd).stdout.strip())


def unwired_drivers(top):
    """F218: the (path, driver, line) of DRIVER_ATTRIBUTES whose path git does not tie to its driver in this checkout, read by
    `git check-attr` (it sees every .gitattributes, nested ones and later lines that turn the driver off). None: git did not answer."""
    r = _git.run(top, "check-attr", "merge", "--", *[path for path, _d, _l in DRIVER_ATTRIBUTES], timeout=GIT_TIMEOUT)
    if not r.ok:
        return None
    got = {}
    for line in r.stdout.splitlines():
        path, _, rest = line.partition(": merge: ")
        got[path.strip()] = rest.strip()
    return [(path, drv, line) for path, drv, line in DRIVER_ATTRIBUTES if got.get(path) != drv]


def wire_drivers(top, write=None):
    """F218: appends to `<top>/.gitattributes` the DRIVER_ATTRIBUTES lines it lacks - never rewrites what is there (a versioned file:
    adding loses nothing). `write(path, text)` replaces the plain write (the kernel's refresh copies the old file to `_backups/` first).
    Returns the lines written."""
    path = Path(top) / ".gitattributes"
    text = path.read_text(encoding="utf-8") if path.is_file() else ""
    have = {ln.strip() for ln in text.splitlines()}
    missing = [line for _p, _d, line in DRIVER_ATTRIBUTES if line not in have]
    if not missing:
        return []
    if text and not text.endswith("\n"):
        text += "\n"
    if DRIVER_ATTRIBUTES_HEADER.splitlines()[0] not in have:
        text += DRIVER_ATTRIBUTES_HEADER
    text += "".join(line + "\n" for line in missing)
    if write:
        write(path, text)
    else:
        path.write_text(text, encoding="utf-8")
    return missing


def configure_drivers(cwd=None):
    """Sets the two drivers in the clone's git config (shared by its worktrees). The command is relative: git runs a driver at the
    top of the checkout that is merging, main or any worktree."""
    git(["config", f"merge.{DRIVER}.name", "MJRP log: union by entry, newest first"], cwd=cwd)
    git(["config", f"merge.{DRIVER}.driver", f"python3 {DRIVER_SCRIPT} log-merge %O %A %B"], cwd=cwd)
    git(["config", f"merge.{MEMORY_DRIVER}.name", "MJRP memory: the branches' prepends to a block of ## Now"], cwd=cwd)
    git(["config", f"merge.{MEMORY_DRIVER}.driver", f"python3 {DRIVER_SCRIPT} memory-merge %O %A %B"], cwd=cwd)


def install_driver(cwd=None):
    """`install-driver` (F218, UAT-539): configures the drivers AND ties the log and the memory to them, and says «instalado» only when
    git confirms the tie. It used to set the config and stop: a child without the `.gitattributes` lines (or without the script the
    driver runs) heard «instalado» and kept conflicting on every merge. Returns (lines, exit code)."""
    top = toplevel(cwd)
    if not (top / DRIVER_SCRIPT).is_file():
        return [f"merge_train: {top.name} não tem `{DRIVER_SCRIPT}`, que os drivers chamam a cada merge — nada foi configurado.",
                f"  traga o script com o kernel: `python3 <harness>/mjrp-scripts/new_project.py {top} --refresh-kernel`, e rode de novo."], 1
    configure_drivers(top)
    lines = [f"merge.{DRIVER}.driver e merge.{MEMORY_DRIVER}.driver configurados neste clone"]
    written = wire_drivers(top)
    if written:
        lines.append(f".gitattributes: + {', '.join(written)} — commite o `.gitattributes` para a ligação valer nos outros clones")
    left = unwired_drivers(top)
    if left is None:
        return lines + ["merge_train: o git não respondeu ao `check-attr` — a ligação não foi confirmada"], 2
    if left:
        return lines + [f"merge_train: {path} não está ligado ao {drv} (o `git check-attr merge -- {path}` não o mostra): outro "
                        f".gitattributes o desliga depois da linha `{line}` — tire a linha que o desliga e rode de novo" for path, drv, line in left], 1
    return lines + [f"instalado e ligado: {', '.join(f'{p} → {d}' for p, d, _l in DRIVER_ATTRIBUTES)}"], 0


def unmerged_paths(cwd=None):
    """Every path the index still holds in conflict (any stage), sorted, without repeats."""
    r = git(["ls-files", "-u", "-z"], cwd=cwd, check=False)
    paths = {rec.split("\t", 1)[1] for rec in r.stdout.split("\0") if "\t" in rec}
    return sorted(paths)


def _under(path, folder):
    folder = folder.rstrip("/")
    return path == folder or path.startswith(folder + "/")


def _dist_allowed(top, dist):
    """The folder `--dist` may name: the Control Center's build, or a folder the project's rules declare derived (a build whose
    output the sensors already treat as regenerable). Never `docs/` or any folder that holds someone's work (judge P1-1, S4)."""
    if dist == DIST_PATH:
        return True
    import _pathclass
    rules = _pathclass.project_rules(top)
    declared = _pathclass.Declared(rules, _pathclass.global_rules(), top)
    return declared.kind(top / dist, True) == _pathclass.DERIVED


_UNMERGED_XY = {"DD", "AU", "UD", "UA", "DU", "AA", "UU"}


def _uncommitted_in(top, dist, merging):
    """Paths under `dist` with an edit that no commit holds and that the conflict does not already own: a tracked file changed in
    the tree, or (outside a merge) staged. Those are class 1 (`_safe.classify`): `git rm -f` would drop them for good. In an open
    merge a change that sits ONLY in the index (tree equal to the index) is the merge's own: git does not start a merge with anything
    staged (`Your local changes ... would be overwritten by merge`, exit 2), so what is staged now is what git merged by itself in
    three ways, e.g. a dist file both branches edited in different lines (judge P2-7, UAT-371). A change in the tree on top of the
    index stays an edit."""
    r = git(["status", "--porcelain", "-z", "--no-renames", "--", f":(top){dist}"], cwd=top, check=False)
    out = []
    for rec in r.stdout.split("\0"):
        if len(rec) < 4:
            continue
        xy, path = rec[:2], rec[3:]
        if xy in _UNMERGED_XY or xy == "??" or xy == "!!":
            continue
        if xy[1] != " ":
            out.append(path)
        elif xy[0] != " " and not merging:
            out.append(path)
    return out


def _link_in_path(top, dist):
    """The first component of `dist` (from the toplevel down) that is a symbolic link, or None. A link anywhere on the way makes the
    folder the script would walk and clean a different one from the one declared (ADR-0023 § 1: a link is classified, never its target)."""
    cur = Path(top)
    for part in Path(dist).parts:
        cur = cur / part
        if cur.is_symlink():
            return cur.relative_to(top).as_posix()
    return None


def _drop_new_untracked(top, dist):
    """The build's own leftovers: whatever sits untracked under `dist` after a failed build. The script verified before the first
    change that nothing untracked was there, so everything found now was created by this run - derived, and its creator removes it.

    This is a NAMED EXCEPTION to ADR-0023 § 2 ("one way to remove: `_safe.py discard`"), of the same kind as the render.mjs temporary
    folder and the backup_repo.py orphans (§ 6): `_safe.classify` would answer class 1 for these files (untracked and not declared
    `derived`: the build folder is versioned), but the script PROVES the provenance itself -- it refuses to start with anything
    untracked in the dist and the filter here is the same (`ls-files -o --exclude-standard`), so only what this run's build wrote can
    match; the ignored never enters. "Whoever creates, removes" (class 3), in the failure path of the creator. Registered in the
    ADR-0023 History (UAT-371, P2-9)."""
    for rel in git(["ls-files", "-o", "--exclude-standard", "-z", "--", f":(top){dist}"], cwd=top, check=False).stdout.split("\0"):
        if rel:
            (top / rel).unlink(missing_ok=True)
    root = top / dist
    if root.is_dir() and _link_in_path(top, dist) is None:     # never walk through a link (P2-8): its target is not ours to clean
        for d in sorted((x for x in root.rglob("*") if x.is_dir()), key=lambda x: len(x.parts), reverse=True):
            try:
                d.rmdir()
            except OSError:
                pass


def _restore_ours(top, dist):
    """Back to the dist of HEAD (ours), with nothing of the failed build staged or left in the tree."""
    git(["rm", "-r", "-f", "-q", "--ignore-unmatch", "--", f":(top){dist}"], cwd=top, check=False)
    _drop_new_untracked(top, dist)
    git(["checkout", "HEAD", "--", f":(top){dist}"], cwd=top, check=False)


def _names(out):
    """The paths of a `-z` listing: a name with a space stays one name."""
    return [p for p in out.split("\0") if p]


def _versioned(top, dist, merging):
    """Whether the build is versioned on every side in play: HEAD and, in an open merge, MERGE_HEAD. One side without it is a
    branch on the other side of the change that took the build out of git (F57): the result keeps the removal."""
    refs = ["HEAD", "MERGE_HEAD"] if merging else ["HEAD"]
    return all(git(["ls-tree", "-r", "--name-only", ref, "--", dist], cwd=top, check=False).stdout.strip() for ref in refs)


def _keep_removal(top, dist, unmerged):
    """F57 (CC-ADR-0027 § 12): the build is not versioned on one side, so nothing of it belongs in the result - the modify/delete
    conflicts of a branch older than the change, and the files such a merge staged by itself (new hashed names), all leave the index.
    `git rm --cached` only: the disk keeps what the merge wrote, ignored and derived (rebuilt by `npm run build` or by the service)."""
    staged = _names(git(["ls-files", "-z", "--", f":(top){dist}"], cwd=top, check=False).stdout)
    if not staged:
        return [f"{dist}: não é versionado (CC-ADR-0027) e o índice não tem nada dele: nada a fazer. Para testar a tela, "
                f"`npm run --prefix {Path(dist).parent.as_posix()} build` compila no disco."], 0
    git(["rm", "-r", "-q", "-f", "--cached", "--ignore-unmatch", "--", f":(top){dist}"], cwd=top)
    left = _names(git(["ls-files", "-z", "--", f":(top){dist}"], cwd=top, check=False).stdout)
    if left:
        return [f"{dist}: tirei do índice, mas {len(left)} caminho(s) seguem lá (ex.: {left[0]})"], 1
    in_conflict = sum(1 for p in unmerged if _under(p, dist))
    return [f"{dist}: não é versionado (CC-ADR-0027): mantive a remoção - {len(set(staged))} caminho(s) fora do índice"
            + (f", {in_conflict} deles em conflito" if in_conflict else "") + "; o disco ficou como o merge deixou (derivado, ignorado). "
            "Se há merge aberto, o `git commit` dele fecha sem o build."], 0


def dist_resolve(dist=DIST_PATH, build_cmd=None, rebuild=False, cwd=None):
    """A conflict in the versioned build is never merged: the file names carry a content hash, so two branches that built
    differently conflict on dozens of files (rename/rename included) and no side is "right". Both sides go, the build runs on
    the sources already merged, and the result is staged. Returns (lines, exit code).

    Order matters: everything that can refuse comes BEFORE the first change (a folder that is not a build, other conflicts, an
    edit without commit or an untracked file in the dist, no node_modules). After the change, a build that fails or produces
    nothing puts the "ours" dist back and removes what it wrote, so the checkout is never left without a dist or with a half one.
    No `rm`: `git rm` takes the tracked files (and the conflict stages) out of the index and the tree - the versioned class leaves
    through git, ADR-0023. A build that one side no longer versions (F57) is never rebuilt into the index: `_keep_removal`."""
    top = toplevel(cwd)
    dist = dist.strip("/")
    link = _link_in_path(top, dist) if dist and ".." not in Path(dist).parts else None
    if link:
        return [f"'{dist}' tem um link simbólico no caminho ({link}): o script percorreria e limparia o alvo do link, não a pasta "
                "declarada. Recusado, nada mudou."], 1
    if not dist or ".." in Path(dist).parts or not _dist_allowed(top, dist):
        return [f"'{dist}' não é uma pasta de build que eu possa recompilar: só `{DIST_PATH}` ou uma pasta declarada em "
                "`structure_rules.json → derived`. Recusado, nada mudou."], 1
    unmerged = unmerged_paths(top)
    if not _versioned(top, dist, git_path("MERGE_HEAD", top).exists()):
        return _keep_removal(top, dist, unmerged)
    in_dist = [p for p in unmerged if _under(p, dist)]
    others = [p for p in unmerged if not _under(p, dist)]
    if not in_dist and not rebuild:
        return [f"{dist}: sem conflito, nada a fazer (`dist-resolve --rebuild` recompila mesmo assim, ao fim do trem)"], 0
    if others:
        return [f"{len(others)} conflito(s) fora do {dist}: resolva antes (o build lê as fontes já mescladas):"]\
            + [f"  {p}" for p in others[:15]] + (["  ..."] if len(others) > 15 else []), 1
    cmd = build_cmd or os.environ.get(DIST_BUILD_ENV) or DIST_BUILD_DEFAULT
    web = (top / dist).parent
    if not web.is_dir():
        return [f"{web} não existe: não há de onde construir"], 2
    if cmd == DIST_BUILD_DEFAULT and not (web / "node_modules").is_dir():
        return [f"{web}/node_modules não existe: rode `npm ci --prefix {web.relative_to(top).as_posix()}` e repita"], 2
    edited = _uncommitted_in(top, dist, git_path("MERGE_HEAD", top).exists())
    if edited:
        return [f"{len(edited)} edição(ões) SEM commit em {dist} (ex.: {edited[0]}): são classe 1, o `git rm` as perderia. "
                "Commite-as ou guarde com `python3 mjrp-scripts/_safe.py retire <caminho>` e repita. Recusado, nada mudou."], 1
    stray = git(["ls-files", "-o", "--exclude-standard", "--", f":(top){dist}"], cwd=top, check=False).stdout.split()
    if stray:
        return [f"{len(stray)} arquivo(s) NÃO versionado(s) em {dist}, que o git não devolve (ex.: {stray[0]}). "
                "Mova-os antes com `python3 mjrp-scripts/_safe.py retire <caminho>` e repita."], 1
    lines = [f"{dist}: {len(in_dist)} caminho(s) em conflito; descarto os dois lados e recompilo ({cmd})"]
    git(["rm", "-r", "-f", "-q", "--ignore-unmatch", "--", f":(top){dist}"], cwd=top)
    try:
        b = subprocess.run(shlex.split(cmd), cwd=str(web), capture_output=True, text=True, timeout=DIST_BUILD_TIMEOUT)
        built = b.returncode == 0
        tail = (b.stdout + b.stderr).strip().splitlines()[-25:]
    except (OSError, subprocess.SubprocessError) as e:
        built, tail = False, [repr(e)]
    n = 0
    if built:
        git(["add", "-A", "--", f":(top){dist}"], cwd=top, check=False)      # fails when the build left no folder: n stays 0
        n = len(git(["ls-files", "--", f":(top){dist}"], cwd=top, check=False).stdout.split())
    if not built or n == 0:
        _restore_ours(top, dist)
        why = "saiu com erro" if not built else f"não deixou nenhum arquivo versionável em {dist}"
        return lines + [f"o build FALHOU ({why}); voltei o dist do nosso lado (HEAD), sem conflito, e tirei o que ele escreveu. "
                        "Não feche o merge assim: conserte o build e rode `python3 mjrp-scripts/merge_train.py dist-resolve --rebuild`. "
                        "Fim da saída:"] + [f"  {x}" for x in tail], 1
    left = [p for p in unmerged_paths(top) if _under(p, dist)]
    if left:
        return lines + [f"o build rodou, mas {len(left)} caminho(s) de {dist} seguem em conflito no índice (ex.: {left[0]})"], 1
    return lines + [f"{dist}: recompilado das fontes mescladas, {n} arquivo(s) no índice. Se há merge aberto, o `git commit` dele leva o dist novo; "
                    "fora de um merge, é um commit de dado (leva entrada no log do projeto dono)."], 0


# --------------------------------------------------------------------------------------------- uat-check

def _row_ids(text):
    return [m.group(1) for ln in (text or "").split("\n") for m in [ROW.match(ln)] if m]


def _merge_state(cwd=None):
    """('open', ours_ref) while MERGE_HEAD exists, ('done', 'HEAD^1') right after a merge commit, (None, None) otherwise."""
    if git_path("MERGE_HEAD", cwd).exists():
        return "open", "HEAD"
    parents = git(["rev-list", "--parents", "-n", "1", "HEAD"], cwd=cwd, check=False).stdout.split()
    return ("done", "HEAD^1") if len(parents) >= 3 else (None, None)


def _fork_point(cwd=None):
    """Where HEAD left main (F232 recheck P1-1): a branch behind main must not be accused of rows main gained after it forked."""
    r = git(["merge-base", "HEAD", "main"], cwd=cwd, check=False)
    return r.stdout.strip() if r.returncode == 0 and r.stdout.strip() else None


def uat_check(paths=None, reservations=True, cwd=None):
    """After a merge that touches a `uat.md` - with or without a conflict, committed or still open - confirms that no id is taken
    twice and that every id the merge BROUGHT was reserved (`next-uat-id --reserve` or `uat-merge`). `uat-merge` only runs when git
    stops on a conflict; a clean text merge puts two rows with the same id side by side and nobody looked (first real train,
    2026-10-24). Returns (lines, findings)."""
    state, ours_ref = _merge_state(cwd)
    ref = ours_ref or "HEAD"
    if paths:
        touched = list(paths)
    elif state is None:
        # not a merge (the renumbering commit that follows one, say): there is nothing "new" to compare, but a repeated id or a
        # marker still shows in the uat.md of HEAD (judge P2-4)
        touched = [p for p in git(["ls-tree", "-r", "--name-only", "HEAD"], cwd=cwd).stdout.split("\n") if p.endswith("docs/specs/uat.md")]
        if not touched:
            return ["HEAD não é um merge e não há nenhum docs/specs/uat.md: nada a conferir"], []
    else:
        diff = ["diff", "--name-only", "HEAD"] if state == "open" else ["diff", "--name-only", "HEAD^1", "HEAD"]
        names = set(git(diff, cwd=cwd).stdout.split()) | set(unmerged_paths(cwd))
        touched = sorted(p for p in names if p.endswith("docs/specs/uat.md"))
    if not touched:
        return ["o merge não toca nenhum docs/specs/uat.md: nada a conferir"], []
    lines, findings = [], []
    unmerged = set(unmerged_paths(cwd))
    for path in touched:
        if path in unmerged:
            findings.append(f"{path}: ainda em conflito no índice - rode `python3 mjrp-scripts/merge_train.py uat-merge --git {path}` antes")
            continue
        text = show(":0" if state == "open" else "HEAD", path, cwd)
        if text is None:
            findings.append(f"{path}: não consegui ler o arquivo do resultado do merge")
            continue
        if any(MARK_OURS.match(ln) or MARK_THEIRS.match(ln) for ln in text.split("\n")):
            findings.append(f"{path}: tem marcadores de conflito")
        ids = _row_ids(text)
        for uid in sorted({i for i in ids if ids.count(i) > 1}, key=lambda x: int(x.split("-")[1])):
            at = [str(n) for n, ln in enumerate(text.split("\n"), 1) if re.match(rf"^\|\s*{re.escape(uid)}\s*\|", ln)]
            findings.append(f"{path}: {uid} repetido (linhas {', '.join(at)}) - dois ramos criaram o mesmo id; renumere o segundo")
        old = set(_row_ids(show(ref, path, cwd)))
        # UAT-551 (F232): a uat.md never loses an issue row. In a merge it is compared with BOTH parents; outside one, with main.
        refs = [ref] + (["MERGE_HEAD" if state == "open" else "HEAD^2"] if state else ([_fork_point(cwd)] if _fork_point(cwd) and show(_fork_point(cwd), path, cwd) is not None else []))
        gone = lost_ids([show(r, path, cwd) or "" for r in refs], text)
        if gone:
            findings.append(f"{path}: perdeu {len(gone)} linha(s) de issue em relação a {' e '.join(dict.fromkeys(refs))}: {', '.join(gone)} "
                            f"(o resultado tem {len(set(ids))}); NÃO dê o merge por feito, refaça a junção")
        new = [i for i in dict.fromkeys(ids) if i not in old]
        if reservations and new:
            reserved = set(_reservations(path, cwd)[0])
            for uid in new:
                if int(uid.split("-")[1]) not in reserved:
                    findings.append(f"{path}: {uid} entrou com o merge e ninguém o reservou (fora da sequência de `next-uat-id --reserve`)")
        lines.append(f"{path}: {len(set(ids))} id(s)" + (f", {len(new)} novo(s) neste merge" if state else ", só repetidos e marcadores (HEAD não é um merge)"))
    return lines, findings


def uat_advice(findings):
    """What to do about the findings, one rule for the script, the skill's checklist and reference/conflicts.md (judge P2-3):
    a repeated id or a marker is renumbered or fixed; an unreserved id is READ, and kept (with --no-reservations) when no other
    branch and not main uses the number."""
    out = []
    if any("ninguém o reservou" in x for x in findings):
        out.append("id sem reserva: veja de qual ramo veio e se outro ramo ou a main já usa o número; se ninguém usa, siga com "
                   "`python3 mjrp-scripts/merge_train.py uat-check --no-reservations` e registre na entrada do trem; se usa, renumere")
    if any("ninguém o reservou" not in x for x in findings):
        out.append("id repetido ou marcador: renumere o segundo (`python3 mjrp-scripts/merge_train.py next-uat-id --reserve`) num commit "
                   "seguinte, com a linha nova no log, e confira de novo com `uat-check` (sem `--path` ele lê o HEAD)")
    return out


# --------------------------------------------------------------------------------------------- merge (one call per branch)

def _conflict_plan(paths, branch, dist=DIST_PATH, cwd=None):
    """One line per kind of conflicted file, with the subcommand or the rule that resolves it (reference/conflicts.md)."""
    plan, in_dist = [], [p for p in paths if _under(p, dist)]
    for p in paths:
        if _under(p, dist):
            continue
        if p.endswith("docs/log.md") or p == "docs/log.md":
            plan.append(f"  {p}: log - `python3 mjrp-scripts/merge_train.py log-union {p}` e `git add {p}`")
        elif p.endswith("docs/specs/uat.md"):
            project_log = p[:-len("specs/uat.md")] + "log.md"
            plan.append(f"  {p}: uat.md - `python3 mjrp-scripts/merge_train.py uat-merge --git {p} --log {project_log} --branch {branch}` e `git add {p}`")
        elif p.endswith("MEMORY.md"):
            plan.append(f"  {p}: MEMORY.md - à mão, os fatos dos dois lados (reference/conflicts.md)")
        else:
            plan.append(f"  {p}: fonte ou outro - leia os dois lados; duas intenções nas mesmas linhas: `git merge --abort` e devolva ao dono")
    if in_dist and not _versioned(toplevel(cwd), dist, True):
        plan.append(f"  {dist}: {len(in_dist)} caminho(s) - `python3 mjrp-scripts/merge_train.py dist-resolve` (o build não é versionado, "
                    "CC-ADR-0027: mantém a remoção, sem compilar)")
    elif in_dist:
        plan.append(f"  {dist}: {len(in_dist)} caminho(s) - `python3 mjrp-scripts/merge_train.py dist-resolve` (depois dos outros conflitos)")
    return plan


def single_writer_reserve(a, cwd=None):
    """F397 (S-268): with the contract's `tracking_writer: on`, an id is reserved only by the orchestrator (the main checkout on `main`;
    the MJRP's waiver passes, rule nº 1), and every next-*-id reads `main` only - no branch carries tracking. Returns an exit code to stop
    with (1 refused), or None to go on (`a.no_branches` set when the switch is on)."""
    import _tracking
    where = cwd or os.getcwd()
    if not _tracking.enabled(where):
        return None
    a.no_branches = True
    if a.reserve:
        problem = _tracking.orchestrator_problem(where)
        if problem and not _tracking.waived(where):
            print(f"merge_train {a.cmd} --reserve recusado: com o escritor único ligado (F397), {problem}. Quem reserva o id é o orquestrador; "
                  "a sessão relata (`tracking_report.py report <item> issue_found --text ...`) e recebe o id dele.", file=sys.stderr)
            return 1
    return None


def retro_gate(branch, cwd=None):
    """F101 (S-186): the net for what escaped the commit. A fast-lane feature the branch takes to Done (closed in the branch, not in the
    base) without its retroactive step - the rows of the artifact registry, read from the base (main) - refuses the branch BEFORE the merge
    starts: nothing to abort. Same rule as the pre-commit (retro_step_check.py). Returns (lines, code): code 0 lets the merge go (the lines
    are notes: what was not checked), 1 refuses it, 2 could not evaluate."""
    top = toplevel(cwd)
    how = "no harness, `python3 mjrp-scripts/new_project.py <o projeto> --refresh-kernel` traz o que falta"
    try:
        import retro_step_check as rsc
    except ImportError:   # a repository that does not carry the gate (a child, a throwaway train): said, and refused when the branch closes a feature
        r = git(["diff", "--name-only", f"HEAD...{branch}"], cwd=cwd, check=False)
        closes = sorted({m.group(1) for m in re.finditer(r"(?:^|/)docs/specs/features/(F\d+)-[^/]+/spec\.md$", r.stdout, re.M)})
        if closes:   # F182 (UAT-489): «não conferido» is no approval - the branch touches a feature spec and nothing here can tell if it closes one
            return [f"o ramo {branch} mexe na spec de {', '.join(closes)} e retro_step_check.py não está neste repositório: o passo retroativo "
                    f"NÃO foi conferido; não comecei o merge ({how})"], 2
        return ["  passo retroativo: retro_step_check.py não está neste repositório - NÃO conferido (o ramo não mexe em spec de feature)"], 0
    try:
        results = rsc.check(top, "branch", branch, "HEAD")
    except rsc.NoRegistry as e:   # raised only when the branch takes a fast-lane feature to Done: that closing cannot be judged here
        return [f"o passo retroativo do ramo {branch} NÃO foi conferido ({e}); não comecei o merge ({how})"], 2
    except (rsc.NotEvaluable, _git.GitError) as e:
        return [f"o passo retroativo do ramo {branch} NÃO foi conferido ({e}); não comecei o merge"], 2
    bad = [(f, m) for f, m, _u in results if m]
    if not bad:
        return [], 0
    lines = [f"o ramo {branch} leva {len(bad)} feature(s) da via rápida a Done sem o passo retroativo; não comecei o merge:"]
    for f, missing in bad:
        lines.append(f"  {f['folder']}:")
        lines += [f"    - [{row['id']} · {row['name']}] {msg}" for row, msg in missing]
    lines.append(f"  -> devolva o ramo à sessão dele: o passo retroativo é feito no próprio ramo (a `mjrp-syncing-docs`); a lista vem de "
                 f"`{rsc.REGISTRY}`. Para ver o mesmo: `python3 mjrp-scripts/retro_step_check.py . --branch {branch}`")
    return lines, 1


CATALOG_REL = "mjrp-scripts/canonical_catalog.json"
EDITORIAL_STAMP = re.compile(r"^Catalog-editorial:[ \t]*(\S+)", re.M)


def catalog_gate(branch, cwd=None):
    """F208 (UAT-508): a branch that changes an item's `pattern_digest` in the canonical catalog without raising its version needs the
    human's `Catalog-editorial: <item> — <reason>` on one of its own commits; without it the branch is refused BEFORE the merge starts.
    Once merged, such a change was an error of the Learn gate that nothing fixed (the merge `38e17187c`, `process-sensors`). Returns
    (lines, code): 0 lets the merge go, 1 refuses it, 2 could not read the branch's catalog."""
    r = git(["merge-base", "HEAD", branch], cwd=cwd, check=False)
    base = r.stdout.strip() if r.returncode == 0 else ""
    old_text = show(base, CATALOG_REL, cwd) if base else None
    if old_text is None:
        return [], 0                                  # no catalog at the fork point: nothing of it can change without a stamp
    new_text = show(branch, CATALOG_REL, cwd)

    def items(text):
        try:
            return {x["id"]: x for x in json.loads(text)["items"]}
        except (TypeError, ValueError, KeyError):
            return None
    old, new = items(old_text), items(new_text) if new_text is not None else None
    if old is None or new is None:
        return [f"não consegui ler {CATALOG_REL} no ramo {branch} ou no ponto de onde ele saiu: o carimbo editorial NÃO foi conferido; "
                f"não comecei o merge"], 2
    changed = sorted(i for i, it in new.items() if i in old and it.get("pattern_digest") != old[i].get("pattern_digest")
                     and it.get("version") == old[i].get("version"))
    if not changed:
        return [], 0
    bodies = git(["log", "--format=%B", f"{base}..{branch}"], cwd=cwd, check=False).stdout
    stamped = {m.group(1) for m in EDITORIAL_STAMP.finditer(bodies)}
    missing = [i for i in changed if i not in stamped]
    if not missing:
        return [], 0
    return [f"o ramo {branch} muda o pattern_digest de {', '.join(missing)} no catálogo canônico sem subir a versão, e nenhum commit dele "
            f"tem o carimbo do humano; não comecei o merge:"] \
        + [f"  - {i}: suba a versão do item e escreva a nota da cadeia, ou o MJRP carimba um commit do ramo com "
           f"`Catalog-editorial: {i} — <motivo>` (só ele o escreve)" for i in missing], 1


def copy_retype_gate(branch, cwd=None):
    """F208 (UAT-463 P2-D): an existing row of `uat.md` turned into `copy` is refused on a direct commit to `main` (copy_change_check.py), and a
    branch carried it in through the train: the merge is not judged by the pre-commit. The same rule, on the branch against where it forked,
    BEFORE the merge starts. Returns (lines, code): 0 lets the merge go, 1 refuses it, 2 could not judge."""
    r = git(["merge-base", "HEAD", branch], cwd=cwd, check=False)
    base = r.stdout.strip() if r.returncode == 0 else ""
    if not base:
        return [], 0
    d = git(["-c", "core.quotePath=false", "diff", "--name-only", "--no-renames", base, branch], cwd=cwd, check=False)
    uats = [p for p in d.stdout.splitlines() if re.search(r"(?:^|/)docs/specs/uat\.md$", p)]
    if not uats:
        return [], 0
    try:
        import copy_change_check as ccc
    except ImportError:
        return [f"o ramo {branch} mexe em {', '.join(uats)} e copy_change_check.py não está neste repositório: a troca de tipo para `copy` NÃO foi "
                f"conferida; não comecei o merge"], 2
    retyped = []
    try:
        for rel in uats:
            proj = rel[: -len("docs/specs/uat.md")]
            retyped += ccc.changed_rows(show(base, rel, cwd), show(branch, rel, cwd), ccc.copy_values(toplevel(cwd), proj))[2]
    except ccc.NotEvaluable as e:
        return [f"a troca de tipo para `copy` no ramo {branch} NÃO foi conferida ({e}); não comecei o merge"], 2
    if not retyped:
        return [], 0
    return [f"o ramo {branch} troca para `copy` o tipo de uma linha que já existe ({', '.join(retyped)}); não comecei o merge. Só uma linha nova "
            f"nasce `copy`, porque isso troca o tipo e a trilha da issue ({ccc.RULE}). Devolva o ramo à sessão dele, com o tipo de antes"], 1


# F307 (UAT-619): the kernel's own selftests. F292 and F293 entered `main` with their rechecks in `pass` and left three of them red (`_boot_selftest`,
# `new_project_selftest`, `conformance_check_selftest`): nobody ran the kernel's selftests whole. A branch that touches `mjrp-scripts/` (or the hooks'
# wiring in `.claude/settings.json`) is judged by them, run on the branch's own tree, before the merge starts.
KERNEL_SELFTESTS = ("_boot_selftest.py", "new_project_selftest.py", "conformance_check_selftest.py")
KERNEL_SELFTEST_TIMEOUT = 900      # F311 (UAT-627): counts the RUN only; the wait for the machine's turn has its own ceiling below
KERNEL_SELFTEST_WAIT = 3600        # ceiling of the wait for the heavy-suite turn (`machine_load.py`); `MJRP_KERNEL_SELFTEST_WAIT` overrides it (tests)


def kernel_selftests_gate(branch, cwd=None, timeout=KERNEL_SELFTEST_TIMEOUT):
    """Runs `KERNEL_SELFTESTS` (the ones the branch's tree has) in a throwaway worktree of `branch` when the branch changed `mjrp-scripts/` or
    `.claude/settings.json` against where it forked. Red: (lines, 1), the merge does not start. A run that cannot finish (timeout, no worktree):
    (lines, 2) - «not checked» is no approval. Untouched kernel: ([], 0). The worktree is the gate's own and goes at the end."""
    r = git(["merge-base", "HEAD", branch], cwd=cwd, check=False)
    base = r.stdout.strip() if r.returncode == 0 else ""
    if not base:
        return [], 0
    d = git(["-c", "core.quotePath=false", "diff", "--name-only", "--no-renames", base, branch], cwd=cwd, check=False)
    if not any(p.startswith("mjrp-scripts/") or p == ".claude/settings.json" for p in d.stdout.splitlines()):
        return [], 0
    # F311 (UAT-627): the selftests are a heavy suite: take the turn (`machine_load.heavy`) BEFORE the clock of `timeout` starts. On a busy machine the
    # gate used to run without queueing and gave up with «passou de 900 s». A wait that runs out is «not checked» (exit 2), never an approval.
    wait = float(os.environ.get("MJRP_KERNEL_SELFTEST_WAIT") or KERNEL_SELFTEST_WAIT)
    try:
        with machine_load.heavy("kernel-selftests", f"merge_train kernel_selftests_gate {branch}", wait=wait):
            return _run_kernel_selftests(branch, cwd, timeout)
    except TimeoutError as e:
        return [f"o ramo {branch} mexe no kernel e a máquina não liberou a vez dos autotestes ({e}): NÃO foi conferido; não comecei o merge. Tente de novo quando a fila andar"], 2


def _run_kernel_selftests(branch, cwd, timeout):
    parent = tempfile.mkdtemp(prefix="cc-kernel-selftests-")
    wt = os.path.join(parent, "tree")
    try:
        made = git(["worktree", "add", "--detach", "-q", wt, branch], cwd=cwd, check=False)
        if made.returncode != 0:
            return [f"o ramo {branch} mexe no kernel e não consegui abrir uma cópia dele para rodar os autotestes ({(made.stderr or made.stdout).strip()[:200]}); "
                    f"não comecei o merge"], 2
        red = []
        for name in KERNEL_SELFTESTS:
            script = os.path.join(wt, "mjrp-scripts", name)
            if not os.path.isfile(script):
                # absent in the branch: fine only if `main` does not have it either (a child without the whole kernel); a branch that deleted or
                # moved the selftest is the way to dodge the gate, so it is red (recheck P1-1/P1-2)
                if git(["cat-file", "-e", f"HEAD:mjrp-scripts/{name}"], cwd=cwd, check=False).returncode == 0:
                    red.append(f"  {name} existe na main e não existe no ramo (apagado ou movido): o autoteste do kernel não sai do caminho do merge")
                continue
            try:
                run = subprocess.run([sys.executable, script], cwd=wt, capture_output=True, text=True, timeout=timeout)
            except subprocess.TimeoutExpired:
                return [f"o autoteste do kernel {name} passou de {timeout} s no ramo {branch}: NÃO foi conferido; não comecei o merge"], 2
            except Exception as e:   # noqa: BLE001 - «not checked» is exit 2, never a crash that reads as a refusal
                return [f"o autoteste do kernel {name} não pôde rodar no ramo {branch} ({type(e).__name__}: {str(e)[:120]}): NÃO foi conferido; não comecei o merge"], 2
            if run.returncode != 0:
                tail = [ln for ln in (run.stdout + run.stderr).splitlines() if "FAIL" in ln or "Traceback" in ln or "Error" in ln][:3]
                red.append(f"  {name} saiu {run.returncode}" + "".join(f"\n    {ln[:200]}" for ln in tail))
        if red:
            return ([f"o ramo {branch} mexe no kernel e deixa autotestes do kernel vermelhos; não comecei o merge. Conserte no ramo (UAT-619):"] + red), 1
        return [], 0
    finally:
        git(["worktree", "remove", "--force", wt], cwd=cwd, check=False)
        try:
            os.rmdir(parent)
        except OSError:
            pass


def mark_end_of_train(cwd=None):
    """F324 (A9 of the UAT-630 analysis): the Control Center service waits for the code to be quiet before it restarts; the end of a train
    is the quiet it can trust, so the train leaves the mark (`restart-now`, in the service's home) that makes it restart once, at once.
    Only in the harness checkout (the one with the app) and only where the service's home exists; never raises."""
    try:
        top = Path(toplevel(cwd))
        home = Path(os.environ.get("CC_HOME") or Path.home() / ".mjrp" / "control-center")
        if (top / "apps" / "control-center" / "pyproject.toml").exists() and home.is_dir():
            (home / "restart-now").touch()
            return ["  fim do trem: o serviço do Control Center pode reiniciar já (marca `restart-now`)"]
    except Exception:  # noqa: BLE001 - the merge stays made; the service restarts by itself once the code is quiet
        pass
    return []


def end_of_train_cleanup(cwd=None, branch_to_watch="main"):
    """The train ends when a merge lands on `main` (F120, UAT-401): the owner of the worktrees (`clean-worktrees --apply`) runs by itself, so
    the merged ones do not wait for someone to remember. On any other branch (the integration branch, mid-train) nothing happens: what that
    branch took in is not in `main` yet, so no worktree of it would be class 3. Only what classifies as derived goes (`_safe.discard`); the
    others stay with their reason. Never raises: the merge already happened, a failed cleanup is a line, not a failure of the merge."""
    head = git(["rev-parse", "--abbrev-ref", "HEAD"], cwd=cwd, check=False)
    if head.returncode != 0 or head.stdout.strip() != branch_to_watch:
        return []
    try:
        cleaned, failures = clean_worktrees(cwd=cwd, apply=True)
    except Exception as e:                                         # noqa: BLE001 - the merge stays made whatever the cleanup does
        return mark_end_of_train(cwd) + [f"  fim do trem: a limpeza dos worktrees não rodou ({type(e).__name__}: {e}); rode `clean-worktrees --apply`"]
    out = mark_end_of_train(cwd) + [f"  fim do trem (limpeza dos worktrees): {x}" for x in cleaned]
    if failures:
        out.append(f"  fim do trem: {failures} worktree(s) não saíram; rode `clean-worktrees --apply` e veja o motivo")
    return out


def built_screen_check(cwd=None, dist=DIST_PATH):
    """F57: a merge that went in clean must not bring the build back into git. A branch older than F57 conflicts on the build
    (modify/delete) whenever it rebuilt it; this catches the rest - files the merge added by itself - since an automatic merge commit
    does not run the pre-commit guard. Returns the findings."""
    def tracked(ref):
        return _names(git(["ls-tree", "-r", "-z", "--name-only", ref, "--", dist], cwd=toplevel(cwd), check=False).stdout)
    now = tracked("HEAD")
    if not now or tracked("HEAD^1"):
        return []
    return [f"{dist}: o merge trouxe {len(now)} arquivo(s) da tela compilada de volta ao git (CC-ADR-0027 § 1); "
            f"tire-os num commit seguinte: `git rm -r -q --cached {dist}`, com a linha no log"]


def _timed_out_merge(branch, head_before, cwd=None):
    """The `git merge` passed MERGE_TIMEOUT (UAT-490): undo what it left, and say what happened. The merge may have committed in the
    last second (HEAD moved): then it went in and is said so. Otherwise: with a MERGE_HEAD, `merge --abort`; without one (the process
    was killed after the hook began and before the commit) `reset --merge` brings the index and the tree back to HEAD, keeping any edit
    that was not part of the merge (the preflight had checked the tree clean)."""
    why = f"passou de {MERGE_TIMEOUT} s (a conferência do portão e a espera do Touch ID, sob carga)"
    try:
        if git(["rev-parse", "HEAD"], cwd=cwd).stdout.strip() != head_before:
            return [f"o merge de {branch} {why} e mesmo assim entrou (o HEAD andou): confira com `git log -1` e rode o `uat-check`."]
        if git_path("MERGE_HEAD", cwd).exists():
            git(["merge", "--abort"], cwd=cwd, check=False)
        else:
            git(["reset", "--merge"], cwd=cwd, check=False)
        undone = (not git_path("MERGE_HEAD", cwd).exists()
                  and git(["diff", "--cached", "--quiet"], cwd=cwd, check=False).returncode == 0
                  and git(["rev-parse", "HEAD"], cwd=cwd).stdout.strip() == head_before)
    except _git.GitError:
        undone = False
    state = ("o merge foi DESFEITO sozinho: nada foi commitado e o índice voltou ao HEAD" if undone
             else "NÃO consegui desfazer o merge: veja `git status` e NÃO feche com `git commit` (o portão visual não roda nele)")
    return [f"o merge de {branch} {why}; {state}.",
            "rode de novo com a máquina mais livre; se o Touch ID não foi atendido a tempo, o que faltou foi o dedo, não o trem."]


def adr_gate(branch, cwd=None):
    """F300 (UAT-595): a branch that adds, as new, an ADR `Proposed` routed to the MJRP, or one whose number another ref holds, does not enter the
    train: the record is born on `main` first. The pre-commit guard refuses the same commit on the branch; this catches the commit made with the
    hooks off. Returns (lines, code): code 0 passes, 1 refuses, 2 could not judge (never an approval)."""
    import adr_on_main
    try:
        problems = adr_on_main.run("branch", branch, "main", cwd)
    except adr_on_main.Unevaluable as exc:
        return [f"a ADR que nasce na main não foi conferida em {branch} ({exc}); nada foi mesclado"], 2
    if problems:
        return [f"{branch} traz ADR que não pode nascer no branch; nada foi mesclado:"] + [f"  {x}" for x in problems], 1
    return [], 0


def _branch_is_fix(branch_ref, base, cwd=None):
    """True | False | None (the gate module is not here): whether every feature spec `branch_ref` changed against `base` says
    `solution_type: fix` (visual_gate.branch_fix_only, F273) - the one definition of «a bug fix» the kernel has."""
    gate = _gate_module()
    if gate is None:
        return None
    r = git(["-c", "core.quotePath=false", "diff", "--name-only", "--no-renames", f"{base}...{branch_ref}"], cwd=cwd, check=False)
    if r.returncode != 0:
        return None
    return gate.branch_fix_only(toplevel(cwd), branch_ref, set(r.stdout.splitlines()))


def waiting_fixes(cwd=None):
    """F318 (S-250): the bug fixes that went into `main` and are not on the remote yet - [(merge sha, branch name)] - or None when it cannot be told
    (no `main`, no remote ref: nothing awaits a push; the caller treats None as nothing waiting, an unreadable git as RuntimeError).
    A fix waits from its merge until `origin/<main>` contains it: the push is the MJRP's, and what the project's gate approved is one exact tip."""
    main = _main_ref(cwd)
    if main is None or git(["rev-parse", "--verify", "-q", f"refs/remotes/origin/{main}"], cwd=cwd, check=False).returncode != 0:
        return None
    r = git(["log", "--first-parent", "--merges", "--format=%H %P|%s", f"origin/{main}..{main}"], cwd=cwd, check=False)
    if r.returncode != 0:
        raise RuntimeError("git log origin/main..main")
    waiting = []
    for line in r.stdout.splitlines():
        head, _, subject = line.partition("|")
        parts = head.split()
        if len(parts) != 3:   # not a two-parent merge
            continue
        sha, first, second = parts
        verdict = _branch_is_fix(second, first, cwd)
        if verdict is None:   # «not judged» is never «not a fix»: a waiting fix must not vanish because the gate module is missing
            raise RuntimeError("a trava visual não está aqui ou o git não respondeu")
        if verdict:
            m = re.match(r"merge: (\S+)", subject)
            waiting.append((sha, m.group(1) if m else second[:8]))
    return waiting


def fix_wait_gate(branch, cwd=None):
    """F318 (S-250): while a bug fix waits for the MJRP's push, the train takes only bug fixes: a feature, a document or a feature's birth would
    move `main` and cost the approved tip another gate (15-25 min; 2026-11-20). Returns (lines, code): 0 passes (nothing waits, or `branch` is
    itself a fix), 1 refuses naming the fix it waits for, 2 could not judge (never an approval). A fix is what visual_gate calls one (F273)."""
    try:
        waiting = waiting_fixes(cwd)
    except RuntimeError as exc:
        return [f"não consegui ver se há conserto esperando o push ({exc}); nada foi mesclado"], 2
    if not waiting:
        return [], 0
    main = _main_ref(cwd) or "main"
    is_fix = _branch_is_fix(branch, main, cwd)
    if is_fix is None:
        return [f"há conserto esperando o push e não consegui julgar se {branch} é conserto (a trava visual não está aqui); nada foi mesclado"], 2
    if is_fix:
        return [], 0
    names = ", ".join(f"{b} ({s[:8]})" for s, b in waiting)
    return [f"{branch} não é conserto de bug e o conserto {names} espera o push do MJRP: a main só aceita conserto enquanto isso, "
            f"senão a aprovação da ponta pela trava do projeto se perde e ela roda de novo. {branch} espera e entra depois do push "
            f"(`git fetch` e de novo `merge_train.py merge {branch}`); o nascimento de uma feature também espera, no próprio ramo. "
            f"A válvula é do MJRP: pedir para quebrar a regra."], 1


# --------------------------------------------------------------------------------------------- the train by points (F403, UAT-719)
# The MJRP, 2026-12-12: each feature declares `complexity` (1..3, the AI's, a technical human may change it) and `criticality` (1..5, the human's
# only; 1 is the highest urgency). points = complexity x criticality picks the train; what the branch touched sets a floor the points cannot go
# under; the train run is the higher of the two. The bands are the orchestrator's, revisable by the MJRP: they live here and only here.
TRAIN_BANDS = ((5, "direct"), (10, "light"), (15, "full"))     # (highest points of the band, train); equal bands, the MJRP 2026-12-12 17:43
TRAIN_RANK = {"direct": 0, "light": 1, "full": 2}
TRAIN_NAME = {"direct": "via direta", "light": "trem leve", "full": "trem completo"}
COMPLEXITY_RANGE = (1, 3)
CRITICALITY_RANGE = (1, 5)
COMPLEXITY_DEFAULT = 3          # a spec without the field counts as high
CRITICALITY_DEFAULT = 3         # the middle of the scale, until the human gives it
COMPLEXITY_WORDS = {"low": 1, "medium": 2, "high": 3}
FLOOR_FULL_PREFIXES = ("docs/wiki/kernel/", "mjrp-scripts/migrations/")
FLOOR_FULL_FILES = ("mjrp-scripts/canonical_catalog.json", "mjrp-scripts/process_sensors.json")
FLOOR_LIGHT_FILES = ("merge_train.py", "doctor.py")
LANE_PRE_COMMIT_CHECKS = ("conflict_marker_check.py", "structure_check.py")   # the pre-commit's content checks, run over the branch's whole diff
QUICK_SUITE_DEFAULT = ("_boot_selftest.py",)                                # the light train's quick suite when the contract names none
_SPEC_PATH = re.compile(r"(?:^|/)docs/specs/features/F(\d+)-[^/]+/spec\.md$")
_BRANCH_FEATURE = re.compile(r"^(?:claude|feat|fix)/f(\d+)-", re.I)


class PointsError(ValueError):
    """A declared complexity or criticality outside its scale: the train refuses, it never guesses."""


def _fm_value(text, key):
    """The scalar of `key:` in the frontmatter of `text`, or None."""
    m = re.match(r"^---\n(.*?)\n---", text or "", re.S)
    if not m:
        return None
    v = re.search(rf"^{re.escape(key)}:[ \t]*(.*?)[ \t]*$", m.group(1), re.M)
    if not v:
        return None
    raw = re.sub(r"\s+#.*$", "", v.group(1)).strip().strip("\"'").strip()
    return raw or None


def parse_scale(value, key, low, high, words=None):
    """int in [low, high] from a frontmatter value; None when absent. Raises PointsError out of the scale."""
    if value is None:
        return None
    s = str(value).strip().lower()
    if words and s in words:
        return words[s]
    if not re.fullmatch(r"\d+", s) or not low <= int(s) <= high:
        raise PointsError(f"`{key}: {value}` fora da escala ({low} a {high}" + (", ou " + "/".join(words) if words else "") + ")")
    return int(s)


def band_of(points):
    for top, train in TRAIN_BANDS:
        if points <= top:
            return train
    return TRAIN_BANDS[-1][1]


def floor_of(changed, n_features):
    """(train, why): what the branch touched says the least train it may take."""
    # the MJRP 2026-12-12: the kernel that travels, the catalog, a migration note and a data contract are a floor of the LIGHT train; the only
    # floor of the full train is a branch that joins several features (the full train is otherwise reached by points)
    kernel = [p for p in changed if p.startswith(FLOOR_FULL_PREFIXES) or p in FLOOR_FULL_FILES
              or p.endswith("data-model.md") or p.endswith(".schema.json")]
    if n_features > 1:
        return "full", f"o branch junta {n_features} features"
    if kernel:
        return "light", f"toca o kernel que viaja, o catálogo ou um contrato de dados ({kernel[0]}" + (f" e mais {len(kernel) - 1}" if len(kernel) > 1 else "") + ")"
    light = [p for p in changed if p.startswith("mjrp-scripts/hooks/") or p == ".claude/settings.json"
             or os.path.basename(p).endswith("_check.py") or os.path.basename(p) in FLOOR_LIGHT_FILES]
    if light:
        return "light", f"toca uma trava, um hook ou um sensor ({light[0]}" + (f" e mais {len(light) - 1}" if len(light) > 1 else "") + ")"
    return "direct", "não toca trava, hook, sensor nem kernel"


def _changed_since_fork(branch, cwd=None):
    """(base, [paths]) the branch changed since it forked from HEAD; base '' when there is no common ancestor."""
    r = git(["merge-base", "HEAD", branch], cwd=cwd, check=False)
    base = r.stdout.strip() if r.returncode == 0 else ""
    if not base:
        return "", []
    d = git(["-c", "core.quotePath=false", "diff", "--name-only", "--no-renames", base, branch], cwd=cwd, check=False)
    return base, [p for p in d.stdout.splitlines() if p]


def branch_feature_specs(branch, changed, cwd=None):
    """{feature number: spec text}: the specs the branch changes (read at its tip) and, since with the single writer a branch does not touch
    feature folders, the spec on HEAD (`main`) of the feature its name carries (`fix/f403-...`)."""
    specs = {}
    for p in changed:
        m = _SPEC_PATH.search(p)
        if m:
            r = git(["show", f"{branch}:{p}"], cwd=cwd, check=False)
            if r.returncode == 0:
                specs[int(m.group(1))] = r.stdout
    m = _BRANCH_FEATURE.match(branch)
    if m and int(m.group(1)) not in specs:
        num = int(m.group(1))
        tree = git(["-c", "core.quotePath=false", "ls-tree", "-r", "--name-only", "HEAD"], cwd=cwd, check=False).stdout.splitlines()
        for p in sorted(tree):
            sm = _SPEC_PATH.search(p)
            if sm and int(sm.group(1)) == num:
                specs[num] = show("HEAD", p, cwd) or ""
                break
        else:
            specs[num] = ""          # named by the branch, no spec found: it counts with the defaults
    return specs


def declared_points(specs):
    """(complexity, cx_default, criticality, cr_default, points, feature) of the feature with the most points; defaults when there is none.
    Raises PointsError on a value out of its scale."""
    best = None
    for num, text in sorted(specs.items()):
        cx = parse_scale(_fm_value(text, "complexity"), "complexity", *COMPLEXITY_RANGE, words=COMPLEXITY_WORDS)
        cr = parse_scale(_fm_value(text, "criticality"), "criticality", *CRITICALITY_RANGE)
        row = (cx or COMPLEXITY_DEFAULT, cx is None, cr or CRITICALITY_DEFAULT, cr is None)
        row = row + ((row[0] * row[2]), f"F{num:02d}")
        if best is None or row[4] > best[4]:
            best = row
    if best is None:
        return COMPLEXITY_DEFAULT, True, CRITICALITY_DEFAULT, True, COMPLEXITY_DEFAULT * CRITICALITY_DEFAULT, None
    return best


def choose_train(branch, cwd=None):
    """(lines, train, code): the train the branch takes, and why. code 1 when a declared value is out of its scale (nothing merged)."""
    base, changed = _changed_since_fork(branch, cwd)
    if not base:
        return [f"trem de {branch}: sem ancestral comum com a main; roda o trem completo"], "full", 0
    specs = branch_feature_specs(branch, changed, cwd)
    try:
        cx, cx_def, cr, cr_def, points, feat = declared_points(specs)
    except PointsError as exc:
        return [f"{branch}: {exc}; nada foi mesclado. Corrija o valor na spec (a complexidade é da IA, a criticidade só do humano)"], None, 1
    band = band_of(points)
    floor, floor_why = floor_of(changed, len(specs))
    train = floor if TRAIN_RANK[floor] > TRAIN_RANK[band] else band
    who = f"{feat}: " if feat else "nenhuma feature no branch: "
    why = "os pontos" if train == band else "o piso da máquina"
    return [f"trem de {branch}: {who}complexidade {cx}{' (padrão: sem o campo)' if cx_def else ''} × criticidade {cr}"
            f"{' (padrão: o humano não deu)' if cr_def else ''} = {points} pontos -> {TRAIN_NAME[band]}; piso da máquina: "
            f"{TRAIN_NAME[floor]} ({floor_why}); roda o {TRAIN_NAME[train]} (decide {why})"], train, 0


def touched_selftests(changed, tree):
    """The selftests of the pieces the branch touched, that exist in `tree`: a changed `*_selftest.py`, or the `<stem>_selftest.py` beside a
    changed script (or in `mjrp-scripts/` for a hook's)."""
    out = []
    for p in changed:
        if not p.endswith(".py"):
            continue
        folder, name = os.path.split(p)
        stem = name[:-3]
        cands = [p] if stem.endswith("_selftest") else [os.path.join(folder, f"{stem}_selftest.py"), f"mjrp-scripts/{stem}_selftest.py"]
        for c in cands:
            if os.path.isfile(os.path.join(tree, c)) and c not in out:
                out.append(c)
                break
    return out


def quick_suite(tree):
    """The project's quick suite: `merge_train: quick_suite: [...]` in the contract (script names under `mjrp-scripts/`), else the default."""
    names = list(QUICK_SUITE_DEFAULT)
    contract = os.path.join(tree, ".mjrp-project.yml")
    if os.path.isfile(contract):
        try:
            import _contract
            cfg = ((_contract.read_yaml(Path(contract).read_text(encoding="utf-8")) or {}).get("mjrp_harness") or {}).get("merge_train") or {}
            if isinstance(cfg.get("quick_suite"), list):
                names = [str(x) for x in cfg["quick_suite"]]
        except Exception:  # noqa: BLE001 - an unreadable contract keeps the default; the doctor judges the contract
            pass
    return [f"mjrp-scripts/{n}" for n in names if os.path.isfile(os.path.join(tree, "mjrp-scripts", n))]


def lane_checks_gate(branch, train, cwd=None, timeout=KERNEL_SELFTEST_TIMEOUT):
    """The verification of the direct lane and of the light train, in a throwaway worktree whose tree is the branch's and whose index holds the
    branch's whole diff against the fork (so the pre-commit's `--staged` checks see all of it): the selftests of the pieces touched, the pre-commit
    content checks and - light train - the project's quick suite. The direct lane does not enter the heavy-suite queue; the light train does.
    Returns (lines, code): 0 green, 1 red (the merge does not start), 2 not checked (never an approval)."""
    base, changed = _changed_since_fork(branch, cwd)
    if train == "light":
        wait = float(os.environ.get("MJRP_KERNEL_SELFTEST_WAIT") or KERNEL_SELFTEST_WAIT)
        try:
            with machine_load.heavy("light-train", f"merge_train light train {branch}", wait=wait):
                return _run_lane_checks(branch, train, base, changed, cwd, timeout)
        except TimeoutError as e:
            return [f"a máquina não liberou a vez do trem leve de {branch} ({e}): NÃO foi conferido; não comecei o merge"], 2
    return _run_lane_checks(branch, train, base, changed, cwd, timeout)


def _light_kernel_checks(changed, wt):
    """The cheap extra checks the light train runs for a branch that touches the catalog, a migration, a conformance piece or the kernel's
    wiki pages: the digest gate, the catalog check and the kernel-history shape check. Never the long selftests nor the doctor."""
    sc = os.path.join(wt, "mjrp-scripts")
    out = []
    conf = os.path.join(sc, "conformance_check.py")
    catalog = [p for p in changed if p in ("mjrp-scripts/canonical_catalog.json",) or p.startswith("mjrp-scripts/migrations/")
               or os.path.basename(p).startswith("conformance_check")]
    if catalog:
        if os.path.isfile(conf):
            out.append(("conformance_check.py --digest-gate", [sys.executable, conf, wt, "--digest-gate"]))
        if os.path.isfile(os.path.join(sc, "gen_catalog.py")):
            out.append(("gen_catalog.py --check", [sys.executable, os.path.join(sc, "gen_catalog.py"), "--check"]))
    if any(p.startswith("docs/wiki/kernel/") for p in changed) and os.path.isfile(os.path.join(sc, "new_project_kernel.py")):
        code = ("import sys; sys.dont_write_bytecode = True; sys.path.insert(0, sys.argv[1]); import new_project_kernel as n; "
                "bad = n.kernel_history_problems(); [print('  FAIL', pg, msg) for pg, msg in bad]; sys.exit(1 if bad else 0)")
        out.append(("kernel_history_problems", [sys.executable, "-c", code, sc]))
    return out


def _run_lane_checks(branch, train, base, changed, cwd, timeout):
    parent = tempfile.mkdtemp(prefix="cc-lane-checks-")
    wt = os.path.join(parent, "tree")
    try:
        made = git(["worktree", "add", "--detach", "-q", wt, branch], cwd=cwd, check=False)
        if made.returncode != 0:
            return [f"não consegui abrir uma cópia de {branch} para a verificação do {TRAIN_NAME[train]} "
                    f"({(made.stderr or made.stdout).strip()[:200]}); não comecei o merge"], 2
        if base:
            git(["reset", "-q", "--soft", base], cwd=wt, check=False)
        # a selftest the branch deleted or moved, or a quick-suite script it took away, that HEAD (`main`) still has: red, never skipped (the
        # way to dodge the gate, as in the kernel's - UAT-619 recheck P1-1/P1-2)
        gone = sorted({p for p in changed if p.endswith("_selftest.py") and not os.path.isfile(os.path.join(wt, p))}
                      | ({f"mjrp-scripts/{n}" for n in QUICK_SUITE_DEFAULT} if train == "light" else set()))
        dodged = [p for p in gone if not os.path.isfile(os.path.join(wt, p))
                  and git(["cat-file", "-e", f"HEAD:{p}"], cwd=cwd, check=False).returncode == 0]
        if dodged:
            return [f"o {TRAIN_NAME[train]} de {branch} ficou vermelho; não comecei o merge:"] + [
                f"  {p} existe na main e não existe no branch (apagado ou movido): o autoteste não sai do caminho do merge" for p in dodged], 1
        runs = [(p, [sys.executable, os.path.join(wt, p)]) for p in touched_selftests(changed, wt)]
        runs += [(c, [sys.executable, os.path.join(wt, "mjrp-scripts", c), wt, "--staged"]) for c in LANE_PRE_COMMIT_CHECKS
                 if os.path.isfile(os.path.join(wt, "mjrp-scripts", c))]
        if train == "light":
            runs += [(p, [sys.executable, os.path.join(wt, p)]) for p in quick_suite(wt) if p not in [r[0] for r in runs]]
        if train == "light":
            runs += _light_kernel_checks(changed, wt)
        env = {**os.environ, "PYTHONDONTWRITEBYTECODE": "1"}
        red, ran = [], []
        for label, argv in runs:
            try:
                run = subprocess.run(argv, cwd=wt, capture_output=True, text=True, timeout=timeout, env=env)
            except subprocess.TimeoutExpired:
                return [f"{label} passou de {timeout} s no {TRAIN_NAME[train]} de {branch}: NÃO foi conferido; não comecei o merge"], 2
            except Exception as e:  # noqa: BLE001 - «not checked» is exit 2, never a crash that reads as a refusal
                return [f"{label} não pôde rodar no {TRAIN_NAME[train]} de {branch} ({type(e).__name__}: {str(e)[:120]}): NÃO foi conferido"], 2
            ran.append(label)
            if run.returncode == 1:
                tail = [ln for ln in (run.stdout + run.stderr).splitlines() if "FAIL" in ln or "Traceback" in ln or "Error" in ln][:3]
                red.append(f"  {label} saiu 1" + "".join(f"\n    {ln[:200]}" for ln in tail))
            elif run.returncode != 0:
                return [f"{label} saiu {run.returncode} no {TRAIN_NAME[train]} de {branch} (não avaliável): NÃO foi conferido; não comecei o merge"], 2
        if red:
            return [f"o {TRAIN_NAME[train]} de {branch} ficou vermelho; não comecei o merge. Conserte no branch:"] + red, 1
        return [f"  {TRAIN_NAME[train]}: rodou {', '.join(ran) if ran else 'nada a rodar (nenhuma peça com autoteste)'}; sem o doctor e sem os autotestes do kernel"], 0
    finally:
        git(["worktree", "remove", "--force", wt], cwd=cwd, check=False)
        try:
            os.rmdir(parent)
        except OSError:
            pass


def daily_verify_push_gate(cwd=None):
    """(lines, code) of the daily full verification of `main` (main_daily_verify.py): 1 while it is red - the push is not asked for."""
    try:
        import main_daily_verify
    except ImportError:
        return [], 0
    return main_daily_verify.push_gate(toplevel(cwd))


def train_merge(branch, message=None, cwd=None, remote=True):
    """One call per branch: `preflight` (an open merge, a lock, a dirty daily-checks stop it), `git merge --no-ff`, and - when the
    merge went in - the ids check. On a conflict the merge stays open and the output says what resolves each file. Returns (lines, code).
    The merge commits by itself, so the `pre-merge-commit` hook (the visual recheck gate) runs as in any `git merge`."""
    found = preflight(cwd)
    if found:
        return ["preflight não está limpo, não comecei o merge:"] + [f"  {x}" for x in found], 1
    if git(["rev-parse", "--verify", "-q", f"{branch}^{{commit}}"], cwd=cwd, check=False).returncode != 0:
        return [f"o ramo '{branch}' não existe"], 2
    waited, code = fix_wait_gate(branch, cwd)   # F318: first, before any gate spends time on a branch that cannot enter now
    if code:
        return waited, code
    chosen, train, code = choose_train(branch, cwd)   # F403: the train of the branch's points, never under the machine's floor
    if code:
        return chosen, code
    notes, code = retro_gate(branch, cwd)
    if code:
        return chosen + notes, code
    notes = chosen + notes
    gates = (catalog_gate, copy_retype_gate, adr_gate) + ((kernel_selftests_gate,) if train == "full" else ())
    for gate in gates:
        refused, code = gate(branch, cwd)
        if code:
            return chosen + refused, code
    if train != "full":
        checked, code = lane_checks_gate(branch, train, cwd)
        if code:
            return chosen + checked, code
        notes += checked
    if remote:   # F263: the train opens the iPhone's request itself, for a tip that already has `main` in it
        stopped, code = approve_branch(branch, cwd, explicit=False)
        if code is not None and code != 0:
            return ["o merge de " + branch + " espera a aprovação do MJRP no iPhone; nada foi mesclado:"] + [f"  {x}" for x in stopped], code
        notes += stopped
    head_before = git(["rev-parse", "HEAD"], cwd=cwd).stdout.strip()
    try:
        r = git(["merge", "--no-ff", "-m", message or f"merge: {branch}", branch], cwd=cwd, check=False, timeout=MERGE_TIMEOUT)
    except _git.GitTimeout:
        return _timed_out_merge(branch, head_before, cwd), 1
    said = (r.stdout + r.stderr).strip().splitlines()
    if r.returncode == 0:
        head = git(["rev-parse", "--short", "HEAD"], cwd=cwd).stdout.strip()
        lines = [f"merge de {branch} feito ({head})"] + notes
        chk, findings = uat_check(cwd=cwd)
        built = built_screen_check(cwd)
        lines += [f"  uat-check: {x}" for x in chk] + [f"  ACUSA {x}" for x in findings + built]
        lines += [f"  -> {x}" for x in uat_advice(findings)]
        try:  # F275: the merge is the passage to «Pronto para UAT» (or «Encerrado»), recorded at once; it never undoes the merge
            import board_move
            lines += [f"  {x}" for x in board_move.on_merged(cwd or ".", branch)]
        except Exception as exc:  # noqa: BLE001
            lines.append(f"  o board não registrou o merge ({type(exc).__name__}: {exc})")
        try:  # F290 (UAT-600): the fast lane leaves the `Done` for after the merge; the feature still open is listed, and stays on the orchestrator's list
            from session_close import merged_feature_pending
            lines += merged_feature_pending(cwd or ".", branch)
        except Exception as exc:  # noqa: BLE001
            lines.append(f"  a pendência da feature mesclada não foi conferida ({type(exc).__name__}: {exc})")
        lines += end_of_train_cleanup(cwd)
        held, _ = daily_verify_push_gate(cwd)   # F403: a red daily verification of main holds the push request, never the merge
        lines += [f"  PUSH ESPERA: {x}" for x in held]
        return lines, 1 if findings or built else 0
    unmerged = unmerged_paths(cwd)
    if unmerged:
        return [f"conflito ao mesclar {branch}: {len(unmerged)} caminho(s). O merge ficou ABERTO; resolva e depois `git commit` (com a mensagem do merge):"] \
            + _conflict_plan(unmerged, branch, cwd=cwd) + ["depois do commit: `python3 mjrp-scripts/merge_train.py uat-check`"], 1
    if git_path("MERGE_HEAD", cwd).exists():
        # A hook (the visual recheck gate) refused the commit of a merge that git had already prepared. Leaving it open would put the
        # gate-skipping `git commit` one command away - `pre-merge-commit` does not run on it (harness-kaizen 2026-10-25 22:31). Nothing
        # was resolved by hand yet, so the merge goes back; the way through is the gate's own (the judge's report), never a bypass.
        ab = git(["merge", "--abort"], cwd=cwd, check=False)
        state = ("o merge foi ABORTADO (nada foi perdido)" if ab.returncode == 0 and not git_path("MERGE_HEAD", cwd).exists()
                 else "NÃO consegui abortar o merge (`git merge --abort` falhou): veja `git status` e NÃO feche com `git commit`")
        return [f"um hook recusou o merge de {branch}; {state}. Saída do git:"] + [f"  {x}" for x in said[-15:]] \
            + ["não feche esse merge com `git commit`: o portão visual não roda nele. O caminho é o do portão (a reconferência visual, o "
               "relatório do juiz do lote); um P0 só o MJRP libera."], 1
    return [f"o git recusou o merge de {branch}:"] + [f"  {x}" for x in said[-15:]], 1


# --------------------------------------------------------------------------------------------- approve (F263, UAT-510)

MAIN_NAMES = ("main", "master")                          # the line a branch brings: `main`, or `master` where a child still has it
WAIT_HINT = 30                                           # minutes the `wait` of the remote approval holds (remote_approval.py WAIT_SECONDS)


def _main_ref(cwd=None):
    for name in MAIN_NAMES:
        if git(["rev-parse", "--verify", "-q", f"refs/heads/{name}"], cwd=cwd, check=False).returncode == 0:
            return name
    return None


def _worktree_of(branch, cwd=None):
    """The worktree where `branch` is checked out, or None (git allows a branch in one worktree only)."""
    out = git(["worktree", "list", "--porcelain"], cwd=cwd, check=False).stdout
    here = None
    for line in out.splitlines():
        if line.startswith("worktree "):
            here = line[len("worktree "):]
        elif line.startswith("branch ") and line[len("branch "):] == f"refs/heads/{branch}":
            return here
    return None


def prepare_branch(branch, cwd=None):
    """F263 (UAT-510): brings `main` into `branch`, so that the tip an approval is asked for is the tip that will go in. Returns (lines, code):
    0 the branch has `main` now (or had it), 1 it cannot be prepared: a dirty or half-merged worktree, or `main` conflicts with it. Nothing is left
    half done: a conflict is aborted. Where a worktree holds the branch the merge runs there, through git and its hooks, as the session's own would;
    with no worktree it is done by git's plumbing (a tree git merges with no conflict, a commit with the two parents, the ref moved from the old
    tip), never over `main`."""
    base = _main_ref(cwd)
    if base is None:
        return [f"o repositório não tem `main` nem `master`: não há o que trazer ao ramo {branch}"], 1
    if branch == base:
        return [f"{branch} é a própria linha principal: não se prepara"], 1
    if git(["merge-base", "--is-ancestor", base, branch], cwd=cwd, check=False).returncode == 0:
        return [f"o ramo {branch} já traz a {base}: nada a preparar"], 0
    old = git(["rev-parse", branch], cwd=cwd).stdout.strip()
    message = f"merge: {base} no ramo {branch} (o trem prepara a ponta antes do pedido de aprovação, F263)"
    wt = _worktree_of(branch, cwd)
    if wt is not None:
        try:
            dirty = git(["status", "--porcelain"], cwd=wt, check=False).stdout.strip()
        except _git.GitError:   # the folder is gone (a worktree removed by hand): nothing can be merged there
            return [f"o worktree de {branch} ({wt}) não está mais no disco: `git worktree prune` e rode de novo; não trouxe a {base}"], 1
        if dirty:
            return [f"o worktree de {branch} ({wt}) tem edição sem commit: a sessão dele ainda trabalha ou não fechou (rastro que uma ferramenta reescreveu: "
                    f"`python3 mjrp-scripts/_safe.py restore <arquivo>`); não trouxe a {base}"], 1
        if git_path("MERGE_HEAD", wt).exists():
            return [f"o worktree de {branch} ({wt}) está no meio de um merge: termine ou aborte, e rode de novo"], 1
        try:
            r = git(["merge", "--no-edit", "-m", message, base], cwd=wt, check=False, timeout=MERGE_TIMEOUT)
        except _git.GitTimeout:
            r = None
        if r is None or r.returncode != 0:
            said = (r.stdout + r.stderr).strip().splitlines()[-8:] if r is not None else ["o git não respondeu a tempo"]
            conflicted = unmerged_paths(wt) if r is not None else []
            if git_path("MERGE_HEAD", wt).exists():
                git(["merge", "--abort"], cwd=wt, check=False)
            if conflicted:
                return [f"a {base} conflita com {branch} em {len(conflicted)} caminho(s); desfiz o merge, o ramo ficou como estava:"] \
                    + [f"  {x}" for x in conflicted[:12]] \
                    + [f"  -> traga a {base} no worktree do ramo ({wt}) como em reference/conflicts.md, commite lá e rode `approve {branch}` de novo"], 1
            return [f"não consegui trazer a {base} para {branch}; o git disse:"] + [f"  {x}" for x in said], 1
    else:
        made = git(["merge-tree", "--write-tree", "--no-messages", branch, base], cwd=cwd, check=False)
        lines = made.stdout.strip().splitlines()
        if made.returncode != 0 or not lines:
            return [f"a {base} conflita com {branch} (ou o git não conseguiu juntar): {branch} não está em nenhum worktree, então a conta é do integrador:",
                    f"  -> `git worktree add <pasta> {branch}`, `git merge {base}` lá, resolva e commite; depois `approve {branch}` de novo"], 1
        new = git(["commit-tree", lines[0], "-p", branch, "-p", base, "-m", message], cwd=cwd).stdout.strip()
        if git(["update-ref", f"refs/heads/{branch}", new, old], cwd=cwd, check=False).returncode != 0:
            return [f"o ramo {branch} andou enquanto eu o preparava; rode `approve {branch}` de novo"], 1
    tip = git(["rev-parse", branch], cwd=cwd).stdout.strip()
    return [f"a {base} entrou no ramo {branch}: a ponta passou de {old[:8]} para {tip[:8]}"], 0


def _gate_module():
    try:
        import visual_gate
        return visual_gate
    except ImportError:
        return None


def _remote_module(top):
    """The harness's `remote_approval.py` as a module (a child runs the harness's copy, as the gate's own command does), or None."""
    import importlib.util
    here = Path(__file__).resolve().parent / "remote_approval.py"
    path = here if here.is_file() else None
    if path is None:
        try:
            import _passkey
            path = _passkey.harness_path() / "mjrp-scripts" / "remote_approval.py"
        except ImportError:
            return None
    if not path.is_file():
        return None
    try:
        spec = importlib.util.spec_from_file_location("mjrp_remote_approval", path)
        mod = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(mod)
        return mod
    except Exception:   # a copy that does not load is "not evaluable", never an approval
        return None


def needs_human_ok(branch, cwd=None):
    """(True|False|None, reason): whether merging `branch` asks for the MJRP's OK on the screen (the gate's own `human_ok` verdict, read with
    nothing asked). None when the gate is not here or cannot judge: not evaluable is never "no OK needed"."""
    gate = _gate_module()
    if gate is None:
        return None, "visual_gate.py não está neste repositório"
    base = _main_ref(cwd) or "HEAD"
    try:
        problems, _notes = gate.judge_full(toplevel(cwd), branch, base, ask=None, label_of_branch=branch)
    except Exception as e:   # noqa: BLE001 - a gate that raises did not judge
        return None, f"a trava visual não avaliou ({type(e).__name__})"
    return any(kind == "human_ok" for kind, _m in problems), ""


def _capture(fn, *args):
    import contextlib
    import io
    out, err = io.StringIO(), io.StringIO()
    with contextlib.redirect_stdout(out), contextlib.redirect_stderr(err):
        code = fn(*args)
    return code, out.getvalue().strip(), err.getvalue().strip()


def request_approval(branch, cwd=None, ra=None):
    """Opens the remote approval request of `branch`'s tip as it is NOW (the caller prepared it), after leaving without effect the unanswered
    request of an older tip of the same branch. Returns (lines, code, id): 0 open, 2 no listener or the request refused. It only runs
    `remote_approval.py`'s own `request` and `discard`: it never signs, never answers, never reads a signature."""
    top = str(toplevel(cwd))
    ra = ra or _remote_module(top)
    if ra is None:
        return ["remote_approval.py não está aqui: a aprovação de longe não pôde ser avaliada (o Touch ID segue valendo)"], 2, None
    if ra.listener() is None:
        return ["o segundo ouvinte não está no ar (a Tailscale, o `--remote-host` e o serviço são do MJRP): nenhum pedido aberto, nada mudou no ramo; "
                "o Touch ID na frente do Mac segue valendo"], 2, None
    tip = git(["rev-parse", "--verify", f"{branch}^{{commit}}"], cwd=cwd).stdout.strip()
    import argparse as _ap
    lines = []
    try:
        mine = ra._passkey.project_of(Path(top))
    except Exception:   # noqa: BLE001
        mine = None
    for old in ra.open_requests():
        if old.get("kind") == "merge" and old.get("scope") == branch and mine is not None and old.get("project") == mine and old.get("tip") != tip:
            code, said, err = _capture(ra.cmd_discard, _ap.Namespace(id=old["id"], reason="o trem preparou a ponta nova do ramo", root=top))
            lines.append(f"pedido {old['id']} da ponta {str(old.get('tip', ''))[:8]} deixado sem efeito" if code == 0
                         else f"pedido {old['id']} de uma ponta antiga não saiu ({err or said})")
    code, said, err = _capture(ra.cmd_request, _ap.Namespace(branch=branch, root=top))
    first = said.splitlines()[0].split() if said else []
    if code != 0 or len(first) < 2:
        return lines + [f"o pedido não abriu: {err or said or f'exit {code}'}"], 2, None
    return lines + [f"pedido {first[0]} aberto para a ponta {tip[:8]} de {branch}: {first[1]}"], 0, first[0]


def approval_state(branch, cwd=None):
    """'valid' | 'invalid' | 'none' | 'unavailable' for the tip of `branch` as it is now: the passkey judgement the merge's hook will make."""
    try:
        import _passkey
    except ImportError:
        return "unavailable", "_passkey.py não está aqui"
    full = git(["rev-parse", "--verify", f"{branch}^{{commit}}"], cwd=cwd).stdout.strip()
    state, why, _record, _payload = _passkey.judge_tip(toplevel(cwd), full, branch)
    return state, why


def approve_branch(branch, cwd=None, explicit=True):
    """The train's step before the merge of a branch that asks for the MJRP's OK on the screen (F263). Returns (lines, code):
    code 0 the tip is approved (or no OK is asked): the merge may go; 1 stop - a request is open (say where) or the branch cannot be prepared;
    2 not evaluable. With `explicit` False (the `merge` path) a branch needing nothing, or a listener that is down, returns code None: the
    merge goes on as it always did (the Touch ID)."""
    if git(["rev-parse", "--verify", "-q", f"{branch}^{{commit}}"], cwd=cwd, check=False).returncode != 0:
        return [f"o ramo '{branch}' não existe"], 2
    needs, why = needs_human_ok(branch, cwd)
    if needs is None:
        return ([f"a aprovação do iPhone NÃO foi avaliada ({why})"], 2) if explicit else ([f"  aprovação do iPhone: não avaliada ({why}); o merge pede o Touch ID"], None)
    if not needs:
        return ([f"{branch}: não pede o OK do MJRP na tela; nada a aprovar, o merge pode ir"], 0) if explicit else ([], None)
    state, why = approval_state(branch, cwd)
    if state == "valid":
        return ([f"{branch}: a ponta de agora já está aprovada pelo iPhone; rode o `merge` (ele gasta a assinatura)"], 0) if explicit else ([], None)
    if state == "invalid":
        return [f"{branch}: a aprovação do iPhone desta ponta foi recusada ({why}); o merge não pede o Touch ID por cima"], 1
    if state == "unavailable":   # the passkey cannot be judged here (no verifier, no list): a request nobody could check is not opened
        return ([f"{branch}: a aprovação do iPhone não pôde ser avaliada ({why})"], 2) if explicit else ([f"  aprovação do iPhone: não avaliada ({why}); o merge pede o Touch ID"], None)
    ra = _remote_module(str(toplevel(cwd)))
    if ra is None or ra.listener() is None:   # nothing is touched while no request can be opened
        lines, code, _rid = request_approval(branch, cwd, ra)
        return (lines, 2) if explicit else (["  aprovação do iPhone: " + lines[0]], None)
    prep, code = prepare_branch(branch, cwd)
    if code:
        return prep, 1
    lines, code, rid = request_approval(branch, cwd, ra)
    if code:   # the request did not open (ceiling, project, name): the branch has `main` now, and the finger at the Mac still works
        return (prep + lines, 2) if explicit else (prep + ["  aprovação do iPhone: " + lines[-1], "  o merge pede o Touch ID (`--touch-id` pula este passo de vez)"], None)
    return prep + lines + [
        f"  -> avise o MJRP, com o link, pelo meio que a sessão tem (o iPhone mostra o pedido novo quando a tela abre); "
        f"espere com `python3 mjrp-scripts/remote_approval.py wait {rid}` (até {WAIT_HINT} min por vez);",
        f"     aprovado, rode `merge_train.py merge {branch}` de novo. A ponta pedida é a de agora: um commit novo no ramo pede outro pedido."], 1


# --------------------------------------------------------------------------------------------- CLI

def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    sub = ap.add_subparsers(dest="cmd", required=True)
    p = sub.add_parser("log-union"); p.add_argument("paths", nargs="+")
    p = sub.add_parser("log-merge"); [p.add_argument(a) for a in ("base", "ours", "theirs")]
    p = sub.add_parser("uat-merge")
    p.add_argument("base", nargs="?"); p.add_argument("ours", nargs="?"); p.add_argument("theirs", nargs="?")
    p.add_argument("--git", metavar="PATH", help="read the three stages of a conflicted merge for this path")
    p.add_argument("--out"); p.add_argument("--log", help="the project's log, for the renumbering note")
    p.add_argument("--branch", default="o ramo"); p.add_argument("--no-branches", action="store_true")
    p.add_argument("--path", help="the uat.md path on main, for the reservation (default: the --git path)")
    p.add_argument("--their-ref", help="the branch being merged, to list its references to a renumbered id (--git: MERGE_HEAD)")
    p = sub.add_parser("memory-merge"); [p.add_argument(a) for a in ("base", "ours", "theirs")]
    p = sub.add_parser("next-uat-id")
    p.add_argument("--path"); p.add_argument("--reserve", action="store_true"); p.add_argument("--no-branches", action="store_true")
    p.add_argument("--json", action="store_true")
    p = sub.add_parser("next-item-id")
    p.add_argument("--kind", required=True, choices=("story", "feature", "epic")); p.add_argument("--project", default=".")
    p.add_argument("--reserve", action="store_true"); p.add_argument("--no-branches", action="store_true")
    p = sub.add_parser("next-adr-id")
    p.add_argument("--project", default="."); p.add_argument("--reserve", action="store_true"); p.add_argument("--no-branches", action="store_true")
    p = sub.add_parser("preflight"); p.add_argument("--retire-orphans", action="store_true")
    p = sub.add_parser("check-open-merge"); p.add_argument("msgfile")
    sub.add_parser("install-driver")
    p = sub.add_parser("clean-worktrees"); p.add_argument("--apply", action="store_true")
    p = sub.add_parser("merge"); p.add_argument("branch"); p.add_argument("--message", help="the merge commit's subject (default: merge: <branch>)")
    p.add_argument("--touch-id", action="store_true", help="skip the iPhone's request (F263): the merge asks for the finger at the Mac, as before")
    p = sub.add_parser("approve"); p.add_argument("branch")
    p = sub.add_parser("train-of"); p.add_argument("branch")
    sub.add_parser("push-ready")
    p = sub.add_parser("session-check"); p.add_argument("worktree"); p.add_argument("--session", help="an id the closing entry may name instead of the branch (F198), and the lease must carry")
    p.add_argument("--base", default="main", help="the integration branch (default main)")
    p = sub.add_parser("dist-resolve")
    p.add_argument("--dist", default=DIST_PATH, help=f"the build folder (default {DIST_PATH}, not versioned since F57)")
    p.add_argument("--build-cmd", help=f"the build command, run in the folder above the dist (default: ${DIST_BUILD_ENV} or `{DIST_BUILD_DEFAULT}`)")
    p.add_argument("--rebuild", action="store_true", help="build again even with no conflict in the dist (the end of the train)")
    p = sub.add_parser("uat-check")
    p.add_argument("--path", action="append", help="a uat.md to check (default: every one the merge touches)")
    p.add_argument("--no-reservations", action="store_true", help="only the repeated ids; skip the 'nobody reserved it' check")
    a = ap.parse_args(argv)

    if a.cmd == "log-union":
        left = refused = 0
        for x in a.paths:
            if not _has_markers(x) and _unmerged(x):
                print(f"RECUSADO {x}: o git a mantém em conflito, mas o arquivo não tem marcadores - o driver caiu e o arquivo "
                      f"ficou só com o nosso lado. Refaça os marcadores com `git checkout --merge -- {x}` e rode de novo.")
                refused += 1
                continue
            left += log_union_file(x)
        print(f"regiões não resolvidas: {left}")
        return 1 if left or refused else 0
    if a.cmd == "log-merge":
        try:
            rd = lambda f: Path(f).read_bytes().decode("utf-8", "surrogateescape")  # noqa: E731
            text, ok = log_merge(rd(a.base), rd(a.ours), rd(a.theirs))
            Path(a.ours).write_bytes(text.encode("utf-8", "surrogateescape"))
            return 0 if ok else 1
        except Exception as e:  # never leave OURS as the clean result of a merge that did not happen
            print(f"merge_train log-merge FALHOU ({e!r}): deixei os marcadores do git no arquivo; resolva à mão.", file=sys.stderr)
            try:
                write_conflict_markers(a.base, a.ours, a.theirs)
            except Exception as e2:
                print(f"merge_train: nem os marcadores saíram ({e2!r}); o arquivo é só o nosso lado - NÃO dê git add.",
                      file=sys.stderr)
            return 1
    if a.cmd == "uat-merge":
        if a.git:
            base, ours, theirs = (show_stage(n, a.git) for n in (1, 2, 3))
            a.out = a.out or a.git
        else:
            base, ours, theirs = (Path(x).read_text(encoding="utf-8") for x in (a.base, a.ours, a.theirs))
        upath = a.path or a.git
        free = 0
        if not a.no_branches and upath:
            try:
                free = int(next_uat_id(path=upath)[1]["highest"])
            except RuntimeError:
                free = 0
        if a.git and not (ours or theirs):
            print(f"RECUSADO {a.git}: o git não o tem em conflito (nenhum estágio 2 ou 3 no índice); nada gravado. "
                  "Já resolvido ou sem conflito: rode `uat-check`; para refazer, `git checkout --merge -- <arquivo>`.", file=sys.stderr)
            return 2
        try:
            text, rep = uat_merge(base, ours, theirs, free_start=free)
        except UatLostRows as e:
            print(f"RECUSADO {a.git or a.out or 'uat-merge'}: {e}; nada gravado e o merge segue aberto.", file=sys.stderr)
            return 2
        if a.out:
            Path(a.out).write_text(text, encoding="utf-8")
        else:
            sys.stdout.write(text)
        refs = None
        if rep["renumbered"]:
            if upath:
                reserve_ids(upath, list(rep["renumbered"].values()))
            their = a.their_ref or ("MERGE_HEAD" if a.git else None)
            if their:
                refs = added_references(list(rep["renumbered"]), "HEAD", their)
            rep["references"] = refs
            for old, lst in (refs or {}).items():
                for x in lst:
                    print(f"  ainda cita {old}: {x}", file=sys.stderr)
        print(json.dumps(rep, ensure_ascii=False), file=sys.stderr)
        if rep["renumbered"] and a.log:
            insert_log_entry(a.log, log_note_entry(rep["renumbered"], a.branch, refs))
        return 1 if rep["conflicts"] or rep["unresolved"] else 0
    if a.cmd in ("next-uat-id", "next-item-id", "next-adr-id"):
        verdict = single_writer_reserve(a)
        if verdict is not None:
            return verdict
    if a.cmd == "next-uat-id":
        uid, info = next_uat_id(path=a.path, reserve=a.reserve, branches=not a.no_branches)
        print(json.dumps({"id": uid, **info}, ensure_ascii=False) if a.json else uid)
        return 0
    if a.cmd == "next-item-id":
        print(next_item_id(a.kind, a.project, reserve=a.reserve, branches=not a.no_branches))
        return 0
    if a.cmd == "next-adr-id":
        print(next_adr_id(a.project, reserve=a.reserve, branches=not a.no_branches))
        return 0
    if a.cmd == "preflight":
        f = preflight(retire=a.retire_orphans)
        for x in f:
            print("  " + x)
        print("preflight: limpo" if not f else f"preflight: {len(f)} achado(s)")
        return 1 if f else 0
    if a.cmd == "clean-worktrees":
        lines, failures = clean_worktrees(apply=a.apply)
        for x in lines:
            print("  " + x)
        print(f"clean-worktrees: {len(lines)} worktree(s) vistos" + (f", {failures} falhou(aram)" if failures else ""))
        return 1 if failures else 0
    if a.cmd == "merge":
        lines, code = train_merge(a.branch, a.message, remote=not a.touch_id)
        print("\n".join(lines))
        return code
    if a.cmd == "train-of":
        lines, _train, code = choose_train(a.branch)
        print("\n".join(lines))
        return code
    if a.cmd == "push-ready":
        lines, code = daily_verify_push_gate()
        print("\n".join(lines) if lines else "push-ready: a verificação diária da main não está vermelha; o push pode ser pedido")
        return code
    if a.cmd == "approve":
        lines, code = approve_branch(a.branch, explicit=True)
        print("\n".join(lines))
        return code
    if a.cmd == "session-check":
        lines, code = session_check(a.worktree, a.session, a.base)
        print("\n".join(lines))
        return code
    if a.cmd == "dist-resolve":
        lines, code = dist_resolve(a.dist, a.build_cmd, a.rebuild)
        print("\n".join(lines))
        return code
    if a.cmd == "uat-check":
        lines, findings = uat_check(a.path, reservations=not a.no_reservations)
        for x in lines:
            print("  " + x)
        for x in findings:
            print("  ACUSA " + x)
        for x in uat_advice(findings):
            print("  -> " + x)
        print("uat-check: " + (f"{len(findings)} achado(s)" if findings else "ids conferidos"))
        return 1 if findings else 0
    if a.cmd == "memory-merge":
        try:
            rd = lambda f: Path(f).read_bytes().decode("utf-8", "surrogateescape")  # noqa: E731
            text, left = memory_merge(rd(a.base), rd(a.ours), rd(a.theirs))
            Path(a.ours).write_bytes(text.encode("utf-8", "surrogateescape"))
            return 1 if left else 0
        except Exception as e:  # the same rule as the log driver: OURS never stands for a merge that did not happen
            print(f"merge_train memory-merge FALHOU ({e!r}): deixei os marcadores do git no arquivo; resolva à mão.", file=sys.stderr)
            try:
                write_conflict_markers(a.base, a.ours, a.theirs)
            except Exception as e2:
                print(f"merge_train: nem os marcadores saíram ({e2!r}); o arquivo é só o nosso lado - NÃO dê git add.", file=sys.stderr)
            return 1
    if a.cmd == "check-open-merge":
        w = check_open_merge(a.msgfile)
        if w:
            print(w, file=sys.stderr)
        return 0
    if a.cmd == "install-driver":
        lines, code = install_driver()
        print("\n".join(lines), file=sys.stderr if code else sys.stdout)
        return code
    return 2


def _has_markers(path):
    return bool(re.search(r"^<{7}( |$)", Path(path).read_text(encoding="utf-8", errors="surrogateescape"), re.M))


def _unmerged(path):
    r = git(["ls-files", "-u", "--", path], check=False)
    return r.returncode == 0 and bool(r.stdout.strip())


def write_conflict_markers(base, ours, theirs):
    """The driver failed: put the git markers (diff3) in OURS, bytes in and out, so the file can never pass for a result.
    When the text merge is clean (nothing to mark), the whole file is marked, ours against theirs."""
    r = _git.run(None, "merge-file", "-p", "--diff3", "-L", "ours", "-L", "base", "-L", "theirs", ours, base, theirs,
                 timeout=GIT_TIMEOUT, text=False)
    out = r.out
    if r.code < 0 or b"<<<<<<<" not in out:
        o, t = Path(ours).read_bytes(), Path(theirs).read_bytes()
        out = b"<<<<<<< ours\n" + o + (b"" if o.endswith(b"\n") else b"\n") + b"=======\n" + t + \
            (b"" if t.endswith(b"\n") else b"\n") + b">>>>>>> theirs\n"
    Path(ours).write_bytes(out)


def show_stage(n, path):
    r = git(["show", f":{n}:{path}"], check=False)
    return r.stdout if r.returncode == 0 else ""


if __name__ == "__main__":
    try:
        sys.exit(main())
    except RuntimeError as e:
        print(f"merge_train: {e}", file=sys.stderr)
        sys.exit(2)
