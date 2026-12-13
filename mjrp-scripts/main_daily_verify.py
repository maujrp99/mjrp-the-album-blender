#!/usr/bin/env python3
# cópia carimbada do MJRP Harness · versão 2026-12-13 · fonte 37ba7f7eb · não edite aqui — edite no harness e rode `new_project.py --refresh-kernel`
"""
main_daily_verify.py - the daily full verification of `main` (F403, UAT-719): the net under the direct lane and the light train.

The train by points (merge-train, «A estratégia por complexidade») lets a small branch into `main` without the doctor and the kernel's selftests. A
break between two small changes that each passed alone is caught here: once a day, the doctor and the kernel's selftests run on the tip of `main`, in
a throwaway worktree (the main checkout is never touched), inside the machine's heavy-suite turn (`machine_load.heavy`).

  python3 mjrp-scripts/main_daily_verify.py run [--root R]     runs the verification and records the verdict
  python3 mjrp-scripts/main_daily_verify.py status [--root R]  prints the last verdict
  python3 mjrp-scripts/main_daily_verify.py plist [--root R]   prints the LaunchAgent (once a day, 06:30) for the MJRP to install; installs nothing

Red: the output carries one line «P1 a abrir: ...» for the orchestrator to open the issue (the single writer of the tracking), and the push waits:
`merge_train.py push-ready` exits 1 until a later run is green (after the fix enters `main`, run `run` again). The state lives in
`~/.mjrp/main-daily-verify/<repo>.json` (rotating: overwritten by tmp + os.replace); `MJRP_MAIN_VERIFY_HOME` points elsewhere (the selftests).
Exit: 0 green · 1 red · 2 not checked (no `main`, no worktree, the machine's turn did not come) - «not checked» is never green.
Stdlib only.
"""
import argparse
import datetime as dt
import hashlib
import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path

sys.dont_write_bytecode = True
import pathlib as _pl, sys as _sys  # noqa: E401  (this script's folder on sys.path even when it is loaded by path)
_sys.path[:0] = [d for d in [str(_pl.Path(__file__).resolve().parent)] if d not in _sys.path]
import _boot  # noqa: F401,E402

HOME_ENV = "MJRP_MAIN_VERIFY_HOME"
LABEL = "com.mjrp.main-daily-verify"
KERNEL_SELFTESTS = ("_boot_selftest.py", "new_project_selftest.py", "conformance_check_selftest.py")   # the same set the full train runs
RUN_TIMEOUT = 1800       # seconds per command, counted after the turn came
TURN_WAIT = 4 * 3600     # the daily run is off the path of whoever delivers: it can wait long for its turn


def _git(args, cwd, check=False, timeout=120):
    return subprocess.run(["git", *args], cwd=cwd, capture_output=True, text=True, timeout=timeout, check=check)


def _now():
    try:
        import _clock
        return _clock.now().strftime("%Y-%m-%d %H:%M")
    except Exception:  # noqa: BLE001 - a missing clock module never stops the verification
        return dt.datetime.now().strftime("%Y-%m-%d %H:%M")


def main_checkout(root):
    """The main checkout of the repository `root` belongs to (a worktree resolves to its main checkout)."""
    r = _git(["rev-parse", "--path-format=absolute", "--git-common-dir"], root)
    if r.returncode != 0:
        return Path(root).resolve()
    return Path(r.stdout.strip()).resolve().parent


def state_file(root):
    """`<home>/<name>-<hash>.json`: one state per repository (the harness and each child)."""
    home = Path(os.environ.get(HOME_ENV) or Path.home() / ".mjrp" / "main-daily-verify")
    top = main_checkout(root)
    key = hashlib.sha1(str(top).encode("utf-8")).hexdigest()[:10]
    return home / f"{top.name}-{key}.json"


