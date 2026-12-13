#!/usr/bin/env python3
# cópia carimbada do MJRP Harness · versão 2026-12-13 · fonte 37ba7f7eb · não edite aqui — edite no harness e rode `new_project.py --refresh-kernel`
"""machine_load.py - the heavy-suite queue: one battery per PROJECT, a ceiling of N on the machine (F293, F407; orchestrator rules 37 and 44).

Incident (2026-11-18): more than 40 doctors ran together, the load went past 50 and the machine stopped answering. F293 answered with ONE
global slot; on 2026-12-12 that slot held 14 jobs of different projects, and a child project's tests waited half an hour behind the
harness doctor («um projeto sendo travado pelo outro», UAT-723, F407). The rule is now two locks, taken in this order:

  1. the PROJECT lock (`heavy-project-<name>-<hash>.lock`): at most one heavy battery per project. The project is the git toplevel of the
     command's cwd, and the worktrees of a repository count as the SAME project (the main checkout, found through the common git dir), so
     a project's five worktrees never run five batteries; a path outside any repository is the single project «sem-projeto».
  2. a MACHINE slot (`heavy-slot-<i>.lock`, i < N): at most N batteries on the whole machine, N = `MJRP_HEAVY_SLOTS`, default 3. Reasoning
     for this Mac (15 cores, 24 GB): each battery is already capped to 2 workers at low priority (F323), so 3 batteries are ~6 busy
     workers on 15 cores and the service answering the human keeps its cores; the incident was 40+ at once, not 3. The ceiling is what keeps it.
A job waiting for its project NEVER holds a machine slot (it takes the project lock first, then a slot): a busy project cannot starve others.

Every lock is an `flock` held by the owner PROCESS: the kernel drops both when it dies, so a dead owner is retaken by construction (no stale
file to judge). The owner writes who it is (pid, label, command, start, project, slot) to `heavy-project-<key>.owner.json` so the waiting one
can say «quem está rodando e há quanto tempo». `<home>` is `$MJRP_MACHINE_HOME`, else `~/.mjrp`.

    python3 mjrp-scripts/machine_load.py run [--label L] [--wait SECONDS] -- <command...>   waits its turn, runs, releases
    python3 mjrp-scripts/machine_load.py status                                              per project: who runs, who waits and why (exit 0 nobody runs, 1 someone does)

A child of a holder inherits `MJRP_HEAVY_HELD=<owner pid>` and does not queue again (the doctor under `run`, a selftest under the doctor).
Waiting has a ceiling (`--wait`, default 3600 s): past it the command is NOT run and the exit is 75 - «não conferido nunca é aprovação».
The command runs at low priority (`taskpolicy -b` on macOS, else `nice -n 10`; `MJRP_HEAVY_NICE=off|<n>|background`) and with the runners capped
to `MJRP_HEAVY_WORKERS` workers (default 2; `off` to leave them): the service answering the human keeps the processor (F323, S-252).
`heavy_label(argv)` is the one reader of «this command is a heavy suite»; the PreToolUse guard (hooks/machine_load_guard.py) uses it.
Stdlib only; it travels to the children with the kernel.
"""
from __future__ import annotations

import contextlib
import fcntl
import hashlib
import json
import os
import re
import shutil
import subprocess
import sys
import time
from datetime import datetime, timezone
from pathlib import Path

ENV_HELD = "MJRP_HEAVY_HELD"
ENV_HOME = "MJRP_MACHINE_HOME"
ENV_SLOTS = "MJRP_HEAVY_SLOTS"        # the machine ceiling N (F407)
DEFAULT_SLOTS = 3
NO_PROJECT = "sem-projeto"
DEFAULT_WAIT = 3600
POLL = 1.0
REPORT_EVERY = 30
EXIT_WAIT_EXPIRED = 75

# F323 (S-252): a heavy suite runs at low priority and with few workers, so the service answering the human is not starved.
ENV_NICE = "MJRP_HEAVY_NICE"          # `background` (macOS taskpolicy -b, the default there), an integer nice level (default 10 elsewhere), or `off`
ENV_WORKERS = "MJRP_HEAVY_WORKERS"    # worker cap for the suite's runners (default 2); `off` or 0 leaves them alone
DEFAULT_NICE = 10
DEFAULT_WORKERS = 2


