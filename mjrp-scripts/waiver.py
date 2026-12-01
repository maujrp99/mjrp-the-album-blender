#!/usr/bin/env python3
# cópia carimbada do MJRP Harness · versão 2026-11-30 · fonte 9f6c47b0d · não edite aqui — edite no harness e rode `new_project.py --refresh-kernel`
"""
waiver.py - the MJRP's waiver (F385, CC-ADR-0070): his order to break a rule, proven by his Touch ID, lets ONE action through ONE gate.

  request --gate <g> [--gate <g2>] --why "<his words>" (--command "<exact command>" | --root <repo> [--ref <ref>])
                 the agent's side: writes a pending request and prints the `grant` line. The agent never mints a waiver.
  grant <id>     asks for his finger (the system dialog says which gate and what, in plain words) and, only with it, writes the waiver
                 signed by the Secure Enclave key; a line goes to the ledger and to `docs/log.md` of the repository, with his words.
  check --gate <g> (--command "<cmd>" | --root <repo> [--ref <ref>])
                 what a git hook calls before refusing: exit 0 a valid waiver covered it (it is spent, the gate says
                 «quebrado por ordem do MJRP (dispensa <id>)»), 1 none.
  watch          the watcher (a LaunchAgent in his session, installed by ops/install-service.sh): it puts the Touch ID dialog up by itself
                 for each pending request, once, oldest first (UAT-654). The finger is still the only thing that writes a waiver.
  status         the open waivers and requests.
  keygen         creates the Secure Enclave key once and prints the public key the MJRP commits at
                 `main:apps/control-center/ops/waiver/public-key.txt` of the harness (his commit, his stamp).

A waiver: one or more gates, one scope (the sha256 of an exact command, or a repository and the HEAD it was asked at, and a ref), 10 minutes,
one use per gate. «Not checked» is no waiver: no key on main, no signer, a signature that does not check, all refuse as before.
What this holds: an agent's shortcut and error. What it does not: an agent decided to deceive in the same user, who may edit the hook itself
(the limit CC-ADR-0038 names). Stdlib only; prose in Portuguese.
"""
import argparse
import base64
import fcntl
import hashlib
import json
import os
import re
import secrets
import subprocess
import sys
import time
from datetime import datetime
from pathlib import Path

sys.dont_write_bytecode = True
sys.path[:0] = [d for d in [str(Path(__file__).resolve().parent)] if d not in sys.path]
import _p256  # noqa: E402
import _passkey  # noqa: E402

VALID_SECONDS = 10 * 60
PUBLIC_KEY_PATH = "apps/control-center/ops/waiver/public-key.txt"
SIGNER_SOURCE = "apps/control-center/ops/presence/waiver_sign.swift"
MAX_COMMAND = 400                                    # the dialog shows the whole command: a longer one is not waived
HEARTBEAT_SECONDS = 20                               # the watcher beats this often; `request` trusts a beat younger than 3x this
POLL_SECONDS = 2
MAX_PENDING = 3                                      # open requests at once: more is refused (a flood of dialogs wears the finger down)
MAX_DIALOGS_PER_HOUR = 6                             # what the watcher shows, whatever is in pending/
MAX_WHY = 200                                        # his words in the dialog: short, one line
FUTURE_SLACK = 60                                    # an `asked` further ahead than this is never shown
REQUEST_ID = re.compile(r"^[0-9a-f]{12}$")

# every gate a waiver can name, with the words the Touch ID dialog shows him
GATES = {
    "human-valves": "a trava das válvulas do MJRP (push, --no-verify, core.hooksPath, MAIN_REF_OVERRIDE)",
    "catalog-marks": "a trava dos carimbos e do aceite",
    "deletion": "a trava de apagar",
    "archive": "a trava de arquivar sessão",
    "machine-load": "a trava de carga da máquina",
    "state-first": "a trava do card em andamento",
    "pre-commit": "a trava do commit (pre-commit)",
    "commit-msg": "a trava da mensagem de commit (commit-msg)",
    "pre-merge-commit": "a trava do merge (pre-merge-commit)",
    "reference-transaction": "a trava da main (reference-transaction)",
}
# `--gate commit` is the three a commit meets on its way to a branch: what `--no-verify` used to skip, plus the main's own
GATE_SETS = {"commit": ["pre-commit", "commit-msg", "reference-transaction"],
             "merge": ["pre-merge-commit", "commit-msg", "reference-transaction"]}