def read_state(root):
    """The last verdict, or None (never ran, or unreadable: then nothing blocks - the net has not spoken)."""
    f = state_file(root)
    try:
        return json.loads(f.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None


def write_state(root, state):
    f = state_file(root)
    f.parent.mkdir(parents=True, exist_ok=True)
    tmp = f.with_suffix(".json.tmp")
    tmp.write_text(json.dumps(state, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    os.replace(tmp, f)
    return f


def push_gate(root):
    """(lines, code) for whoever is about to ask the MJRP for the push: 1 while the last daily verification is red, else 0."""
    st = read_state(root)
    if not st or st.get("verdict") != "red":
        return [], 0
    first = (st.get("findings") or ["(sem detalhe)"])[0]
    return [f"a verificação diária da main está VERMELHA desde {st.get('at', '?')} (main em {str(st.get('sha', '?'))[:8]}): {first}",
            "não peça o push ao MJRP até ela ficar verde: conserte (a issue P1 aberta pelo orquestrador) e rode "
            "`python3 mjrp-scripts/main_daily_verify.py run` de novo"], 1


def _main_ref(root):
    for name in ("main", "master"):
        if _git(["rev-parse", "--verify", "-q", f"refs/heads/{name}"], root).returncode == 0:
            return name
    return None


def default_commands(tree):
    """[(label, argv)]: the doctor, then each kernel selftest the tree has."""
    cmds = [("doctor.py", [sys.executable, str(Path(tree) / "mjrp-scripts" / "doctor.py"), str(tree)])]
    for name in KERNEL_SELFTESTS:
        script = Path(tree) / "mjrp-scripts" / name
        if script.is_file():
            cmds.append((name, [sys.executable, str(script)]))
    return [(label, argv) for label, argv in cmds if Path(argv[1]).is_file()]


def verify(root, commands=None, timeout=RUN_TIMEOUT):
    """Runs the verification on the tip of `main` in a throwaway worktree. Returns the state dict (verdict green | red | not-checked).
    `commands(tree)` -> [(label, argv)] replaces the default set (the selftests)."""
    root = main_checkout(root)
    ref = _main_ref(root)
    base = {"at": _now(), "sha": "", "verdict": "not-checked", "findings": []}
    if ref is None:
        return {**base, "findings": ["o repositório não tem `main` (nem `master`)"]}
    sha = _git(["rev-parse", ref], root).stdout.strip()
    base["sha"] = sha
    parent = tempfile.mkdtemp(prefix="cc-main-verify-")
    tree = os.path.join(parent, "tree")
    try:
        made = _git(["worktree", "add", "--detach", "-q", tree, sha], root)
        if made.returncode != 0:
            return {**base, "findings": [f"não consegui abrir uma cópia da main ({(made.stderr or made.stdout).strip()[:200]})"]}
        red = []
        env = {**os.environ, "PYTHONDONTWRITEBYTECODE": "1"}
        for label, argv in (commands or default_commands)(tree):
            try:
                run = subprocess.run(argv, cwd=tree, capture_output=True, text=True, timeout=timeout, env=env)
            except subprocess.TimeoutExpired:
                return {**base, "findings": [f"{label} passou de {timeout} s: não conferido"]}
            except OSError as e:
                return {**base, "findings": [f"{label} não pôde rodar ({e})"]}
            if run.returncode == 1:
                tail = [ln.strip() for ln in (run.stdout + run.stderr).splitlines() if "FAIL" in ln or "ERRO" in ln or "Traceback" in ln][:3]
                red.append(f"{label} saiu 1" + (": " + " | ".join(t[:160] for t in tail) if tail else ""))
            elif run.returncode != 0:
                return {**base, "findings": [f"{label} saiu {run.returncode} (não avaliável): não conferido"]}
        return {**base, "verdict": "red" if red else "green", "findings": red}
    finally:
        _git(["worktree", "remove", "--force", tree], root)
        try:
            os.rmdir(parent)
        except OSError:
            pass


def run(root, commands=None, wait=TURN_WAIT, queue=True):
    """verify + record. Returns (lines, code). The heavy-suite turn is taken first (`queue`), the clock of each command starts after it."""
    try:
        if queue:
            import machine_load
            with machine_load.heavy("main-daily-verify", f"main_daily_verify run {root}", wait=wait):
                st = verify(root, commands)
        else:
            st = verify(root, commands)
    except TimeoutError as e:
        st = {"at": _now(), "sha": "", "verdict": "not-checked", "findings": [f"a máquina não liberou a vez ({e})"]}
    if st["verdict"] == "not-checked" and (read_state(root) or {}).get("verdict") == "red":
        st = {**read_state(root), "last_attempt": st}       # «not checked» never clears a red verdict
    write_state(root, st)
    if st["verdict"] == "green":
        return [f"verificação diária da main: VERDE ({st['sha'][:8]}, {st['at']})"], 0
    if st["verdict"] == "red":
        return ([f"verificação diária da main: VERMELHA ({st['sha'][:8]}, {st['at']})"] + [f"  {x}" for x in st["findings"]]
                + [f"P1 a abrir: a verificação diária da main ({st['sha'][:8]}) está vermelha: {st['findings'][0]}",
                   "o push espera: `merge_train.py push-ready` sai 1 até uma rodada verde"]), 1
    return [f"verificação diária da main: NÃO conferida ({st['at']})"] + [f"  {x}" for x in st["findings"]], 2


PLIST = """<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<!-- The daily full verification of main (F403, UAT-719). Installed by the MJRP:
     python3 mjrp-scripts/main_daily_verify.py plist > ~/Library/LaunchAgents/{label}.plist && launchctl load ~/Library/LaunchAgents/{label}.plist -->
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>{label}</string>
  <key>ProgramArguments</key>
  <array>
    <string>{python}</string>
    <string>{root}/mjrp-scripts/main_daily_verify.py</string>
    <string>run</string>
    <string>--root</string>
    <string>{root}</string>
  </array>
  <key>WorkingDirectory</key>
  <string>{root}</string>
  <key>EnvironmentVariables</key>
  <dict>
    <key>HOME</key>
    <string>{home}</string>
    <key>PATH</key>
    <string>/usr/bin:/bin:/usr/sbin:/sbin:/opt/homebrew/bin:/usr/local/bin</string>
  </dict>
  <key>StartCalendarInterval</key>
  <dict>
    <key>Hour</key>
    <integer>6</integer>
    <key>Minute</key>
    <integer>30</integer>
  </dict>
  <key>ProcessType</key>
  <string>Background</string>
  <key>StandardOutPath</key>
  <string>{home}/Library/Logs/mjrp-main-daily-verify.log</string>
  <key>StandardErrorPath</key>
  <string>{home}/Library/Logs/mjrp-main-daily-verify.log</string>
</dict>
</plist>
"""


def plist(root):
    return PLIST.format(label=LABEL, python=sys.executable, root=main_checkout(root), home=Path.home())


def main(argv=None):
    ap = argparse.ArgumentParser(description="A verificação completa diária da main (F403).")
    ap.add_argument("cmd", choices=("run", "status", "plist"))
    ap.add_argument("--root", default=".")
    a = ap.parse_args(argv)
    if a.cmd == "plist":
        sys.stdout.write(plist(a.root))
        return 0
    if a.cmd == "status":
        st = read_state(a.root)
        if not st:
            print("verificação diária da main: nunca rodou neste repositório")
            return 0
        print(f"verificação diária da main: {st.get('verdict')} ({str(st.get('sha', ''))[:8]}, {st.get('at')})")
        for x in st.get("findings") or []:
            print(f"  {x}")
        return 1 if st.get("verdict") == "red" else 0
    lines, code = run(a.root)
    print("\n".join(lines))
    return code


if __name__ == "__main__":
    sys.exit(main())