def _home() -> Path:
    h = Path(os.environ.get(ENV_HOME) or Path.home() / ".mjrp")
    h.mkdir(parents=True, exist_ok=True)
    return h


def slots() -> int:
    """The machine ceiling N (`MJRP_HEAVY_SLOTS`, default 3; garbage or < 1 falls back to the default)."""
    raw = str(os.environ.get(ENV_SLOTS, "")).strip()
    return int(raw) if raw.isdigit() and int(raw) >= 1 else DEFAULT_SLOTS


# ---- the project: the git toplevel, worktrees folded into the main checkout --------------------------------------------------------------

def project_of(path=None) -> Path | None:
    """The project root of `path` (default cwd): the main checkout of its repository, so every worktree maps to the same project; None
    outside any repository. Reads the common git dir, which a worktree shares with the main checkout."""
    p = Path(path) if path else Path.cwd()
    while not p.exists() and p != p.parent:
        p = p.parent
    if p.is_file():
        p = p.parent
    try:
        out = subprocess.run(["git", "-C", str(p), "rev-parse", "--path-format=absolute", "--git-common-dir"],
                             capture_output=True, text=True, timeout=10)
    except (OSError, subprocess.SubprocessError):
        return None
    common = out.stdout.strip()
    if out.returncode != 0 or not common:
        return None
    c = Path(common).resolve()
    return c.parent if c.name == ".git" else c           # a bare repository is its own project


def project_key(path=None) -> tuple[str, str]:
    """(key for the lock file name, readable name) of the project of `path`."""
    root = project_of(path)
    if root is None:
        return NO_PROJECT, NO_PROJECT
    name = re.sub(r"[^A-Za-z0-9._-]+", "-", root.name)[:40] or "p"
    return f"{name}-{hashlib.sha1(str(root).encode()).hexdigest()[:8]}", root.name


def _project_lock(key: str) -> Path:
    return _home() / f"heavy-project-{key}.lock"


def _project_owner(key: str) -> Path:
    return _home() / f"heavy-project-{key}.owner.json"


def _slot_lock(i: int) -> Path:
    return _home() / f"heavy-slot-{i}.lock"


def _is_held(path: Path) -> bool:
    """True when some live process holds the flock on `path` (the file alone proves nothing)."""
    fd = os.open(path, os.O_RDWR | os.O_CREAT, 0o600)
    try:
        try:
            fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except OSError:
            return True
        fcntl.flock(fd, fcntl.LOCK_UN)
        return False
    finally:
        os.close(fd)


def holders() -> list[dict]:
    """The batteries holding a project lock right now, one record each (with `project`, `key`, `slot`: None while it still waits for a machine slot)."""
    out = []
    for f in sorted(_home().glob("heavy-project-*.lock")):
        key = f.name[len("heavy-project-"):-len(".lock")]
        if not _is_held(f):
            continue
        try:
            rec = json.loads(_project_owner(key).read_text(encoding="utf-8"))
        except (OSError, ValueError):
            rec = {"pid": None, "label": "?", "started": None, "cmd": "(dono sem registro)"}
        rec.setdefault("key", key)
        rec.setdefault("project", key)
        rec.setdefault("slot", None)
        out.append(rec)
    return out


def holder(project=None) -> dict | None:
    """A battery that is RUNNING (holds a machine slot): the one of `project` when given, else any; None when none. The file alone proves nothing."""
    key = project_key(project)[0] if project is not None else None
    run = [h for h in holders() if h.get("slot") is not None and (key is None or h["key"] == key)]
    return run[0] if run else None


def slots_in_use() -> int:
    return sum(_is_held(_slot_lock(i)) for i in range(slots()))


def _queue_dir() -> Path:
    d = _home() / "heavy-queue"
    d.mkdir(parents=True, exist_ok=True)
    return d