class NoWaiver(Exception):
    pass


# --------------------------------------------------------------------------------------------- where things live
def home():
    return _passkey.ACCOUNT_HOME / ".mjrp" / "waivers"


def key_blob():
    return _passkey.cc_home() / "waiver" / "key.blob"


def signer_path():
    return _passkey.cc_home() / "bin" / "waiver-sign"


def _write_json(path, data):
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_name(path.name + f".{os.getpid()}.tmp")
    tmp.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
    os.chmod(tmp, 0o600)
    os.replace(tmp, path)


def _read_json(path):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError):
        return None


def now_text():
    return datetime.now().astimezone().strftime("%Y-%m-%d %H:%M")


# --------------------------------------------------------------------------------------------- the scope
def command_sha(command):
    return hashlib.sha256(command.strip().encode()).hexdigest()


def git_scope(root, ref=None):
    """(common dir, HEAD) of `root`, read with the hook's environment (it names the repository in course)."""
    def rev(*a):
        r = subprocess.run(["git", *a], cwd=str(root), capture_output=True, text=True, check=False)
        return r.stdout.strip() if r.returncode == 0 else ""
    common = rev("rev-parse", "--path-format=absolute", "--git-common-dir")
    head = rev("rev-parse", "-q", "--verify", "HEAD")
    if not common:
        raise NoWaiver(f"{root} não é um repositório git")
    return {"repo": str(Path(common).resolve()), "head": head, "ref": ref or rev("symbolic-ref", "-q", "HEAD")}


def expand_gates(names):
    out = []
    for n in names:
        for g in GATE_SETS.get(n, [n]):
            if g not in GATES:
                raise NoWaiver(f"trava desconhecida: {g} (conhecidas: {', '.join(sorted(GATES))}, ou {', '.join(GATE_SETS)})")
            if g not in out:
                out.append(g)
    return out


def scope_problem(scope):
    """None when the scope is exactly what `request` writes and the command's hash is the hash of the command the dialog SHOWS; else why not."""
    if not isinstance(scope, dict):
        return "escopo ilegível"
    if "command" in scope:
        if set(scope) != {"command", "command_sha256"}:
            return "escopo com campos que o pedido não escreve"
        if scope["command_sha256"] != command_sha(str(scope["command"])):
            return "o comando mostrado não é o que o hash autoriza"
        return None
    if set(scope) - {"repo", "head", "ref"} or "repo" not in scope:
        return "escopo com campos que o pedido não escreve"
    return None


def describe(payload):
    """The sentence of the Touch ID dialog: the gate and the action in his words, never a hash alone."""
    gates = "; ".join(GATES[g] for g in payload["gates"])
    scope = payload["scope"]
    if "command" in scope:
        what = f"o comando: {scope['command']}"
    else:
        what = f"o próximo passo em {Path(scope['repo']).parent.name} ({scope.get('ref') or 'HEAD'} em {scope.get('head', '')[:9]})"
    return f"Dispensar {gates} para {what}. Motivo: {payload['why']}"


# --------------------------------------------------------------------------------------------- the signature
def canonical(payload):
    return json.dumps(payload, sort_keys=True, ensure_ascii=False, separators=(",", ":")).encode()


def public_key():
    """The public key at `main:` of the harness, read with no GIT_* and no replaced objects. NoWaiver when it is not there."""
    r = _passkey._run(["git", "cat-file", "blob", f"main:{PUBLIC_KEY_PATH}"], env=_passkey.clean_env(), cwd=str(_passkey.harness_root()))
    text = r.stdout.decode().strip() if r.returncode == 0 else ""
    if not text:
        raise NoWaiver(f"a chave pública da dispensa não está na main do harness ({PUBLIC_KEY_PATH})")
    return text


