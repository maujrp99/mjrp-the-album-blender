#!/usr/bin/env python3
# cópia carimbada do MJRP Harness · versão 2026-12-13 · fonte 37ba7f7eb · não edite aqui — edite no harness e rode `new_project.py --refresh-kernel`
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
                 It also reads the iPhone's answers (`adopt_passkey`).
  The iPhone (UAT-658, CC-ADR-0071): `request` also opens a card of kind `waiver` in «Aprovar de longe», with the same sentence the Touch ID
                 dialog shows, and tells the agent to send him the link by the Claude app's notification. His Face ID there leaves a record the
                 server checked; this script checks it again with `passkey-verify` before it counts. Whichever comes first, the Mac or the
                 iPhone, is the waiver; the other closes (one `granted/<id>.json`, claimed with O_EXCL: one waiver, one nonce per gate).
                 Only the watcher reads the iPhone's answer, never a gate. F388 (CC-ADR-0072): the passkey waives what the Touch ID waives,
                 every gate, the main, the merge and the push included. The one exception (CC-ADR-0072 § 4): a passkey never changes
                 its own list (`apps/control-center/ops/passkeys/`), so it does not give a command that names the list or switches every
                 hook off (the main's valve, `core.hooksPath`), nor a commit, merge or move of a ref that changes the list
                 (`touches_passkey_list`). The same act by the gate's own waiver (reference-transaction, by repository) goes.
  status        the open waivers and requests.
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
import socket
import subprocess
import sys
import time
import unicodedata
from datetime import datetime
from pathlib import Path

sys.dont_write_bytecode = True
sys.path[:0] = [d for d in [str(Path(__file__).resolve().parent)] if d not in sys.path]
import _p256  # noqa: E402
import _passkey  # noqa: E402

VALID_SECONDS = 30 * 60                              # UAT-660: a request and a waiver last 30 minutes (the card's and the signature's too)
EXPIRED_KEPT_SECONDS = 24 * 3600                     # how long `wait` and the page still know a request that lapsed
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
PASSKEY_KIND = "waiver"                              # the kind of the remote approval (CC-ADR-0071)
PASSKEY_PROJECT = _passkey.HARNESS_PROJECT           # the waivers are the account's: their card is the harness's, in a child too
# F388 (CC-ADR-0072): the passkey waives what the Touch ID waives, the main included. Its one exception (§ 4): enrolling or revoking a passkey
# stays on the Mac, so a passkey waiver never changes the key list, nor gives a command that names it or switches every hook off (past it,
# nothing holds the exception). Compared folded (`fold`): this disk reads `OPS/Passkeys` as `ops/passkeys`.
PASSKEY_LIST_DIR = _passkey.LIST_PATH.rsplit("/", 1)[0] + "/"     # apps/control-center/ops/passkeys/
PASSKEY_ONLY_ON_MAC_WORDS = ("ops/passkeys", "main_ref_override", "hookspath")
BRANCH_REF = re.compile(r"refs/heads/[A-Za-z0-9._/-]{1,200}")
HEAD_SHA = re.compile(r"(?:[0-9a-f]{40}|[0-9a-f]{64})?")
CONTROL = re.compile("[\x00-\x1f\x7f-\x9f  ‎‏‪-‮⁦-⁩]")  # C0, DEL, C1, line separators, direction marks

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
    "stop": "a trava do fim de turno (stop_gate)",
    "tracking-writer": "a trava do escritor único do tracking (tracking_writer_check)",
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


def _claim(path, data):
    """Writes `path` only if it is not there (the first proof wins): True when this call wrote it."""
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_name(path.name + f".{os.getpid()}.claim")
    tmp.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")
    os.chmod(tmp, 0o600)
    try:
        os.link(tmp, path)
        return True
    except FileExistsError:
        return False
    finally:
        tmp.unlink(missing_ok=True)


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


def why_problem(why):
    why = str(why)
    if not why.strip():
        return "o pedido leva as palavras do MJRP (--why)"
    if len(why.strip()) > MAX_WHY or CONTROL.search(why):
        return f"o --why leva até {MAX_WHY} caracteres, numa linha só, sem caracteres de controle nem marcas de direção: é o que o diálogo mostra a ele"
    return None


def request_problem(pending):
    """None when a pending request (written by `request` or by hand) is within the ceilings `request` holds: the scope, the words, the length
    of the command. The Touch ID and the passkey read it through this one door (the security recheck's P2-2)."""
    if not isinstance(pending, dict) or not REQUEST_ID.match(str(pending.get("id", ""))) or not isinstance(pending.get("gates"), list):
        return "pedido ilegível"
    problem = scope_problem(pending.get("scope")) or why_problem(pending.get("why", ""))
    if problem:
        return problem
    scope = pending["scope"]
    command = scope.get("command")
    if command is not None and (len(str(command)) > MAX_COMMAND or CONTROL.search(str(command))):
        return f"o comando passa de {MAX_COMMAND} caracteres ou traz caracteres de controle: o diálogo não o mostraria como é"
    if "repo" in scope:
        repo, ref, head = scope.get("repo"), scope.get("ref", ""), scope.get("head", "")
        if not isinstance(repo, str) or len(repo) > MAX_COMMAND or CONTROL.search(repo):
            return "o caminho do repositório não se mostra como é"
        if not isinstance(ref, str) or (ref and not BRANCH_REF.fullmatch(ref)) or not isinstance(head, str) or not HEAD_SHA.fullmatch(head):
            return "o ref ou o HEAD do pedido não são os que o git escreve"
    return None


def describe(payload):
    """The sentence of the Touch ID dialog: the gate and the action in his words, never a hash alone."""
    gates = "; ".join(GATES[g] for g in payload["gates"])
    scope = payload["scope"]
    if "command" in scope:
        what = f"o comando: {scope['command']}"
    else:
        # the whole path of the repository (UAT-658, third security recheck), and the main's gate says it moves the ref anywhere (F385)
        if "reference-transaction" in payload["gates"] and scope.get("ref"):
            what = (f"mover {scope['ref'].removeprefix('refs/heads/')} em {Path(scope['repo']).parent} de {scope.get('head', '')} "
                    "para onde o próximo comando levar")
        else:
            what = f"o próximo passo em {Path(scope['repo']).parent} ({scope.get('ref') or 'HEAD'} em {scope.get('head', '')})"
    return f"Dispensar {gates} para {what}. Motivo: {payload['why']}"


# --------------------------------------------------------------------------------------------- the iPhone (UAT-658, CC-ADR-0071)
def remote_id(rid):
    """The id of the card of a waiver request in `approvals/` (16 hex, as a remote request's): derived, so nothing else needs to record it."""
    return hashlib.sha256(f"waiver:{rid}".encode()).hexdigest()[:16]


def card_request(pending):
    """The request as the card shows it: its fields and the sentence of the Touch ID dialog. Its bytes are what the Face ID signs."""
    body = {k: pending[k] for k in ("id", "gates", "scope", "why", "asked")}
    return dict(body, phrase=describe(body))


def request_subject(pending):
    return hashlib.sha256(canonical(card_request(pending))).hexdigest()


def listener():
    """(host, port) of the Control Center's second listener when it is up now, else None (the reading of `remote_approval.listener`)."""
    try:
        data = json.loads((_passkey.approvals_dir() / "listener.json").read_text(encoding="utf-8"))
        host, port = data["host"], int(data["port"])
        socket.create_connection(("127.0.0.1", port), timeout=1).close()
    except (OSError, ValueError, KeyError, TypeError):
        return None
    return host, port


def fold(text):
    """How this disk compares names (APFS, `core.ignorecase`): NFC and casefolded. `MJRP-Scripts` is `mjrp-scripts`; `Main` is `main`."""
    return unicodedata.normalize("NFC", str(text)).casefold()


def on_the_list(path):
    """Whether `path` (relative to a repository) is inside the passkey's key list folder, as this disk compares names."""
    return fold(str(path)).startswith(PASSKEY_LIST_DIR)


def touches_passkey_list(root, old=None, new=None):
    """Whether the step in course changes the passkey's key list (CC-ADR-0072 § 4): the move of a ref from `old` to `new`, or else the commit
    or merge in course (the index over HEAD). Plumbing only, with the repository's code switched off; a doubt is True."""
    if old and new:
        argv = ["git", "-c", "core.fsmonitor=false", "diff", "--no-renames", "--no-ext-diff", "--no-textconv", "--name-only", "-z", old, new]
    else:
        argv = ["git", "-c", "core.fsmonitor=false", "diff-index", "--cached", "--no-renames", "--no-ext-diff", "--no-textconv", "--name-only",
                "-z", "HEAD"]
    try:
        r = subprocess.run(argv, cwd=str(root), capture_output=True, text=True, check=False, timeout=10)
    except (OSError, subprocess.SubprocessError):
        return True
    if r.returncode != 0:
        return True
    return any(on_the_list(p) for p in r.stdout.split("\0") if p)


def passkey_problem(pending):
    """Why the iPhone cannot give this request, or None (F388, CC-ADR-0072: what the Touch ID gives, the passkey gives). The one exception:
    a command that names the passkey's key list or switches every hook off; what a repository's step changes is checked at the use."""
    gates, scope = pending.get("gates") or [], pending.get("scope") or {}
    if not gates:
        return "pedido sem trava"
    if "command" in scope:
        said = fold(scope["command"])
        if any(word in said for word in PASSKEY_ONLY_ON_MAC_WORDS):
            return ("o comando toca a lista das passkeys ou desliga todas as travas (a válvula da main, core.hooksPath): cadastrar e revogar a "
                    "passkey ficam no Mac; para mover a main pelo iPhone, peça a dispensa da trava da main (--gate reference-transaction --root)")
    return None


def _write_card(pending, up):
    """Writes the card of this request in `approvals/pending/`, once (`O_EXCL`); {id, link}."""
    rid16 = remote_id(pending["id"])
    body = {"id": rid16, "kind": PASSKEY_KIND, "scope": pending["id"], "project": PASSKEY_PROJECT, "subject": request_subject(pending),
            "waiver": card_request(pending), "created_at": pending["asked"], "expires_at": pending["asked"] + VALID_SECONDS}
    folder = _passkey.approvals_dir() / "pending"
    folder.mkdir(parents=True, exist_ok=True)
    fd = os.open(folder / f"{rid16}.json", os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    with os.fdopen(fd, "w", encoding="utf-8") as f:
        json.dump(body, f, ensure_ascii=False)
    return {"id": rid16, "link": f"https://{up[0]}/remote/login?request={rid16}"}


def open_remote(pending):
    """Opens the card of this request in «Aprovar de longe»: {id, link}, or None when the iPhone cannot get it (no second listener, or a
    request only the Touch ID gives: `passkey_problem`). Never raises: the Mac's way stays."""
    try:
        if request_problem(pending) or passkey_problem(pending):
            return None
        up = listener()
        return _write_card(pending, up) if up else None
    except Exception:  # noqa: BLE001 - the iPhone's way is an addition: its failure leaves the Mac's
        return None


def remote_state(rid):
    """'signed', 'declined', 'open' or None (no card) of the card of this request."""
    rid16, base = remote_id(rid), _passkey.approvals_dir()
    if (base / "signed" / f"{rid16}.json").is_file():
        return "signed"
    if (base / "declined" / f"{rid16}.json").is_file():
        return "declined"
    return "open" if (base / "pending" / f"{rid16}.json").is_file() else None


def close_remote(rid, why):
    """The Mac gave it: the card leaves the iPhone's list, marked as the agent's discard, never as his refusal."""
    try:
        if remote_state(rid) != "open":
            return
        rid16 = remote_id(rid)
        body = _read_json(_passkey.approvals_dir() / "pending" / f"{rid16}.json") or {}
        _write_json(_passkey.approvals_dir() / "declined" / f"{rid16}.json",
                    {"id": rid16, "kind": PASSKEY_KIND, "at": int(time.time()), "expires_at": int(body.get("expires_at", 0)),
                     "discarded_by": "waiver", "why": why})
    except Exception:  # noqa: BLE001
        pass


def _passkey_keys():
    """The key list at `main:` of the harness, proven to be the harness's, with the installed verifier built from `main:`. Unevaluable else."""
    _passkey.harness_root()
    problem = _passkey.verifier_problem()
    if problem:
        raise _passkey.Unevaluable(problem)
    keys = _passkey.read_list()
    if not keys:
        raise _passkey.Unevaluable("a lista de chaves da main está vazia")
    return keys


def real_passkey_check(record, expect, now):
    """The one verifier of the passkey (`passkey-verify`), against the list at `main:`. Anything not evaluated is False."""
    try:
        return _passkey.verify(record, expect, _passkey_keys(), int(now))[0] == 0
    except _passkey.Unevaluable:
        return False


passkey_check = None                                 # the selftest's stand-in; None is the real one


def _passkey_ok(request_, record, now):
    """True when `record` is his Face ID over exactly this request, now: the claims, then the one verifier."""
    expect = {"kind": PASSKEY_KIND, "scope": request_["id"], "project": PASSKEY_PROJECT, "subject": request_subject(request_)}
    claims = _passkey.payload_of(record) or {}
    if any(str(claims.get(k)) != str(v) for k, v in expect.items()):
        return False
    if not (int(claims.get("issued_at", 0)) <= now <= int(claims.get("expires_at", 0))):
        return False
    return bool((passkey_check or real_passkey_check)(record, expect, now))


def adopt_passkey(now=None):
    """The iPhone's answers, read into the waivers: a signed card that checks becomes the waiver of its request (when the Mac has not given it
    first); a card he declined closes the request. Returns the ids adopted. Never raises."""
    now = int(now or time.time())
    adopted = []
    folder = home() / "pending"
    for path in sorted(folder.glob("*.json")) if folder.is_dir() else []:
        try:
            pending = _read_json(path) or {}
            rid = str(pending.get("id", ""))
            if not REQUEST_ID.match(rid) or scope_problem(pending.get("scope")):
                continue
            state = remote_state(rid)
            if state == "declined":
                body = _read_json(_passkey.approvals_dir() / "declined" / f"{remote_id(rid)}.json") or {}
                if body.get("discarded_by") != "waiver":
                    _close(rid, "declined", "recusado no iPhone")
                continue
            if state != "signed" or (home() / "granted" / f"{rid}.json").exists():
                continue
            record = _read_json(_passkey.approvals_dir() / "signed" / f"{remote_id(rid)}.json") or {}
            if request_problem(pending) or passkey_problem(pending) or not _passkey_ok(pending, record, now):
                continue
            claims = _passkey.payload_of(record) or {}
            payload = {"id": rid, "gates": pending["gates"], "why": pending["why"], "granted": int(claims["issued_at"]),
                       "expires": int(claims["expires_at"])}   # what `status` and `prune` read; the proof is the record
            if not _claim(home() / "granted" / f"{rid}.json",
                          {"proof": "passkey", "request": card_request(pending), "record": record, "payload": payload}):
                continue
            path.unlink(missing_ok=True)
            ledger({"event": "granted", "proof": "passkey", "id": rid, "gates": pending["gates"], "why": pending["why"], "at": now_text()})
            if "repo" in pending["scope"]:
                _log_line(Path(pending["scope"]["repo"]).parent, payload, how="pelo iPhone, com a passkey")
            adopted.append(rid)
        except Exception:  # noqa: BLE001 - one bad card never hides the others
            continue
    return adopted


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
    if why_problem(why):
        raise NoWaiver(why_problem(why))
    if (command is None) == (root is None):
        raise NoWaiver("o escopo é um comando (--command) ou um repositório (--root), um dos dois")
    now = int(now or time.time())
    if len(open_requests(now)) >= MAX_PENDING:
        raise NoWaiver(f"já há {MAX_PENDING} pedidos abertos esperando o MJRP: espere o diálogo deles (ou 30 minutos) antes de pedir mais")
    if command is not None and len(command.strip()) > MAX_COMMAND:
        raise NoWaiver(f"o comando passa de {MAX_COMMAND} caracteres: o diálogo do Touch ID não o mostraria inteiro; divida-o")
    scope = {"command": command.strip(), "command_sha256": command_sha(command)} if command is not None else git_scope(root, ref)
    rid = secrets.token_hex(6)
    pending = {"id": rid, "gates": expand_gates(gates), "scope": scope, "why": why.strip(), "asked": now}
    _write_json(home() / "pending" / f"{rid}.json", pending)
    return dict(pending, remote=open_remote(pending))


def grant(rid, *, sign=None, now=None):
    sign = sign or real_sign
    if not REQUEST_ID.match(rid or ""):
        raise NoWaiver("id inválido")
    pending = _read_json(home() / "pending" / f"{rid}.json")
    if not pending:
        raise NoWaiver(f"não há pedido {rid}")
    if (home() / "granted" / f"{rid}.json").exists():
        raise NoWaiver(f"o pedido {rid} já foi dado pelo iPhone")
    now = int(now or time.time())
    problem = request_problem(pending)
    if problem:
        raise NoWaiver(f"pedido recusado sem abrir o diálogo: {problem}")
    payload = dict(pending, granted=now, expires=now + VALID_SECONDS, nonce=secrets.token_hex(16))
    payload["reason"] = describe(payload)                # signed with the rest: the dialog the signer shows is what is signed
    code, signature = sign(describe(payload), canonical(payload))
    if code != 0:
        raise NoWaiver("o MJRP não confirmou" if code == 2 else f"o Touch ID não está disponível: {signature}")
    if not _claim(home() / "granted" / f"{rid}.json", {"proof": "enclave", "payload": payload, "signature": signature}):
        raise NoWaiver(f"o pedido {rid} já foi dado pelo iPhone enquanto o diálogo estava aberto")
    (home() / "pending" / f"{rid}.json").unlink(missing_ok=True)
    close_remote(rid, "dado no Mac, com o Touch ID")
    ledger({"event": "granted", "proof": "enclave", "id": rid, "gates": payload["gates"], "why": payload["why"], "at": now_text()})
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
    # the main's gate (new given): the Touch ID waiver passes ANY move of the ref whose old value is the HEAD it was asked at
    # (fast-forward of any length, merge, reset, rebase result); the old-value check below is the only bound (F385, MJRP 2026-12-01)
    # the HEAD it was asked at: for the main's own gate, the ref's old value (the HEAD before the commit)
    return (old or here["head"]) == scope.get("head")


def passes(gate, *, command=None, root=None, ref=None, old=None, new=None, verify=None, now=None):
    """The waiver id that lets `gate` through for this action, spent now; None when there is none (and then the gate refuses as before).
    Never raises: any doubt is None."""
    verify = verify or real_verify
    try:
        now = int(now or time.time())                    # no adoption here: only the watcher reads the iPhone's answers (P2-4)
        folder = home() / "granted"
        if not folder.is_dir():
            return None
        for path in sorted(folder.glob("*.json")):
            rec = _read_json(path)
            if (rec or {}).get("proof") == "passkey":
                wid = _passkey_passes(rec, gate, now, command=command, root=root, ref=ref, old=old, new=new)
                if wid:
                    return wid
                continue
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


def _passkey_passes(rec, gate, now, *, command=None, root=None, ref=None, old=None, new=None):
    """A waiver given from the iPhone, checked again at its use: the request it covers, the scope, the roots, the signature, one use."""
    try:
        card, record = rec.get("request") or {}, rec.get("record") or {}
        plain = {k: card[k] for k in ("id", "gates", "scope", "why", "asked")}
        if card.get("phrase") != describe(plain) or gate not in plain["gates"] or request_problem(plain) or passkey_problem(plain):
            return None
        if not _matches(plain["scope"], command=command, root=root, ref=ref, old=old, new=new):
            return None
        if root is not None and touches_passkey_list(root, old, new):
            return None                              # CC-ADR-0072 § 4: a passkey never changes its own list
        if not _passkey_ok(plain, record, now):
            return None
        nonce = (_passkey.payload_of(record) or {}).get("nonce")
        if not nonce or not _passkey.consume_nonce(f"waiver:{nonce}:{gate}", f"waiver {plain['id']} (passkey)"):
            return None
        ledger({"event": "used", "proof": "passkey", "id": plain["id"], "gate": gate, "why": plain["why"], "at": now_text()})
        return plain["id"]
    except Exception:  # noqa: BLE001 - a doubt of the waiver is never a pass
        return None


def broken_line(gate, wid):
    return f"  {gate}: quebrado por ordem do MJRP (dispensa {wid})"


def prune(now=None):
    """Drops what lapsed. A request that lapsed is moved to `expired/` (UAT-660), never dropped silently: `wait` and `renew` still know it."""
    now = int(now or time.time())
    for sub in ("granted", "pending"):
        for path in (home() / sub).glob("*.json") if (home() / sub).is_dir() else []:
            rec = _read_json(path) or {}
            p = rec.get("payload", rec)
            end = p.get("expires") or (p.get("asked", 0) + VALID_SECONDS)
            if end < now:
                if sub == "pending" and rec.get("id") and not any((home() / d / path.name).exists() for d in ("expired", "declined", "granted")):
                    _write_json(home() / "expired" / path.name, dict(rec, closed=now_text(), closed_at=int(end), closed_why="venceu"))
                path.unlink(missing_ok=True)
    folder = home() / "notes"                        # UAT-731: a note lives as long as the request it explains could
    for path in folder.glob("*.json") if folder.is_dir() else []:
        if int((_read_json(path) or {}).get("at", 0)) + VALID_SECONDS + EXPIRED_KEPT_SECONDS < now:
            path.unlink(missing_ok=True)
    folder = home() / "expired"
    for path in folder.glob("*.json") if folder.is_dir() else []:
        rec = _read_json(path) or {}
        if int(rec.get("closed_at", rec.get("asked", 0) + VALID_SECONDS)) + EXPIRED_KEPT_SECONDS < now:
            path.unlink(missing_ok=True)


def request_state(rid, now=None):
    """UAT-660: (state, detail) of a request: 'respondido' (by iPhone or Mac), 'recusado', 'vencido', 'aberto' or 'inexistente'."""
    now = int(now or time.time())
    if not REQUEST_ID.match(rid or ""):
        return "inexistente", "id inválido"
    granted = _read_json(home() / "granted" / f"{rid}.json")
    if granted:
        by = "iPhone, com a passkey" if granted.get("proof") == "passkey" else "Mac, com o Touch ID"
        return "respondido", by
    declined = _read_json(home() / "declined" / f"{rid}.json")
    if declined:
        return "recusado", declined.get("closed_why", "")
    if (home() / "expired" / f"{rid}.json").is_file():
        return "vencido", ""
    pending = _read_json(home() / "pending" / f"{rid}.json")
    if pending:
        if pending.get("asked", 0) + VALID_SECONDS < now:
            return "vencido", ""
        if note_of(rid):                             # UAT-731: why the Mac's dialog did not open, said by the watcher
            return "aberto", note_of(rid)
        if not watcher_alive(now):
            return "aberto", f"o vigia do Mac não está de pé: o diálogo não abre sozinho (o MJRP aprova com `waiver.py grant {rid}` ou pelo iPhone)"
        return "aberto", ""
    return "inexistente", "nenhum registro deste pedido nesta máquina"


def wait(rid, timeout, *, poll=POLL_SECONDS, now=None, sleep=time.sleep):
    """UAT-660: waits until the request is answered, refused or expired; (state, detail). `timeout` seconds without an end is 'aberto'."""
    end = time.time() + timeout
    while True:
        state, detail = request_state(rid, now)
        if state != "aberto" or time.time() >= end:
            return state, detail
        sleep(poll)


def renew(rid, *, now=None):
    """UAT-660: the same request, asked again after it lapsed or was refused (a new id, a new card and link)."""
    old = _read_json(home() / "expired" / f"{rid}.json") or _read_json(home() / "declined" / f"{rid}.json")
    if not old or not REQUEST_ID.match(rid or ""):
        raise NoWaiver(f"o pedido {rid} não venceu nem foi recusado: nada a renovar")
    now = int(now or time.time())
    if len(open_requests(now)) >= MAX_PENDING:
        raise NoWaiver(f"já há {MAX_PENDING} pedidos abertos esperando o MJRP")
    new_id = secrets.token_hex(6)
    pending = {"id": new_id, "gates": old["gates"], "scope": old["scope"], "why": old["why"], "asked": now}
    if request_problem(pending):
        raise NoWaiver(f"pedido recusado: {request_problem(pending)}")
    _write_json(home() / "pending" / f"{new_id}.json", pending)
    return dict(pending, remote=open_remote(pending))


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
    """Dialogs the watcher may still show in this hour; a shown one is counted before it opens. A dialog he signed gives its slot back
    (`release_dialog`, UAT-731): the cap bounds the dialogs that wear the finger down (refused, cancelled, timed out), not his own yeses."""
    rec = _read_json(home() / "dialogs.json") or {}
    recent = [t for t in rec.get("shown", []) if isinstance(t, int) and now - 3600 < t <= now]
    return MAX_DIALOGS_PER_HOUR - len(recent), recent


def release_dialog(at):
    """UAT-731: the dialog shown at `at` was signed: its slot in the hour's cap is given back (one occurrence)."""
    rec = _read_json(home() / "dialogs.json") or {}
    shown = [t for t in rec.get("shown", []) if isinstance(t, int)]
    if at in shown:
        shown.remove(at)
        _write_json(home() / "dialogs.json", {"shown": shown})


def next_dialog_text(recent):
    """When the first slot of the hour's cap frees, as HH:MM local."""
    return datetime.fromtimestamp(min(recent) + 3600).astimezone().strftime("%H:%M") if recent else "agora"


def note(rid, text, now=None):
    """UAT-731: why the Mac's dialog did not open (or failed) for a request still open; `wait` and `request_state` show it."""
    _write_json(home() / "notes" / f"{rid}.json", {"id": rid, "at": int(now or time.time()), "text": text})


def note_of(rid):
    return (_read_json(home() / "notes" / f"{rid}.json") or {}).get("text", "")


def _silent(_rid, _kind, _text):
    return None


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
        _log_line(Path(p["scope"]["repo"]).parent, p, how="com Touch ID")
    return p


def watch_once(*, sign=None, now=None, one=False, say=None):
    """Presents each pending request once, oldest first, one dialog at a time; returns the ids shown. An expired one is skipped;
    a presented one is marked BEFORE the dialog, so a crash, a cancel or a timeout never pops it again (`request` is how to ask
    again); his refusal or an unavailable Touch ID moves it to `declined/`. Only a signature writes a waiver.
    `say(rid, kind, text)` hears each request seen and each outcome (UAT-731: the watcher's log line; `watch` dedupes it)."""
    say = say or _silent
    now = int(now or time.time())
    adopt_passkey(now)                                   # UAT-658: what the iPhone answered first is not put up on the Mac
    folder = home() / "pending"
    shown = []
    if not folder.is_dir():
        return shown
    rows = []
    for path in folder.glob("*.json"):
        rec = _read_json(path)
        if rec and REQUEST_ID.match(str(rec.get("id", ""))):
            rows.append((rec.get("asked", 0), rec["id"], rec.get("gates") if isinstance(rec.get("gates"), list) else []))
    for asked, rid, gates in sorted(rows):
        if any((home() / d / f"{rid}.json").exists() for d in ("presented", "declined", "granted")):
            continue                                 # shown, refused or granted once: deleting a marker never reopens it
        if asked > now + FUTURE_SLACK:
            continue                                 # an `asked` from the future never expires: it is never shown
        if asked + VALID_SECONDS < now:
            _close(rid, "expired", "venceu sem ser mostrado")  # keeps the record: `wait` says vencido
            say(rid, "expired", f"pedido {rid} venceu sem ser mostrado")
            continue
        say(rid, "seen", f"pedido {rid} visto ({', '.join(map(str, gates))})")
        left, recent = dialogs_left(now)
        if left <= 0:                                # the hour's dialogs are spent: the rest waits (and may expire)
            why = (f"o teto de {MAX_DIALOGS_PER_HOUR} diálogos sem resposta por hora no Mac está cheio; "
                   f"o diálogo do Touch ID abre às {next_dialog_text(recent)} (ou o MJRP responde pelo iPhone)")
            note(rid, why, now)                      # UAT-731: never silent: `wait` shows it and the log says it
            say(rid, "held", f"pedido {rid} em espera: {why}")
            break
        _write_json(home() / "dialogs.json", {"shown": recent + [now]})
        _write_json(home() / "presented" / f"{rid}.json", {"id": rid, "at": now})
        shown.append(rid)
        (home() / "notes" / f"{rid}.json").unlink(missing_ok=True)   # the dialog is up now: an old «em espera» no longer holds
        say(rid, "dialog", f"pedido {rid}: diálogo do Touch ID aberto no Mac")
        try:
            grant_and_log(rid, sign=sign, now=now)
            release_dialog(now)                      # UAT-731: his yes does not spend the hour's cap
            say(rid, "granted", f"pedido {rid}: dado no Mac, com o Touch ID")
        except NoWaiver as e:
            if (home() / "granted" / f"{rid}.json").exists():
                say(rid, "granted", f"pedido {rid}: dado pelo iPhone enquanto o diálogo estava aberto")
                continue                             # the iPhone gave it while the dialog was up
            if remote_state(rid) in ("open", "signed"):
                # UAT-658: no finger on the Mac (he is away, the screen locked) leaves the iPhone's card standing until it expires
                ledger({"event": "mac_failed", "id": rid, "why": str(e), "at": now_text()})
                note(rid, f"o diálogo do Mac não deu a dispensa ({e}); o pedido segue aberto no iPhone", now)
                say(rid, "mac_failed", f"pedido {rid}: o diálogo do Mac não deu a dispensa ({e}); segue aberto no iPhone")
            else:
                _close(rid, "declined", str(e))
                say(rid, "declined", f"pedido {rid}: recusado no Mac ({e})")
        except Exception as e:  # noqa: BLE001 - one bad request never stops the watcher
            _close(rid, "declined", f"erro: {e}")
            say(rid, "error", f"pedido {rid}: erro ao abrir o diálogo ({e})")
        if one:
            break
    return shown


def own_stamp():
    """What identifies the code this process runs: the size and the mtime of this file (and of the verifier it imports)."""
    out = []
    for f in (__file__, _passkey.__file__):
        try:
            st = os.stat(f)
            out.append((st.st_mtime_ns, st.st_size))
        except OSError:
            out.append(None)
    return tuple(out)


def log(text):
    """One dated line in the watcher's log (the LaunchAgent sends stderr to ~/Library/Logs/mjrp-waiver-watch.log)."""
    print(f"[{now_text()}] waiver watch: {text}", file=sys.stderr, flush=True)


def deduped_say(said=None):
    """UAT-731: a `say` for `watch_once` that logs each (request, kind, text) once, so a request held by the cap is not logged every poll."""
    said = set() if said is None else said

    def say(rid, kind, text):
        if (rid, kind, text) not in said:
            said.add((rid, kind, text))
            log(text)
    return say


def watch(sign=None):
    """The loop. Never raises: a LaunchAgent that dies is only restarted, and the `grant` fallback is still there."""
    if watcher_lock() is None:
        log("já há um vigia de pé")
        return
    last, mine, say = 0, own_stamp(), deduped_say()
    log(f"de pé (pid {os.getpid()}, pedidos em {home() / 'pending'})")
    while True:
        if own_stamp() != mine:                      # UAT-660: this file changed under the watcher (a merge): leave, and launchd reopens it new
            log("waiver.py mudou; saindo para o launchd reabrir")
            return
        try:
            if time.time() - last >= HEARTBEAT_SECONDS:
                beat()
                last = time.time()
            watch_once(sign=sign, one=True, say=say)
        except Exception as e:  # noqa: BLE001
            log(f"erro no laço: {e}")
        time.sleep(POLL_SECONDS)


# --------------------------------------------------------------------------------------------- the CLI
def _log_line(root, payload, how="com Touch ID"):
    """His words, the time and how he gave it, in the repository's log (a line the next commit takes)."""
    log = Path(root) / "docs" / "log.md"
    if not log.is_file():
        return
    with open(log, "a", encoding="utf-8") as f:
        f.write(f"\n## [{now_text()}] decision — dispensa {payload['id']} do MJRP (F385)\n\n"
                f"- Quebrado por ordem do MJRP, {how}: {', '.join(payload['gates'])}. Palavras dele: «{payload['why']}».\n")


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
    w = sub.add_parser("wait")
    w.add_argument("id")
    w.add_argument("--timeout", type=int, default=VALID_SECONDS + 60)
    rn = sub.add_parser("renew")
    rn.add_argument("id")
    sub.add_parser("status")
    sub.add_parser("keygen")
    a = ap.parse_args(argv)
    try:
        if a.cmd == "request":
            p = request(a.gate, a.why, command=a.command, root=a.root, ref=a.ref)
            print(f"pedido {p['id']}: {describe(dict(p, nonce=''))}")
            if "archive" in a.gate:
                print('  dispensa de arquivar: use --command \'{"session_id": "<id>"}\' (só o id da sessão; campos que o app soma não contam)')
            remote = p.get("remote")
            if remote:
                print(f"  pelo iPhone, com a passkey: {remote['link']}")
                print("  agente: mande AGORA ao MJRP uma notificação pelo app do Claude (a ferramenta PushNotification), com a frase do pedido e "
                      "este link; o link só abre na Tailscale dele. Vale o primeiro que chegar: o Touch ID no Mac ou a passkey no iPhone "
                      "(a do iPhone vale quando o vigia do Mac a lê, em até um minuto e meio).")
            else:
                why = passkey_problem(p) or "o segundo ouvinte do Control Center não está no ar"
                print(f"  o iPhone não recebe este pedido ({why}): só o Touch ID no Mac o dispensa.")
            print(f"  agente: espere o fim com `python3 mjrp-scripts/waiver.py wait {p['id']} --timeout 600` (exit 0 respondido, 1 recusado, "
                  f"4 vencido, 5 ainda aberto; vencido: `waiver.py renew {p['id']}` pede de novo). O pedido vale 30 minutos.")
            left, recent = dialogs_left(int(time.time()))
            if watcher_alive() and left <= 0:          # UAT-731: never promise «em poucos segundos» when the cap holds the dialog
                print(f"  o teto de {MAX_DIALOGS_PER_HOUR} diálogos sem resposta por hora no Mac está cheio: o diálogo do Touch ID abre às "
                      f"{next_dialog_text(recent)}; até lá, o MJRP responde pelo iPhone. Sem o dedo, nada é gravado.")
            elif watcher_alive():
                print("  o diálogo do Touch ID abre sozinho no Mac do MJRP em poucos segundos; sem o dedo, nada é gravado. Para pedir de novo, rode request outra vez.")
            else:
                print("  o vigia do Mac não está de pé (o MJRP roda o ops/install-service.sh); enquanto isso, ele aprova com o dedo: "
                      f"python3 mjrp-scripts/waiver.py grant {p['id']}")
            return 0
        if a.cmd == "watch":
            watch()
            return 0
        if a.cmd == "wait":
            state, detail = wait(a.id, a.timeout)
            print(f"pedido {a.id}: {state}" + (f" ({detail})" if detail else ""))
            return {"respondido": 0, "recusado": 1, "inexistente": 1, "vencido": 4}.get(state, 5)
        if a.cmd == "renew":
            p = renew(a.id)
            print(f"pedido {p['id']} (renovação de {a.id}): {describe(dict(p, nonce=''))}")
            if p.get("remote"):
                print(f"  pelo iPhone, com a passkey: {p['remote']['link']}")
            print(f"  espere com: python3 mjrp-scripts/waiver.py wait {p['id']} --timeout 600")
            return 0
        if a.cmd == "grant":
            p = grant_and_log(a.id)
            print(f"dispensa {p['id']} valendo por 30 minutos, um uso por trava: {', '.join(p['gates'])}")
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