def queue() -> list[dict]:
    """The waiting tickets in arrival order (one file per request: arrival time + pid + project). Each waiter holds an `flock` on its own
    ticket, so a ticket nobody holds belongs to a dead process (pid reuse cannot fool it) and leaves by itself."""
    out = []
    for f in sorted(_queue_dir().glob("*.json")):
        try:
            fd = os.open(f, os.O_RDWR)
        except OSError:
            continue
        try:
            try:
                fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
            except OSError:                              # held: its waiter is alive
                try:
                    t = json.loads(f.read_text(encoding="utf-8"))
                except (OSError, ValueError):
                    t = None
                if isinstance(t, dict):
                    t["_file"] = f
                    out.append(t)
                continue
            with contextlib.suppress(OSError):           # we got it: no live waiter holds it
                f.unlink()
        finally:
            os.close(fd)
    return out


def _since(started) -> str:
    try:
        secs = int((datetime.now(timezone.utc) - datetime.fromisoformat(started)).total_seconds())
    except (TypeError, ValueError):
        return "há um tempo que não sei medir"
    return f"há {secs // 60} min {secs % 60:02d} s" if secs >= 60 else f"há {secs} s"


def describe(h: dict) -> str:
    where = f" em {h['project_name']}" if h.get("project_name") else ""
    return f"{h.get('label', '?')}{where} (pid {h.get('pid')}) rodando {_since(h.get('started'))}: {h.get('cmd', '')}".strip()


class Turn:
    """What `acquire` hands out: the open project lock and machine slot, released together by `release`."""
    def __init__(self, key, project_fd, slot, slot_fd):
        self.key, self.project_fd, self.slot, self.slot_fd = key, project_fd, slot, slot_fd


def _take_slot() -> tuple[int, int] | None:
    """(slot index, open fd) of the first free machine slot, or None when the ceiling is reached."""
    for i in range(slots()):
        fd = os.open(_slot_lock(i), os.O_RDWR | os.O_CREAT, 0o600)
        try:
            fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
            return i, fd
        except OSError:
            os.close(fd)
    return None


def _write_owner(key: str, rec: dict) -> None:
    tmp = _project_owner(key).with_suffix(".tmp")
    tmp.write_text(json.dumps(rec, ensure_ascii=False) + "\n", encoding="utf-8")
    os.replace(tmp, _project_owner(key))


def acquire(label: str, cmd: str = "", wait: float = DEFAULT_WAIT, out=None, project=None):
    """Takes the turn - the project lock, then a machine slot - waiting its place; returns a `Turn`, or None when `wait` seconds passed. Says
    why it waits (project busy, or the machine ceiling) every REPORT_EVERY s. `project` is any path inside the project (default: cwd)."""
    out = out or sys.stderr
    key, pname = project_key(project)
    pfd = os.open(_project_lock(key), os.O_RDWR | os.O_CREAT, 0o600)
    name = f"{time.time_ns():020d}-{os.getpid()}-{os.urandom(3).hex()}"
    tmp, ticket = _queue_dir() / (name + ".tmp"), _queue_dir() / (name + ".json")
    tfd = os.open(tmp, os.O_RDWR | os.O_CREAT, 0o600)
    fcntl.flock(tfd, fcntl.LOCK_EX)                      # held while waiting: this is the «alive» mark
    os.write(tfd, (json.dumps({"pid": os.getpid(), "label": label, "cmd": cmd[:300], "key": key, "project": pname,
                               "arrived": datetime.now(timezone.utc).isoformat(timespec="seconds")}) + "\n").encode())
    os.replace(tmp, ticket)                              # appears whole, never half written
    deadline, last, have_project, taken = time.monotonic() + wait, 0.0, False, None
    try:
        while True:
            if not have_project:
                q = [t for t in queue() if t.get("key", key) == key]
                first = bool(q) and q[0]["_file"] == ticket
                if first or not any(t["_file"] == ticket for t in q):   # only the first alive ticket OF THIS PROJECT tries its lock (arrival order)
                    try:
                        fcntl.flock(pfd, fcntl.LOCK_EX | fcntl.LOCK_NB)
                        have_project = True
                        _write_owner(key, {"pid": os.getpid(), "label": label, "cmd": cmd[:300], "project": pname, "slot": None,
                                           "started": datetime.now(timezone.utc).isoformat(timespec="seconds")})
                        with contextlib.suppress(OSError):
                            ticket.unlink()              # the place in line is the project lock now; waiting for a slot is shown by `slot: None`
                    except OSError:
                        pass
            if have_project:
                taken = _take_slot()                     # only now, never while waiting for the project
                if taken:
                    break
            now = time.monotonic()
            if now >= deadline:
                os.close(pfd)                            # drops the project lock too
                with contextlib.suppress(OSError):
                    _project_owner(key).unlink()
                return None
            if now - last >= REPORT_EVERY or last == 0.0:
                _report(label, key, have_project, ticket, out)
                last = now
            time.sleep(POLL)
    finally:
        with contextlib.suppress(OSError):
            ticket.unlink()
        os.close(tfd)
    rec = {"pid": os.getpid(), "label": label, "cmd": cmd[:300], "project": pname, "slot": taken[0],
           "started": datetime.now(timezone.utc).isoformat(timespec="seconds")}
    _write_owner(key, rec)
    return Turn(key, pfd, taken[0], taken[1])