def signer_problem():
    binary = signer_path()
    if not (binary.is_file() and os.access(binary, os.X_OK)):
        return f"{binary} não existe: rode o ops/install-service.sh"
    r = _passkey._run(["git", "cat-file", "blob", f"main:{SIGNER_SOURCE}"], env=_passkey.clean_env(), cwd=str(_passkey.harness_root()))
    if r.returncode != 0:
        return "a fonte do assinador não está na main do harness"
    try:
        recorded = binary.with_name(binary.name + ".source-sha256").read_text(encoding="utf-8").strip()
    except OSError:
        recorded = ""
    if recorded != hashlib.sha256(r.stdout).hexdigest():
        return "o assinador instalado difere da fonte na main: rode o ops/install-service.sh"
    return None


def real_verify(payload_bytes, signature):
    """Checked in Python against the key at main: (never by an installed program, which anyone in the user can swap)."""
    return _p256.verify(public_key(), payload_bytes, signature)


def real_sign(_reason, payload_bytes):
    """(exit, signature): exit 0 signed, 2 he refused, 3 unavailable."""
    problem = signer_problem()
    if problem:
        return 3, problem
    try:
        r = subprocess.run([str(signer_path()), "sign", str(key_blob()), base64.b64encode(payload_bytes).decode()],
                           capture_output=True, text=True, timeout=90, check=False)
    except (OSError, subprocess.SubprocessError) as e:
        return 3, str(e)
    return r.returncode, (r.stdout.strip() if r.returncode == 0 else r.stderr.strip())


# --------------------------------------------------------------------------------------------- request and grant
def open_requests(now):
    folder = home() / "pending"
    rows = [_read_json(path) or {} for path in folder.glob("*.json")] if folder.is_dir() else []
    return [r for r in rows if r.get("asked", 0) + VALID_SECONDS >= now]


def request(gates, why, *, command=None, root=None, ref=None, now=None):
    if not why.strip():
        raise NoWaiver("o pedido leva as palavras do MJRP (--why)")
    if len(why.strip()) > MAX_WHY or any(ord(c) < 32 for c in why):
        raise NoWaiver(f"o --why leva até {MAX_WHY} caracteres, numa linha só: é o que o diálogo mostra a ele")
    if (command is None) == (root is None):
        raise NoWaiver("o escopo é um comando (--command) ou um repositório (--root), um dos dois")
    now = int(now or time.time())
    if len(open_requests(now)) >= MAX_PENDING:
        raise NoWaiver(f"já há {MAX_PENDING} pedidos abertos esperando o MJRP: espere o diálogo deles (ou 10 minutos) antes de pedir mais")
    if command is not None and len(command.strip()) > MAX_COMMAND:
        raise NoWaiver(f"o comando passa de {MAX_COMMAND} caracteres: o diálogo do Touch ID não o mostraria inteiro; divida-o")
    scope = {"command": command.strip(), "command_sha256": command_sha(command)} if command is not None else git_scope(root, ref)
    rid = secrets.token_hex(6)
    pending = {"id": rid, "gates": expand_gates(gates), "scope": scope, "why": why.strip(), "asked": now}
    _write_json(home() / "pending" / f"{rid}.json", pending)
    return pending


def grant(rid, *, sign=None, now=None):
    sign = sign or real_sign
    if not REQUEST_ID.match(rid or ""):
        raise NoWaiver("id inválido")
    pending = _read_json(home() / "pending" / f"{rid}.json")
    if not pending:
        raise NoWaiver(f"não há pedido {rid}")
    now = int(now or time.time())
    problem = scope_problem(pending.get("scope"))
    if problem or len(str(pending.get("why", ""))) > MAX_WHY or "\n" in str(pending.get("why", "")):
        raise NoWaiver(f"pedido recusado sem abrir o diálogo: {problem or 'o --why não é o que o pedido escreve'}")
    payload = dict(pending, granted=now, expires=now + VALID_SECONDS, nonce=secrets.token_hex(16))
    payload["reason"] = describe(payload)                # signed with the rest: the dialog the signer shows is what is signed
    code, signature = sign(describe(payload), canonical(payload))
    if code != 0:
        raise NoWaiver("o MJRP não confirmou" if code == 2 else f"o Touch ID não está disponível: {signature}")
    _write_json(home() / "granted" / f"{rid}.json", {"payload": payload, "signature": signature})
    (home() / "pending" / f"{rid}.json").unlink(missing_ok=True)
    ledger({"event": "granted", "id": rid, "gates": payload["gates"], "why": payload["why"], "at": now_text()})
    return payload


