#!/usr/bin/env python3
# cópia carimbada do MJRP Harness · versão 2026-12-13 · fonte 191db6fac · não edite aqui — edite no harness e rode `new_project.py --refresh-kernel`
"""state_first_check_selftest.py - proves «o estado primeiro» (F295, orchestrator rule 39) on throwaway repositories in $TMPDIR, with the REAL PreToolUse hook and
the REAL pre-commit: a write in a feature's linked worktree is refused while the card is not «Em andamento» (with the command that moves it) and passes
once it is; an «Esperando…» card passes; the main checkout, a branch that carries no feature, a file outside a repository, a project with no board record and
a card already past the work (evaluating) all pass; the pre-commit net refuses the same commit. Without the guard every refusal case would pass.
Exit 0 ok, 1 failed."""
import json
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

sys.dont_write_bytecode = True
HERE = Path(__file__).resolve().parent
HOOK = HERE / "hooks" / "state_first_guard.py"
JUDGE = HERE / "state_first_check.py"
ENV = {**os.environ, "GIT_AUTHOR_NAME": "t", "GIT_AUTHOR_EMAIL": "t@t", "GIT_COMMITTER_NAME": "t", "GIT_COMMITTER_EMAIL": "t@t", "GIT_CONFIG_GLOBAL": os.devnull}
fails = 0


def check(name, ok, detail=""):
    global fails
    print(("  ok   " if ok else "  FAIL ") + name + ("" if ok else f"  -> {str(detail)[:300]}"))
    fails += 0 if ok else 1


def git(root, *a):
    return subprocess.run(["git", "-C", str(root), *a], capture_output=True, text=True, env=ENV)


def record(main, state):
    """One line on the board record of the throwaway repository (the real file board_move reads, `<main>/.mjrp/board.jsonl`)."""
    p = Path(main) / ".mjrp" / "board.jsonl"
    p.parent.mkdir(exist_ok=True)
    with open(p, "a", encoding="utf-8") as fh:
        fh.write(json.dumps({"v": 1, "at": "2026-11-19T09:00:00-03:00", "item": "F77", "project": ".", "from": None, "to": state, "actor": "agent", "by": "t", "why": "t"}) + "\n")


def write_hook(tool, path, cwd, **extra):
    data = {"tool_name": tool, "tool_input": {"file_path": str(path), **extra}, "cwd": str(cwd)}
    return subprocess.run([sys.executable, str(HOOK)], input=json.dumps(data), capture_output=True, text=True, env=ENV)