def _report(label, key, have_project, ticket, out) -> None:
    if have_project:
        print(f"[machine_load] fila: {label} tem a vaga do projeto e espera uma vaga da máquina (teto de {slots()} baterias); "
              f"rodam {', '.join(h.get('label', '?') + ' em ' + h.get('project', '?') for h in holders() if h.get('slot') is not None) or 'nenhuma (acabando)'}",
              file=out, flush=True)
        return
    mine = [t for t in queue() if t.get("key", key) == key]
    pos = next((i for i, t in enumerate(mine) if t["_file"] == ticket), 0) + 1
    h = next((x for x in holders() if x["key"] == key), None)
    print(f"[machine_load] fila: {label} é o {pos}º a esperar a vaga deste projeto; agora roda {describe(h) if h else 'outra suíte (acabando)'}",
          file=out, flush=True)


def release(turn) -> None:
    if turn is None:
        return
    with contextlib.suppress(OSError):
        _project_owner(turn.key).unlink()
    for fd in (turn.slot_fd, turn.project_fd):          # the slot first: the machine frees before the project's next waiter looks for one
        with contextlib.suppress(OSError):
            fcntl.flock(fd, fcntl.LOCK_UN)
        with contextlib.suppress(OSError):
            os.close(fd)


@contextlib.contextmanager
def heavy(label: str, cmd: str = "", wait: float = DEFAULT_WAIT, lower: bool = True, project=None):
    """`with heavy("doctor", project=root):` - the turn of one heavy suite. A child of a holder passes (it is already inside the turn). Raises
    TimeoutError when the wait ran out: the caller must not run the suite. `project`: any path inside the project it serves (default cwd)."""
    if os.environ.get(ENV_HELD):
        yield
        return
    turn = acquire(label, cmd or " ".join(sys.argv), wait, project=project)
    if turn is None:
        raise TimeoutError(f"a fila não andou em {int(wait)} s")
    os.environ[ENV_HELD] = str(os.getpid())
    if lower:                                             # `run` lowers the CHILD instead (once, not twice)
        lower_own_priority()
        for k, v in worker_env().items():
            os.environ.setdefault(k, v)
    try:
        yield
    finally:
        os.environ.pop(ENV_HELD, None)
        release(turn)


# ---- low priority and few workers (F323) -----------------------------------------------------------------------------------------------

def priority_mode(env=None, platform=None, which=shutil.which) -> str | int | None:
    """`background`, a nice level, or None (off). No launchd/taskpolicy on the machine (Linux, a container) falls back to nice."""
    env = os.environ if env is None else env
    raw = str(env.get(ENV_NICE, "")).strip().lower()
    platform = sys.platform if platform is None else platform
    if raw in ("off", "none", "0", "false"):
        return None
    if raw.lstrip("-").isdigit():
        return max(0, min(19, int(raw)))                  # never negative (needs privilege) and never past 19
    if raw in ("", "background", "bg"):
        return "background" if platform == "darwin" and which("taskpolicy") else DEFAULT_NICE
    return DEFAULT_NICE