def ledger(entry):
    path = home() / "ledger.jsonl"
    path.parent.mkdir(parents=True, exist_ok=True)
    with open(path, "a", encoding="utf-8") as f:
        f.write(json.dumps(entry, ensure_ascii=False) + "\n")


# --------------------------------------------------------------------------------------------- what a gate asks
def _matches(scope, *, command=None, root=None, ref=None, old=None, new=None):
    if command is not None:
        return scope.get("command_sha256") == command_sha(command)
    if root is None or "repo" not in scope:
        return False
    here = git_scope(root, ref)
    if here["repo"] != scope["repo"]:
        return False
    if scope.get("ref") and (ref or here["ref"]) != scope["ref"]:   # another branch or worktree at the same HEAD is another scope
        return False
    if new is not None:
        # the main's gate: only a commit made on top of the HEAD it was asked at (or a merge whose first parent it is), never a reset
        r = subprocess.run(["git", "rev-parse", "-q", "--verify", f"{new}^1"], cwd=str(root), capture_output=True, text=True, check=False)
        if r.stdout.strip() != scope.get("head"):
            return False
    # the HEAD it was asked at: for the main's own gate, the ref's old value (the HEAD before the commit)
    return (old or here["head"]) == scope.get("head")


def passes(gate, *, command=None, root=None, ref=None, old=None, new=None, verify=None, now=None):
    """The waiver id that lets `gate` through for this action, spent now; None when there is none (and then the gate refuses as before).
    Never raises: any doubt is None."""
    verify = verify or real_verify
    try:
        folder = home() / "granted"
        if not folder.is_dir():
            return None
        now = int(now or time.time())
        for path in sorted(folder.glob("*.json")):
            rec = _read_json(path)
            payload = (rec or {}).get("payload") or {}
            if gate not in payload.get("gates", []) or not (payload.get("granted", 0) <= now <= payload.get("expires", 0)):
                continue
            if scope_problem(payload.get("scope")):       # the hash is recomputed from the command the dialog showed
                continue
            try:                                          # one malformed record never hides the valid ones
                if payload.get("reason") != describe({k: v for k, v in payload.items() if k != "reason"}):
                    continue
            except (KeyError, TypeError, AttributeError):
                continue
            if not _matches(payload.get("scope", {}), command=command, root=root, ref=ref, old=old, new=new):
                continue
            if not verify(canonical(payload), rec.get("signature", "")):
                continue
            if not _passkey.consume_nonce(f"waiver:{payload['nonce']}:{gate}", f"waiver {payload['id']}"):
                continue
            ledger({"event": "used", "id": payload["id"], "gate": gate, "why": payload["why"], "at": now_text()})
            return payload["id"]
        return None
    except Exception:  # noqa: BLE001 - a doubt of the waiver is never a pass
        return None


def broken_line(gate, wid):
    return f"  {gate}: quebrado por ordem do MJRP (dispensa {wid})"


def prune(now=None):
    now = int(now or time.time())
    for sub in ("granted", "pending"):
        for path in (home() / sub).glob("*.json") if (home() / sub).is_dir() else []:
            rec = _read_json(path) or {}
            p = rec.get("payload", rec)
            end = p.get("expires") or (p.get("asked", 0) + VALID_SECONDS)
            if end < now:
                path.unlink(missing_ok=True)


# --------------------------------------------------------------------------------------------- the watcher (UAT-654)
def beat(now=None):
    _write_json(home() / "watcher.heartbeat", {"at": int(now or time.time()), "pid": os.getpid()})