def main():
    with tempfile.TemporaryDirectory() as tmp:
        tmp = Path(tmp).resolve()
        main_co = tmp / "repo"
        main_co.mkdir()
        git(main_co, "init", "-q", "-b", "main")
        (main_co / "docs/specs/features/F77-demo").mkdir(parents=True)
        (main_co / "docs/specs/features/F77-demo/spec.md").write_text("---\nstatus: Draft\n---\n# F77\n")
        (main_co / ".gitignore").write_text(".mjrp/\n")
        git(main_co, "add", "-A")
        git(main_co, "commit", "-q", "-m", "base")
        wt = tmp / "wt"
        git(main_co, "worktree", "add", "-q", "-b", "claude/f77-demo", str(wt))
        side = tmp / "side"
        git(main_co, "worktree", "add", "-q", "-b", "scratch-work", str(side))

        record(main_co, "queued")
        target = wt / "notes.md"
        got = write_hook("Write", target, wt)
        check("a write in a feature's worktree is refused while the card is «Priorizada»", got.returncode == 2, got.stdout + got.stderr)
        check("the refusal gives the command that moves the card", "board_move.py move F77 in_progress" in got.stderr, got.stderr)
        check("an Edit and a MultiEdit are refused too", write_hook("Edit", target, wt).returncode == 2 and write_hook("MultiEdit", target, wt).returncode == 2)
        check("a Read passes", write_hook("Read", target, wt).returncode == 0)
        check("a write in the main checkout passes", write_hook("Write", main_co / "n.md", main_co).returncode == 0)
        check("a worktree on a branch with no feature passes", write_hook("Write", side / "n.md", side).returncode == 0)
        outside = tmp / "elsewhere"
        outside.mkdir()
        check("a file outside any repository passes", write_hook("Write", outside / "x.md", outside).returncode == 0)
        check("a file in a folder not created yet is judged by its nearest existing folder", write_hook("Write", wt / "new/deep/x.md", wt).returncode == 2)

        # UAT-653: the sketch of a feature is written before it starts (card «Priorizada»); real work stays refused
        fdir = wt / "docs/specs/features/F77-demo"
        sk = lambda tool, name, **kw: write_hook(tool, fdir / name, wt, **kw).returncode
        check("sketch: the plan of a Draft feature passes while the card is «Priorizada»", sk("Write", "plan.md", content="# Plan\n«a escrever: x»\n") == 0)
        check("sketch: the tasks (open) and an Edit of the story pass", sk("Write", "tasks.md", content="- [ ] TASK-01 x\n") == 0 and sk("Edit", "spec.md", old_string="# F77", new_string="# F77\n**A feature:** «a escrever»") == 0)
        check("sketch: a MultiEdit of the spec text passes", sk("MultiEdit", "spec.md", edits=[{"old_string": "# F77", "new_string": "# F77 b"}]) == 0)
        # UAT-662: a `status:` line inside the template's HTML comment is not a status; only the real lines count
        tpl = "---\nstatus: Draft\n---\n<!--\nstatus: In progress while the cycle runs; Done when every task is closed.\n-->\n# F77\n"
        check("sketch: a spec whose template comment carries a status line passes", sk("Write", "spec.md", content=tpl) == 0)
        check("sketch refused: a real status after the comment still counts", sk("Write", "spec.md", content=tpl + "status: Ready\n") == 2)
        check("sketch refused: a closed task", sk("Write", "tasks.md", content="- [x] TASK-01 x\n") == 2)
        check("sketch refused: the spec moving to In progress", sk("Edit", "spec.md", old_string="status: Draft", new_string="status: In progress") == 2)
        check("sketch refused: a Write whose text sets another status", sk("Write", "spec.md", content="---\nstatus: Ready\n---\n") == 2)
        (fdir / "tasks.md").write_text("- [ ] TASK-01 x\n- [x] TASK-00 done\n")
        (fdir / "plan.md").write_text("# Plan\n")
        check("recheck: a partial Edit turning «Draft» into «In progress» is refused", sk("Edit", "spec.md", old_string="Draft", new_string="In progress") == 2)
        check("recheck: a partial Edit closing a task («[ ]» to «[x]») is refused", sk("Edit", "tasks.md", old_string="[ ]", new_string="[x]") == 2)
        check("recheck: a MultiEdit that closes a task on its second edit is refused", sk("MultiEdit", "tasks.md", edits=[{"old_string": "TASK-01 x", "new_string": "TASK-01 y"}, {"old_string": "[ ]", "new_string": "[X]"}]) == 2)
        check("recheck: an Edit that leaves the closed tasks as they were passes", sk("Edit", "tasks.md", old_string="TASK-01 x", new_string="TASK-01 renamed") == 0)
        check("recheck: an Edit whose old_string is not in the file is refused (not conferred)", sk("Edit", "plan.md", old_string="nowhere", new_string="x") == 2)
        check("recheck: an Edit with an old_string found twice and no replace_all is refused", sk("Edit", "tasks.md", old_string="TASK", new_string="T") == 2)
        check("recheck: «Status:» and an indented «  status:» are read like «status:»", sk("Write", "spec.md", content="Status: Ready\n") == 2 and sk("Write", "spec.md", content="---\n  status: In progress\n---\n") == 2)
        check("recheck: a closed task with other markers («* [x]», «1. [X]», «[x]») is refused", all(sk("Write", "plan.md", content=c) == 2 for c in ("* [x] a\n", "1. [X] a\n", "  - [x] a\n", "[x] a\n")))
        deep = wt / "src/docs/specs/features/F77-demo"
        deep.mkdir(parents=True)
        check("recheck: the same folder name at another depth (src/docs/...) is refused", write_hook("Write", deep / "a.md", wt, content="# a\n").returncode == 2)
        check("sketch refused: code in the feature's folder is not markdown", sk("Write", "impl.py", content="x=1\n") == 2)
        check("sketch refused: the text is not known (not conferred is not approval)", sk("Write", "plan.md") == 2)
        check("sketch refused: another feature's folder", write_hook("Write", wt / "docs/specs/features/F99-other/plan.md", wt, content="x").returncode == 2)
        check("sketch refused: code outside the folder", write_hook("Write", wt / "src/app.py", wt, content="x=1\n").returncode == 2)
        (fdir / "spec.md").write_text("---\nstatus: In progress\n---\n# F77\n")
        check("sketch refused: the spec on disk is already In progress", sk("Write", "plan.md", content="# Plan\n") == 2)
        (fdir / "spec.md").write_text("---\nstatus: Draft\n---\n# F77\n")

        # UAT-655: the sketch also writes the requirement it creates or imports, the PRD and the log
        rdir = wt / "docs/specs/requirements/ep-01-x"
        rdir.mkdir(parents=True)
        (wt / "docs/specs/prd.md").write_text("# PRD\n")
        (wt / "docs/log.md").write_text("# log\n")
        (rdir / "S-170-mine.md").write_text("---\nid: S-170\nstatus: Backlog\n---\n# S-170\n")
        (rdir / "S-171-other.md").write_text("---\nid: S-171\nstatus: Backlog\n---\n# S-171\n")
        (rdir / "S-172-done.md").write_text("---\nid: S-172\nstatus: In progress\n---\n# S-172\n")
        (fdir / "tasks.md").write_text("- [ ] TASK-01 x\n")
        (fdir / "spec.md").write_text("---\nstatus: Draft\nimports: [S-170, S-172]\n---\n# F77\n")
        node = lambda tool, name, **kw: write_hook(tool, rdir / name, wt, **kw).returncode
        check("UAT-655: a new requirement node (Backlog) passes", node("Write", "S-173-new.md", content="---\nid: S-173\nstatus: Backlog\n---\n# S-173\n") == 0)
        check("UAT-655: an Edit of an imported node still Backlog passes", node("Edit", "S-170-mine.md", old_string="# S-170", new_string="# S-170 b") == 0)
        check("UAT-655: the PRD embed and the «Mudanças» line pass", write_hook("Edit", wt / "docs/specs/prd.md", wt, old_string="# PRD", new_string="# PRD\n![[S-173]]").returncode == 0)
        check("UAT-655: the project's log passes", write_hook("Edit", wt / "docs/log.md", wt, old_string="# log", new_string="# log\n- x").returncode == 0)
        check("UAT-655 refused: an existing node the spec does not import", node("Edit", "S-171-other.md", old_string="# S-171", new_string="# S-171 b") == 2)
        check("UAT-655 refused: an imported node already In progress", node("Edit", "S-172-done.md", old_string="# S-172", new_string="# S-172 b") == 2)
        check("UAT-655 refused: a node edit that moves it to In progress", node("Edit", "S-170-mine.md", old_string="Backlog", new_string="In progress") == 2)
        check("UAT-655 refused: a new node born Done", node("Write", "S-174-x.md", content="---\nstatus: Done\n---\n") == 2)
        check("UAT-655 refused: a nested path is not the PRD", write_hook("Write", wt / "src/docs/specs/prd.md", wt, content="x").returncode == 2)
        check("UAT-655 recheck refused: a status move forward on an imported node", node("Edit", "S-170-mine.md", old_string="Backlog", new_string="Prioritized") == 2)
        check("UAT-655 recheck refused: a new node with a duplicate status key (the last is Done)", node("Write", "S-175-x.md", content="---\nid: S-175\nstatus: Backlog\nstatus: Done\n---\n") == 2)
        check("UAT-655 recheck refused: a new file repeating an id that exists", node("Write", "S-171-copy.md", content="---\nid: S-171\nstatus: Backlog\n---\n") == 2)
        check("UAT-655 recheck2 refused: a quoted \"status\": Done after status: Backlog", node("Write", "S-176-x.md", content="---\nid: S-176\nstatus: Backlog\n\"status\": Done\n---\n") == 2)
        check("UAT-655 recheck2 refused: a duplicate id key (the graph reads the last)", node("Write", "S-177-x.md", content="---\nid: S-177\nstatus: Backlog\nid: S-170\n---\n") == 2 and node("Write", "S-177-x.md", content="---\nid: S-177\nstatus: Backlog\n\"id\": S-170\n---\n") == 2)
        check("UAT-655 recheck2 refused: a `----` delimiter (the graph reads another block)", node("Write", "S-178-x.md", content="---\nstatus: Backlog\n----\nstatus: Done\n---\n") == 2)
        check("UAT-655 recheck2 refused: a new node whose id key is missing", node("Write", "S-179-x.md", content="---\nstatus: Backlog\n---\n") == 2)
        check("UAT-655 recheck2: a clean new node still passes", node("Write", "S-180-x.md", content="---\nid: S-180\nstatus: Backlog\n---\n# S-180\n") == 0)
        for spelling in ('"imports": [S-170]', '  imports: [S-170]'):
            (fdir.parent / "F79-other").mkdir(exist_ok=True)
            (fdir.parent / "F79-other/spec.md").write_text("---\nstatus: In progress\n" + spelling + "\n---\n# F79\n")
            check(f"UAT-655 recheck2 refused: another open feature importing with {spelling!r}", node("Edit", "S-170-mine.md", old_string="# S-170", new_string="# S-170 d") == 2)
        (fdir.parent / "F79-other/spec.md").write_bytes(b"---\r\nstatus: In progress\r\nimports: [S-170]\r\n---\r\n# F79\r\n")
        check("UAT-655 recheck2 refused: another open feature importing, CRLF", node("Edit", "S-170-mine.md", old_string="# S-170", new_string="# S-170 d") == 2)
        shutil.rmtree(fdir.parent / "F79-other")
        (fdir.parent / "F78-other").mkdir(exist_ok=True)
        (fdir.parent / "F78-other/spec.md").write_text("---\nstatus: In progress\nimports: [S-170]\n---\n# F78\n")
        check("UAT-655 recheck refused: a node another open feature imports", node("Edit", "S-170-mine.md", old_string="# S-170", new_string="# S-170 c") == 2)
        (fdir.parent / "F78-other/spec.md").write_text("---\nstatus: Done\nimports: [S-170]\n---\n# F78\n")
        check("UAT-655 recheck: a node whose other importer is Done passes", node("Edit", "S-170-mine.md", old_string="# S-170", new_string="# S-170 c") == 0)
        shutil.rmtree(fdir.parent / "F78-other")
        (fdir / "spec.md").write_text("---\nstatus: In progress\n---\n# F77\n")
        check("UAT-655 refused: the PRD when the feature is already In progress", write_hook("Edit", wt / "docs/specs/prd.md", wt, old_string="# PRD", new_string="# P").returncode == 2)
        (fdir / "spec.md").write_text("---\nstatus: Draft\n---\n# F77\n")

        # the pre-commit net: the real hook, the judge copied beside it
        shutil.copytree(HERE, wt / "mjrp-scripts", ignore=shutil.ignore_patterns("__pycache__", "*_selftest.py", "hooks", "migrations"))   # the judge and what board_move imports
        net = subprocess.run([sys.executable, str(JUDGE), "check", str(wt)], capture_output=True, text=True, env=ENV)
        check("the net refuses (exit 1) with the card out of «Em andamento»", net.returncode == 1 and "board_move.py" in net.stderr, net.stdout + net.stderr)
        (wt / ".h").mkdir()
        shutil.copy(HERE / "hooks" / "pre-commit", wt / ".h" / "pre-commit")
        git(wt, "config", "core.hooksPath", ".h")
        (wt / "k.md").write_text("k\n")
        git(wt, "add", "k.md")
        c = git(wt, "commit", "-m", "x")
        check("the real pre-commit refuses the commit", c.returncode != 0 and "state-first" in (c.stdout + c.stderr), c.stdout + c.stderr)
        git(wt, "reset", "-q")

        for state, name in (("in_progress", "«Em andamento»"), ("waiting_human", "«Esperando o cliente»"), ("waiting_agent", "«Esperando o agente»"),
                            ("evaluating", "«Em avaliação» (later in the line: a fix after the judge is not a start)")):
            record(main_co, state)
            check(f"the card in {name}: the write passes", write_hook("Write", target, wt).returncode == 0)
        record(main_co, "in_progress")
        check("the net passes with the card in «Em andamento»", subprocess.run([sys.executable, str(JUDGE), "check", str(wt)], capture_output=True, text=True, env=ENV).returncode == 0)
        (wt / "k.md").write_text("k\n")
        git(wt, "add", "k.md")
        c = git(wt, "commit", "-m", "x")
        check("the real pre-commit does not stop on the state when the card is «Em andamento»", "state-first" not in (c.stdout + c.stderr) and "estado primeiro" not in (c.stdout + c.stderr), c.stdout + c.stderr)

        # a project with no board record at all: nothing to tell
        shutil.rmtree(main_co / ".mjrp")
        check("a project with no board record passes", write_hook("Write", target, wt).returncode == 0)
    # the brief of a delegation (F295, rule 40): the same text every time, with the move as the first step and the exit criterion declared
    with tempfile.TemporaryDirectory() as tmp2:
        r = Path(tmp2) / "repo"
        (r / "docs/specs/features/F77-demo").mkdir(parents=True)
        (r / "docs/specs/features/F77-demo/spec.md").write_text("---\nstatus: Draft\nlane: fast\nsolution_type: feature\n---\n# Feature F77: A demo\n")
        git(r.parent, "init", "-q", "-b", "main", str(r))
        brief = HERE / "delegation_brief.py"

        def run(*a, tracking="off"):
            return subprocess.run([sys.executable, str(brief), "F77", "--root", str(r), "--tracking", tracking, *a], capture_output=True, text=True, env=ENV)

        b = run("--task", "faça a coisa", "--done", "o teste X verde")
        out = b.stdout
        check("the brief prints and names the feature and its branch", b.returncode == 0 and "F77" in out and "claude/f77-demo" in out, b.stdout + b.stderr)
        check("the move on the board is the first step, before the task", "board_move.py move F77 in_progress" in out and out.index("board_move.py move F77") < out.index("faça a coisa"), out)
        check("the task and the exit criterion are the orchestrator's words", "faça a coisa" in out and "o teste X verde" in out)
        check("without `--done` the exit is the spec's success criteria", "Success Criteria" in run().stdout)
        check("every closing rule is there", all(k in out for k in ("retro_step_check.py . --branch HEAD --base main", "requirements_graph_check.py", "recheck", "session_lease.py release", "session-check", "log.md", "uma linha")), out)
        check("the model and the effort are declared", "sonnet" in out and "medium" in out and "opus" in run("--model", "opus", "--effort", "high").stdout)
        check("the kernel's self-tests only come with `--kernel`", "_boot_selftest.py" not in out and "_boot_selftest.py" in run("--kernel").stdout)
        miss = subprocess.run([sys.executable, str(brief), "F99", "--root", str(r)], capture_output=True, text=True, env=ENV)
        check("an unknown feature is exit 2", miss.returncode == 2, miss.stdout + miss.stderr)
        # F397 (S-268): with the single writer on, the session writes no tracking - the orchestrator already moved the card, the end is the report
        on = run("--task", "faça a coisa", tracking="on").stdout
        check("switch on: the first step says the orchestrator already moved the card", "o orquestrador já moveu o card" in on.casefold() and on.index("já moveu o card") < on.index("faça a coisa"), on)
        check("switch on: no claim, no board_move move, no closing log entry, no ## Now, no release",
              not any(k in on for k in ("session_lease.py claim", "board_move.py move", "entrada de fechamento no `docs/log.md`", "carimbado com ela", "session_lease.py release`,")), on)
        check("switch on: the end is the `delivered` report, with the evidence", "tracking_report.py report F77 delivered --evidence" in on, on)
        check("switch on: the waits and the closed tasks are reports", "waiting_human|waiting_agent --text" in on and "task_done --tasks" in on, on)
        check("switch on: the session-check and the model stay", "session-check" in on and "sonnet" in on, on)
        (r / ".mjrp-project.yml").write_text("mjrp_harness:\n  tracking_writer: on\n")
        auto = subprocess.run([sys.executable, str(brief), "F77", "--root", str(r)], capture_output=True, text=True, env=ENV).stdout
        check("without `--tracking` the brief follows the contract's switch (on)", "tracking_report.py report F77 delivered" in auto, auto)
        (r / ".mjrp-project.yml").write_text("mjrp_harness:\n  tracking_writer: off\n")
        auto = subprocess.run([sys.executable, str(brief), "F77", "--root", str(r)], capture_output=True, text=True, env=ENV).stdout
        check("without `--tracking` and the switch off: today's brief", "board_move.py move F77 in_progress" in auto and "tracking_report.py" not in auto, auto)
    print("state_first_check_selftest: " + ("todos os casos passaram" if not fails else f"{fails} caso(s) falharam"))
    return 1 if fails else 0


if __name__ == "__main__":
    sys.exit(main())