def low_priority(cmd: list[str], env=None, platform=None, which=shutil.which) -> list[str]:
    """The command prefixed to run at low priority: `taskpolicy -b` (macOS background: lowest CPU and I/O class) or `nice -n N`."""
    mode = priority_mode(env, platform, which)
    if mode is None:
        return list(cmd)
    if mode == "background":
        return ["taskpolicy", "-b", *cmd]
    nice = which("nice")
    return [nice or "nice", "-n", str(mode), *cmd] if nice else list(cmd)


def worker_env(env=None) -> dict:
    """The environment with the worker caps of the usual runners (vitest, jest, node, the math libraries). The caller's own value wins."""
    env = dict(os.environ if env is None else env)
    raw = str(env.get(ENV_WORKERS, "")).strip().lower()
    if raw in ("off", "none", "0", "false"):
        return env
    n = str(int(raw)) if raw.isdigit() else str(DEFAULT_WORKERS)
    for key in ("VITEST_MAX_WORKERS", "VITEST_MAX_THREADS", "VITEST_MAX_FORKS", "JEST_WORKERS", "UV_THREADPOOL_SIZE",
                "OMP_NUM_THREADS", "OPENBLAS_NUM_THREADS", "MKL_NUM_THREADS", "PYTEST_XDIST_AUTO_NUM_WORKERS"):
        env.setdefault(key, n)
    # F337 (UAT-638): vitest refuses a max below its own default minimum ("minThreads and maxThreads must not conflict"),
    # so the ceiling brings the floor with it. The caller's own value still wins.
    for key in ("VITEST_MIN_THREADS", "VITEST_MIN_FORKS"):
        env.setdefault(key, "1")
    return env


def lower_own_priority(env=None) -> None:
    """The doctor takes its turn here: it lowers ITS OWN priority (children inherit it). `background` has no in-process form: it becomes nice."""
    mode = priority_mode(env)
    if mode is None:
        return
    with contextlib.suppress(OSError, AttributeError):
        os.nice(DEFAULT_NICE if mode == "background" else int(mode))


# ---- the reader: which commands are a heavy suite -------------------------------------------------------------------------------------

def _base(word: str) -> str:
    return word.rsplit("/", 1)[-1]


VALUE_FLAGS = {"--config", "-c", "--cov", "--cov-report", "-p", "--rootdir", "--project", "--reporter", "--outputFile", "--root", "-C", "--dir"}


def _selects(args: list[str], exts: tuple[str, ...]) -> bool:
    """True when the arguments name a test file or node (a narrow run is cheap): `tests/x.py`, `a.py::t`, `-k`, `src/a.test.ts`. An option
    (`--cov=src/app.py`) or the value of one (`--config vitest.config.ts`) is not a test file."""
    for i, a in enumerate(args):
        if a == "-k" or ("::" in a and not a.startswith("-")):
            return True
        if a.startswith("-") or (i and args[i - 1] in VALUE_FLAGS):
            continue
        if a.endswith(exts):
            return True
    return False


WRAPPERS = {"env", "timeout", "nice", "exec", "command", "nohup", "time", "xargs", "sudo", "caffeinate"}


def _unwrap(argv: list[str]) -> list[str]:
    """`env FOO=1 timeout 600 nice -n5 pytest` -> `pytest`: the wrapper words, their options and their value are not the command."""
    while argv and (_base(argv[0]) in WRAPPERS or ("=" in argv[0] and not argv[0].startswith("-") and argv[0].split("=")[0].isidentifier())):
        wrapper = _base(argv[0]) in WRAPPERS
        argv = argv[1:]
        while wrapper and argv and (argv[0].startswith("-") or argv[0].replace(".", "", 1).rstrip("smhd").isdigit() or
                                    ("=" in argv[0] and argv[0].split("=")[0].isidentifier())):
            argv = argv[1:]
    return argv


RUNNERS = {"python", "python3", "uv", "uvx", "pytest", "py.test", "vitest", "jest", "npx", "npm", "pnpm", "yarn", "bun", "poetry", "doctor.py"}