_LOCK = []


def watcher_lock():
    """The exclusive lock of the watcher: the fd while this process holds it, None when another watcher does."""
    path = home() / "watcher.lock"
    path.parent.mkdir(parents=True, exist_ok=True)
    fd = open(path, "a")
    try:
        fcntl.flock(fd, fcntl.LOCK_EX | fcntl.LOCK_NB)
    except OSError:
        fd.close()
        return None
    _LOCK.append(fd)
    return fd


def dialogs_left(now):
    """Dialogs the watcher may still show in this hour; a shown one is counted before it opens."""
    rec = _read_json(home() / "dialogs.json") or {}
    recent = [t for t in rec.get("shown", []) if isinstance(t, int) and now - 3600 < t <= now]
    return MAX_DIALOGS_PER_HOUR - len(recent), recent


def watcher_alive(now=None):
    rec = _read_json(home() / "watcher.heartbeat") or {}
    return int(now or time.time()) - rec.get("at", 0) <= 3 * HEARTBEAT_SECONDS


def _close(rid, how, why):
    """A request that will not be shown again: the record leaves `pending/` for `<how>/` and the ledger says it."""
    pending = home() / "pending" / f"{rid}.json"
    rec = _read_json(pending)
    if rec is not None:
        _write_json(home() / how / f"{rid}.json", dict(rec, closed=now_text(), closed_why=why))
    pending.unlink(missing_ok=True)
    ledger({"event": how, "id": rid, "why": why, "at": now_text()})


def grant_and_log(rid, sign=None, now=None):
    """What `grant` does and what the watcher does with his finger: the waiver, the ledger, the line in the repository's log."""
    p = grant(rid, sign=sign, now=now)
    if "repo" in p["scope"]:                         # a command's waiver goes to the ledger only: its repository is not known
        _log_line(Path(p["scope"]["repo"]).parent, p)
    return p


def watch_once(*, sign=None, now=None, one=False):
    """Presents each pending request once, oldest first, one dialog at a time; returns the ids shown. An expired one is skipped;
    a presented one is marked BEFORE the dialog, so a crash, a cancel or a timeout never pops it again (`request` is how to ask
    again); his refusal or an unavailable Touch ID moves it to `declined/`. Only a signature writes a waiver."""
    now = int(now or time.time())
    folder = home() / "pending"
    shown = []
    if not folder.is_dir():
        return shown
    rows = []
    for path in folder.glob("*.json"):
        rec = _read_json(path)
        if rec and REQUEST_ID.match(str(rec.get("id", ""))):
            rows.append((rec.get("asked", 0), rec["id"]))
    for asked, rid in sorted(rows):
        if any((home() / d / f"{rid}.json").exists() for d in ("presented", "declined", "granted")):
            continue                                 # shown, refused or granted once: deleting a marker never reopens it
        if asked > now + FUTURE_SLACK:
            continue                                 # an `asked` from the future never expires: it is never shown
        if asked + VALID_SECONDS < now:
            _close(rid, "expired", "venceu sem ser mostrado")
            continue
        left, recent = dialogs_left(now)
        if left <= 0:
            break                                    # the hour's dialogs are spent: the rest waits (and may expire)
        _write_json(home() / "dialogs.json", {"shown": recent + [now]})
        _write_json(home() / "presented" / f"{rid}.json", {"id": rid, "at": now})
        shown.append(rid)
        try:
            grant_and_log(rid, sign=sign, now=now)
        except NoWaiver as e:
            _close(rid, "declined", str(e))
        except Exception as e:  # noqa: BLE001 - one bad request never stops the watcher
            _close(rid, "declined", f"erro: {e}")
        if one:
            break
    return shown


def watch(sign=None):
    """The loop. Never raises: a LaunchAgent that dies is only restarted, and the `grant` fallback is still there."""
    if watcher_lock() is None:
        print("waiver watch: já há um vigia de pé", file=sys.stderr, flush=True)
        return
    last = 0
    while True:
        try:
            if time.time() - last >= HEARTBEAT_SECONDS:
                beat()
                last = time.time()
            watch_once(sign=sign, one=True)
        except Exception as e:  # noqa: BLE001
            print(f"waiver watch: {e}", file=sys.stderr, flush=True)
        time.sleep(POLL_SECONDS)


# --------------------------------------------------------------------------------------------- the CLI
def _log_line(root, payload):
    """His words and the time, in the repository's log (a line the next commit takes)."""
    log = Path(root) / "docs" / "log.md"
    if not log.is_file():
        return
    with open(log, "a", encoding="utf-8") as f:
        f.write(f"\n## [{now_text()}] decision — dispensa {payload['id']} do MJRP (F385)\n\n"
                f"- Quebrado por ordem do MJRP, com Touch ID: {', '.join(payload['gates'])}. Palavras dele: «{payload['why']}».\n")


def main(argv=None):
    ap = argparse.ArgumentParser(prog="waiver.py")
    sub = ap.add_subparsers(dest="cmd", required=True)
    r = sub.add_parser("request")
    r.add_argument("--gate", action="append", required=True)
    r.add_argument("--why", required=True)
    r.add_argument("--command")
    r.add_argument("--root")
    r.add_argument("--ref")
    g = sub.add_parser("grant")
    g.add_argument("id")
    c = sub.add_parser("check")
    c.add_argument("--gate", required=True)
    c.add_argument("--command")
    c.add_argument("--root")
    c.add_argument("--ref")
    c.add_argument("--old")
    c.add_argument("--new")
    sub.add_parser("watch")
    sub.add_parser("status")
    sub.add_parser("keygen")
    a = ap.parse_args(argv)
    try:
        if a.cmd == "request":
            p = request(a.gate, a.why, command=a.command, root=a.root, ref=a.ref)
            print(f"pedido {p['id']}: {describe(dict(p, nonce=''))}")
            if watcher_alive():
                print("  o diálogo do Touch ID abre sozinho no Mac do MJRP em poucos segundos; sem o dedo, nada é gravado. Para pedir de novo, rode request outra vez.")
            else:
                print("  o vigia do Mac não está de pé (o MJRP roda o ops/install-service.sh); enquanto isso, ele aprova com o dedo: "
                      f"python3 mjrp-scripts/waiver.py grant {p['id']}")
            return 0
        if a.cmd == "watch":
            watch()
            return 0
        if a.cmd == "grant":
            p = grant_and_log(a.id)
            print(f"dispensa {p['id']} valendo por 10 minutos, um uso por trava: {', '.join(p['gates'])}")
            return 0
        if a.cmd == "check":
            wid = passes(a.gate, command=a.command, root=a.root, ref=a.ref, old=a.old, new=a.new)
            if wid:
                print(broken_line(a.gate, wid), file=sys.stderr)
                return 0
            return 1
        if a.cmd == "status":
            prune()
            for sub_ in ("pending", "granted"):
                for path in sorted((home() / sub_).glob("*.json")) if (home() / sub_).is_dir() else []:
                    rec = _read_json(path) or {}
                    p = rec.get("payload", rec)
                    print(f"{sub_}: {p.get('id')} {', '.join(p.get('gates', []))} — {p.get('why', '')[:80]}")
            return 0
        if a.cmd == "keygen":
            if key_blob().exists():
                print(f"a chave já existe em {key_blob()}", file=sys.stderr)
                return 1
            res = _passkey._run([str(signer_path()), "keygen", str(key_blob())])
            if res.returncode != 0:
                print(res.stderr.decode().strip(), file=sys.stderr)
                return res.returncode
            print(res.stdout.decode().strip())
            print(f"  o MJRP grava esta linha em {PUBLIC_KEY_PATH} e a commita na main, com o carimbo dele", file=sys.stderr)
            return 0
    except (NoWaiver, _passkey.Unevaluable) as e:
        print(f"waiver: {e}", file=sys.stderr)
        return 1
    return 2


if __name__ == "__main__":
    sys.exit(main())