def heavy_label(argv: list[str]) -> str | None:
    """«doctor», «pytest» or «front» when the simple command `argv` is a heavy suite and not already under `machine_load.py`; else None."""
    if not argv or any(_base(w) == "machine_load.py" for w in argv):
        return None
    argv = _unwrap(argv)                                  # `FOO=1 env timeout 600 pytest`
    if not argv:
        return None
    words = [_base(w) for w in argv]
    if not words or words[0] not in RUNNERS:              # only a runner at the command position: `git commit -m pytest`, `grep pytest` are not suites
        return None
    if "doctor.py" in words and words[0] in ("python", "python3", "uv") or words[0] == "doctor.py":
        return "doctor"
    if "pytest" in words or ("-m" in argv and argv[argv.index("-m") + 1:argv.index("-m") + 2] == ["pytest"]):
        return None if _selects(argv, (".py",)) else "pytest"
    runners = {"vitest", "jest"}
    npm_test = words[0] in ("npm", "pnpm", "yarn", "bun") and (words[1:2] == ["test"] or words[1:3] == ["run", "test"])
    if npm_test or runners & set(words):
        return None if _selects(argv, (".ts", ".tsx", ".js", ".jsx", ".mjs")) else "front"
    return None


def wrap(command: str, label: str = "") -> str:
    """The command a refused agent runs instead."""
    lab = f" --label {label}" if label else ""
    return f"python3 mjrp-scripts/machine_load.py run{lab} -- bash -c {json.dumps(command)}"


def status_lines() -> tuple[list[str], bool]:
    """The `status` text: per project, who runs and who waits and why (project busy, or the machine ceiling)."""
    hs, q, used, n = holders(), queue(), slots_in_use(), slots()
    running = {h["key"]: h for h in hs if h.get("slot") is not None}
    lines = [f"[machine_load] máquina: {used} de {n} vagas em uso" + (" (teto cheio)" if used >= n else "")]
    keys = list(dict.fromkeys([h["key"] for h in hs] + [t.get("key", NO_PROJECT) for t in q]))
    if not keys:
        lines[0] += "; livre"
    for key in keys:
        name = next((x.get("project") for x in [*hs, *q] if x.get("key", NO_PROJECT) == key and x.get("project")), key)
        lines.append(f"[machine_load] projeto {name}:")
        h = next((x for x in hs if x["key"] == key), None)
        if h and h.get("slot") is not None:
            lines.append(f"[machine_load]   roda: {describe(h)} (vaga {h['slot'] + 1})")
        elif h:
            lines.append(f"[machine_load]   tem a vaga do projeto e espera uma vaga da máquina (teto): {h.get('label')} (pid {h.get('pid')})")
        for i, t in enumerate([t for t in q if t.get("key", NO_PROJECT) == key], 1):
            why = "o projeto está ocupado" if (h or i > 1) else ("o teto da máquina está cheio" if used >= n else "a vez dele está chegando")
            lines.append(f"[machine_load]   fila {i}º: {t.get('label')} (pid {t.get('pid')}) chegou {_since(t.get('arrived'))}; espera porque {why}")
    return lines, bool(running)


def main(argv=None) -> int:
    argv = list(sys.argv[1:] if argv is None else argv)
    if not argv or argv[0] not in ("run", "status"):
        print(__doc__)
        return 0
    if argv[0] == "status":
        lines, busy = status_lines()
        print("\n".join(lines))
        return 1 if busy else 0
    rest = argv[1:]
    label, wait = "suite", float(DEFAULT_WAIT)
    while rest and rest[0] != "--":
        if rest[0] == "--label" and len(rest) > 1:
            label, rest = rest[1], rest[2:]
        elif rest[0] == "--wait" and len(rest) > 1:
            wait, rest = float(rest[1]), rest[2:]
        else:
            print(f"machine_load: argumento desconhecido {rest[0]!r}", file=sys.stderr)
            return 2
    cmd = rest[1:]
    if not cmd:
        print("machine_load: falta o comando depois de `--`", file=sys.stderr)
        return 2
    try:
        with heavy(label, " ".join(cmd), wait, lower=False):
            return subprocess.call(low_priority(cmd), env=worker_env())
    except TimeoutError as exc:
        print(f"[machine_load] {exc}: o comando NÃO rodou (não conferido não é aprovação)", file=sys.stderr)
        return EXIT_WAIT_EXPIRED


if __name__ == "__main__":
    sys.exit(main())
