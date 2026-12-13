#!/usr/bin/env python3
# cópia carimbada do MJRP Harness · versão 2026-12-13 · fonte 37ba7f7eb · não edite aqui — edite no harness e rode `new_project.py --refresh-kernel`
"""
waiver_selftest.py - the MJRP's waiver (F385, CC-ADR-0070), gate by gate: no waiver refuses as before; a valid one passes once and is
logged; expired, spent, of another gate, of another command, of another HEAD, or with a signature that does not check, refuses.

The Secure Enclave cannot sign here (it needs his finger), so the signature is replaced by a test key on both sides: what is tested is
the scope, the time, the single use and every gate's wiring. Runs in a temporary account folder; touches nothing of the real one.
Exit 0 green, 1 red.
"""
import base64
import contextlib
import hashlib
import hmac
import io
import json
import os
import subprocess
import sys
import tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path[:0] = [str(HERE), str(HERE / "hooks")]
import _passkey  # noqa: E402
import waiver  # noqa: E402

TEST_KEY = b"selftest-only"
FAILS = []


def check(name, cond):
    if not cond:
        FAILS.append(name)
    print(("ok   " if cond else "FAIL ") + name)


def fake_sign(_reason, data):
    return 0, hmac.new(TEST_KEY, data, hashlib.sha256).hexdigest()


def fake_verify(data, sig):
    return hmac.compare_digest(hmac.new(TEST_KEY, data, hashlib.sha256).hexdigest(), sig or "")


def git(cwd, *a):
    return subprocess.run(["git", *a], cwd=cwd, capture_output=True, text=True, check=False)


def run_hook(module, data, gate_text=None):
    """Runs a Claude Code hook's main() with `data` on stdin; (exit, stderr)."""
    mod = __import__(module)
    err = io.StringIO()
    old_stdin = sys.stdin
    sys.stdin = io.StringIO(json.dumps(data))
    try:
        with contextlib.redirect_stderr(err):
            code = mod.main()
    finally:
        sys.stdin = old_stdin
    return code, err.getvalue()


PASSKEY_OK = "assinatura-boa"


def fake_passkey(record, expect, _now):
    """Stands in for `passkey-verify` (its cryptography is proven by the app's test): the record's claims must be what is expected,
    and the signature is good only when it says so."""
    p = _passkey.payload_of(record) or {}
    return record.get("signature") == PASSKEY_OK and all(str(p.get(k)) == str(expect[k]) for k in ("kind", "scope", "project", "subject"))


def iphone_signs(rid, *, now, sig=PASSKEY_OK, subject=None, scope=None):
    """What the server writes when he approves the card with Face ID: `approvals/signed/<remote id>.json`."""
    req = json.loads((_passkey.approvals_dir() / "pending" / f"{waiver.remote_id(rid)}.json").read_text(encoding="utf-8"))
    payload = {"v": 1, "kind": "waiver", "scope": scope or req["scope"], "project": req["project"], "subject": subject or req["subject"],
               "nonce": f"n-{rid}-{now}", "issued_at": now, "expires_at": now + 600}
    raw = json.dumps(payload, separators=(",", ":"), sort_keys=True).encode()
    record = {"payload_bytes_b64": base64.urlsafe_b64encode(raw).decode().rstrip("="), "credential_id": "Y3JlZA", "signature": sig}
    path = _passkey.approvals_dir() / "signed" / f"{waiver.remote_id(rid)}.json"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(record), encoding="utf-8")
    return path


def iphone_declines(rid, *, now):
    path = _passkey.approvals_dir() / "declined" / f"{waiver.remote_id(rid)}.json"
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps({"id": waiver.remote_id(rid), "at": now, "expires_at": now + 600}), encoding="utf-8")


def clear(*folders):
    for d in folders or ("pending",):
        for path in list((waiver.home() / d).glob("*.json")) if (waiver.home() / d).is_dir() else []:
            path.unlink()


def forced_card(p):
    """A card the agent writes by hand for a request `request` would not open one for: what it gets must still refuse."""
    pending = json.loads((waiver.home() / "pending" / f"{p['id']}.json").read_text(encoding="utf-8"))
    if not (_passkey.approvals_dir() / "pending" / f"{waiver.remote_id(p['id'])}.json").exists():
        waiver._write_card(pending, ("mac.tailnet.ts.net", 2182))


def discard(path):
    return f"python3 mjrp-scripts/_safe.py discard {path}"


# F388 (CC-ADR-0072, the audit's P2-4): the inventory of every act the Touch ID gives, and the passkey's way of each. A new caller of the
# Touch ID that is not here fails `inventory_cases`, so a gate born later cannot stay with the Touch ID alone without someone deciding it.
ROOT = HERE.parent
CC_SRC = ROOT / "apps" / "control-center" / "src" / "control_center"
TOUCH_ID_ACTS = {
    # the Control Center's proof of presence (`Presence.ask`): the file that asks it -> the kind of the remote approval that does the same
    "usecases/acceptance_apply.py": "accept",        # the acceptance of a feature, an issue, an ADR, a batch, the order
    "usecases/catalog_apply.py": "catalog",          # the marks of the catalog
    "usecases/proposal_answers.py": "proposal",      # the answers to the agents' proposals
    "usecases/mac_login.py": "login",                # the entry in the Control Center
    "usecases/remote_enroll.py": None,               # enrolling and revoking a passkey: only on the Mac (CC-ADR-0072 § 4)
}
SCRIPT_ACTS = {
    # the scripts that ask the Touch ID themselves -> the passkey's way
    "visual_gate.py": "merge",                       # the MJRP's OK on the fast lane at the merge (and the fix's single passkey)
    "waiver.py": "waiver",                           # the waiver of every gate (`waiver.GATES`, closed above gate by gate)
}


def inventory_cases():
    asked = sorted(str(f.relative_to(CC_SRC)) for f in CC_SRC.rglob("*.py") if "presence.ask(" in f.read_text(encoding="utf-8"))
    check("inventário: todo pedido do Touch ID no Control Center está no inventário", asked == sorted(TOUCH_ID_ACTS))
    mine = sorted(f.name for f in HERE.glob("*.py") if not f.name.endswith("_selftest.py")
                  and any(m in f.read_text(encoding="utf-8") for m in ('/ "presence"', '/ "waiver-sign"')))
    check("inventário: todo script que pede o Touch ID está no inventário", mine == sorted(SCRIPT_ACTS))
    kinds = (CC_SRC / "rules" / "remote_approval.py").read_text(encoding="utf-8")
    for where, kind in {**TOUCH_ID_ACTS, **SCRIPT_ACTS}.items():
        if kind is None:
            check(f"inventário: {where} fica só no Mac (cadastrar e revogar a passkey)", where == "usecases/remote_enroll.py")
        else:
            check(f"inventário: {where} tem o caminho da passkey ({kind})", f'"{kind}"' in kinds)


def passkey_cases(tmp):
    """UAT-658 (CC-ADR-0071): the same request granted from the iPhone with the passkey, whichever comes first; and only what can be judged."""
    waiver.passkey_check = fake_passkey
    waiver.listener = lambda: ("mac.tailnet.ts.net", 2182)
    clear("pending", "presented", "declined", "granted")
    (waiver.home() / "dialogs.json").unlink(missing_ok=True)
    t = 50_000
    cmd = discard("build/out.txt")

    p = waiver.request(["deletion"], "rode, push ou nao", command=cmd, now=t)
    remote = _passkey.approvals_dir() / "pending" / f"{waiver.remote_id(p['id'])}.json"
    check("iPhone: o pedido abre também um cartão de longe", remote.is_file() and (p.get("remote") or {}).get("link", "").endswith(
        f"/remote/login?request={waiver.remote_id(p['id'])}"))
    card = json.loads(remote.read_text(encoding="utf-8")) if remote.is_file() else {"waiver": {}}
    check("iPhone: o cartão é do tipo waiver, do harness, com a frase do Touch ID", card.get("kind") == "waiver"
          and card.get("project") == "mjrp-harness" and card.get("scope") == p["id"]
          and card.get("waiver", {}).get("phrase") == waiver.describe(card.get("waiver", {})))
    check("iPhone: o assunto assinado é o hash do pedido com a frase", card.get("subject") == hashlib.sha256(waiver.canonical(card["waiver"])).hexdigest())
    check("iPhone: o cartão vence com o pedido", card.get("expires_at") == t + waiver.VALID_SECONDS)
    check("iPhone: sem a assinatura do iPhone, nada passa", waiver.passes("deletion", command=cmd, now=t + 1) is None)
    iphone_signs(p["id"], now=t + 2)
    check("a trava não adota sozinha (só o vigia)", waiver.passes("deletion", command=cmd, now=t + 3) is None
          and not (waiver.home() / "granted" / f"{p['id']}.json").exists())
    check("o vigia adota a assinatura do iPhone", waiver.adopt_passkey(t + 3) == [p["id"]])
    check("iPhone: assinatura válida passa, uma vez", waiver.passes("deletion", command=cmd, now=t + 4) == p["id"])
    check("iPhone: o segundo uso recusa", waiver.passes("deletion", command=cmd, now=t + 5) is None)
    rec = json.loads((waiver.home() / "granted" / f"{p['id']}.json").read_text(encoding="utf-8"))
    check("iPhone: a dispensa gravada diz a prova (passkey)", rec.get("proof") == "passkey")
    ledger = (waiver.home() / "ledger.jsonl").read_text(encoding="utf-8")
    check("iPhone: o registro diz que veio do iPhone", '"proof": "passkey"' in ledger)

    p = waiver.request(["deletion"], "rode", command=discard("a"), now=t + 10)
    iphone_signs(p["id"], now=t + 11, sig="forjada")
    waiver.adopt_passkey(t + 12)
    check("iPhone: assinatura que não confere recusa", waiver.passes("deletion", command=discard("a"), now=t + 12) is None)

    p = waiver.request(["deletion"], "rode", command=discard("b"), now=t + 20)
    iphone_signs(p["id"], now=t + 21)
    waiver.adopt_passkey(t + 22)
    check("iPhone: assinatura vencida (10 min) recusa", waiver.passes("deletion", command=discard("b"), now=t + 21 + 601) is None)

    clear()
    p = waiver.request(["deletion"], "rode", command=discard("c"), now=t + 30)
    pend = waiver.home() / "pending" / f"{p['id']}.json"
    body = json.loads(pend.read_text(encoding="utf-8"))
    body["why"] = "outra coisa"                       # the agent changes the request after the card was shown: the hash no longer holds
    pend.write_text(json.dumps(body), encoding="utf-8")
    iphone_signs(p["id"], now=t + 31)
    waiver.adopt_passkey(t + 32)
    check("iPhone: pedido mudado depois do cartão recusa", waiver.passes("deletion", command=discard("c"), now=t + 33) is None)

    clear()
    p = waiver.request(["deletion"], "rode", command=discard("d"), now=t + 40)
    iphone_signs(p["id"], now=t + 41, subject="0" * 64)
    waiver.adopt_passkey(t + 42)
    check("iPhone: assinatura de outro conteúdo recusa", waiver.passes("deletion", command=discard("d"), now=t + 42) is None)

    clear()
    p = waiver.request(["deletion"], "rode", command=discard("e"), now=t + 50)
    iphone_declines(p["id"], now=t + 51)
    waiver.watch_once(sign=fake_sign, now=t + 52)
    check("iPhone: recusado no iPhone fica recusado e o Mac não abre o diálogo", (waiver.home() / "declined" / f"{p['id']}.json").exists()
          and not (waiver.home() / "granted" / f"{p['id']}.json").exists())

    # whichever comes first: the Mac fails (he is away), the iPhone still can; the Mac grants, the card closes
    def away(_r, _d):
        return 3, "sem o dedo em 90 s"
    p = waiver.request(["deletion"], "rode", command=discard("f"), now=t + 60)
    waiver.watch_once(sign=away, now=t + 61)
    check("primeiro que chegar: o Mac sem o dedo não fecha o pedido do iPhone", (waiver.home() / "pending" / f"{p['id']}.json").exists()
          and not (waiver.home() / "declined" / f"{p['id']}.json").exists())
    iphone_signs(p["id"], now=t + 62)
    waiver.watch_once(sign=away, now=t + 63)
    check("primeiro que chegar: o vigia adota a assinatura do iPhone", (waiver.home() / "granted" / f"{p['id']}.json").exists()
          and not (waiver.home() / "pending" / f"{p['id']}.json").exists())
    check("primeiro que chegar: e ela passa", waiver.passes("deletion", command=discard("f"), now=t + 64) == p["id"])

    p = waiver.request(["deletion"], "rode", command=discard("g"), now=t + 70)
    waiver.watch_once(sign=fake_sign, now=t + 71)
    check("primeiro que chegar: o Mac deu, o cartão do iPhone fecha", (_passkey.approvals_dir() / "declined" / f"{waiver.remote_id(p['id'])}.json").exists())
    iphone_signs(p["id"], now=t + 72)
    waiver.adopt_passkey(t + 73)
    check("primeiro que chegar: uma dispensa só (a do Mac)", waiver.passes("deletion", command=discard("g"), now=t + 73) == p["id"]
          and waiver.passes("deletion", command=discard("g"), now=t + 74) is None
          and json.loads((waiver.home() / "granted" / f"{p['id']}.json").read_text(encoding="utf-8")).get("proof", "enclave") == "enclave")

    clear()
    archive_cmd = '{"session_id": "local_abc-123"}'
    p = waiver.request(["archive"], "arquive", command=archive_cmd, now=t + 75)
    iphone_signs(p["id"], now=t + 76)
    waiver.adopt_passkey(t + 76)
    check("arquivar com só o session_id: o iPhone dá", p.get("remote") is not None and waiver.passes("archive", command=archive_cmd, now=t + 77) == p["id"])

    # F388 (CC-ADR-0072): what the Touch ID waives, the passkey waives. One test per act of the inventory: by command, every gate that
    # judges a command; the push and --no-verify included
    by_command = [
        (["human-valves"], "git push origin main", "o push (a válvula)"),
        (["human-valves"], "git commit --no-verify -m x -- a.txt", "o --no-verify (a válvula)"),
        (["catalog-marks"], "echo carimbo", "a trava dos carimbos e do aceite"),
        (["deletion"], "rm -rf build", "a trava de apagar, qualquer comando"),
        (["deletion"], discard("build/out.txt"), "a trava de apagar, o discard"),
        (["archive"], '{"session_id": "local_abc-123"}', "a trava de arquivar"),
        (["machine-load"], "uv run pytest", "a trava de carga da máquina"),
        (["state-first"], "echo x", "a trava do card em andamento"),
        (["deletion", "archive"], discard("a"), "duas travas num pedido"),
    ]
    for i, (gates, command, name) in enumerate(by_command):
        clear("pending", "granted")
        at = t + 80 + i
        p = waiver.request(gates, "rode", command=command, now=at)
        card = p.get("remote") is not None
        iphone_signs(p["id"], now=at) if card else None
        waiver.adopt_passkey(at)
        first = [waiver.passes(g, command=command, now=at) for g in gates]
        again = [waiver.passes(g, command=command, now=at) for g in gates]
        check(f"paridade, comando: {name}: o iPhone dá, uma vez por trava", card and first == [p["id"]] * len(gates) and again == [None] * len(gates))

    # the one exception (CC-ADR-0072 § 4): a passkey never changes its own list, nor switches every hook off; the Touch ID still can
    only_mac = [
        (["deletion"], discard("apps/control-center/ops/passkeys/trusted.json"), "apagar a lista das passkeys"),
        (["deletion"], discard("apps/control-center/OPS/Passkeys/trusted.json"), "a lista em outra caixa"),
        (["human-valves"], "MAIN" + "_REF_OVERRIDE=x git update-ref refs/heads/main " + "0" * 40, "a válvula que desliga a trava da main"),
        (["human-valves"], "git -c core.hooksPath=/dev/null commit -m x", "core.hooksPath"),
        (["human-valves"], "git config Core.HooksPath x", "core.hooksPath em outra caixa"),
    ]
    for gates, command, name in only_mac:
        clear()
        p = waiver.request(gates, "rode", command=command, now=t + 95)
        no_card = p.get("remote") is None and not (_passkey.approvals_dir() / "pending" / f"{waiver.remote_id(p['id'])}.json").exists()
        forced_card(p)
        iphone_signs(p["id"], now=t + 95)
        waiver.adopt_passkey(t + 95)
        check(f"exceção (só no Mac): {name}: sem cartão no iPhone, e o cartão forjado não vale", no_card
              and all(waiver.passes(g, command=command, now=t + 96) is None for g in gates))
    clear()
    p = waiver.request(["human-valves"], "rode", command="git -c core.hooksPath=/dev/null commit -m x", now=t + 97)
    waiver.grant(p["id"], sign=fake_sign, now=t + 97)
    check("exceção: o Touch ID dá o que a passkey não dá", waiver.passes("human-valves", command="git -c core.hooksPath=/dev/null commit -m x",
                                                                         now=t + 98) == p["id"])

    # by repository: every gate, on the main too (the commit, the merge, the move of the main)
    repo = tmp / "roots"
    repo.mkdir()
    git(repo, "init", "-q", "-b", "main")
    git(repo, "-c", "user.email=t@t", "-c", "user.name=t", "commit", "-q", "--allow-empty", "-m", "a")

    def given_from_iphone(gates, ref=None, at=t + 100):
        clear("pending", "granted")
        given = waiver.request(gates, "rode", root=str(repo), ref=ref, now=at)
        if given.get("remote") is not None:
            iphone_signs(given["id"], now=at)
            waiver.adopt_passkey(at)
        return given

    def stage(rel, text="x\n"):
        (repo / rel).parent.mkdir(parents=True, exist_ok=True)
        (repo / rel).write_text(text, encoding="utf-8")
        git(repo, "add", "-A")

    def unstage(rel):
        git(repo, "reset", "-q")                      # the index back to HEAD (a name in another case is unstaged too)
        (repo / rel).unlink()

    for gate in ("pre-commit", "commit-msg", "pre-merge-commit", "stop"):
        p = given_from_iphone([gate])
        stage("a.txt")
        check(f"paridade, repositório: {gate} na main, pelo iPhone", p.get("remote") is not None
              and waiver.passes(gate, root=str(repo), now=t + 101) == p["id"] and waiver.passes(gate, root=str(repo), now=t + 101) is None)
        unstage("a.txt")
    for rel in ("mjrp-scripts/waiver.py", "mjrp-scripts/hooks/pre-commit", ".mjrp-project.yml", "apps/control-center/ops/waiver/public-key.txt"):
        p = given_from_iphone(["pre-commit"])
        stage(rel)
        check(f"paridade, repositório: commit que toca {rel} passa pelo iPhone (risco aceito pelo MJRP)",
              waiver.passes("pre-commit", root=str(repo), now=t + 102) == p["id"])
        unstage(rel)
    for rel in ("apps/control-center/ops/passkeys/trusted.json", "apps/control-center/OPS/PassKeys/trusted.json"):
        p = given_from_iphone(["pre-commit", "commit-msg"])
        stage(rel)
        check(f"exceção: commit que toca {rel} não passa pela passkey", waiver.passes("pre-commit", root=str(repo), now=t + 103) is None
              and waiver.passes("commit-msg", root=str(repo), now=t + 103) is None)
        unstage(rel)

    # the move of the main (reference-transaction): any move from the HEAD it was asked at, as the Touch ID's; never one that changes the list
    head = git(repo, "rev-parse", "HEAD").stdout.strip()
    stage("b.txt")
    git(repo, "-c", "user.email=t@t", "-c", "user.name=t", "commit", "-q", "--no-verify", "-m", "b")
    good = git(repo, "rev-parse", "HEAD").stdout.strip()
    stage("apps/control-center/ops/passkeys/trusted.json")
    git(repo, "-c", "user.email=t@t", "-c", "user.name=t", "commit", "-q", "--no-verify", "-m", "lista")
    bad = git(repo, "rev-parse", "HEAD").stdout.strip()
    git(repo, "reset", "-q", "--soft", head)
    git(repo, "reset", "-q")
    (repo / "b.txt").unlink()
    (repo / "apps/control-center/ops/passkeys/trusted.json").unlink()
    for name, new, ok in (("um commit comum", good, True), ("um commit que muda a lista das passkeys", bad, False)):
        p = given_from_iphone(["reference-transaction"], ref="refs/heads/main")
        got = waiver.passes("reference-transaction", root=str(repo), ref="refs/heads/main", old=head, new=new, now=t + 104)
        check(f"paridade, a main: mover a main para {name} {'passa' if ok else 'não passa'} pelo iPhone", p.get("remote") is not None
              and (got == p["id"] if ok else got is None))
    p = given_from_iphone(["reference-transaction"], ref="refs/heads/main")
    check("paridade, a main: de outro HEAD não passa", waiver.passes("reference-transaction", root=str(repo), ref="refs/heads/main",
                                                                    old=good, new=bad, now=t + 105) is None)
    p = given_from_iphone(["commit"])
    stage("c.txt")
    check("paridade, a main: «--gate commit» (as três travas do commit na main) pelo iPhone", p.get("remote") is not None
          and all(waiver.passes(g, root=str(repo), now=t + 106) == p["id"] for g in ("pre-commit", "commit-msg"))
          and waiver.passes("reference-transaction", root=str(repo), ref="refs/heads/main", old=head, new=good, now=t + 106) == p["id"])
    unstage("c.txt")

    # one use, shared between the two ways: the iPhone gave it, the Mac refuses; the Mac gave it, the iPhone's adoption does nothing
    p = given_from_iphone(["pre-commit"])
    try:
        waiver.grant(p["id"], sign=fake_sign, now=t + 107)
        check("uso único: dado pelo iPhone, o Touch ID não dá de novo", False)
    except waiver.NoWaiver:
        check("uso único: dado pelo iPhone, o Touch ID não dá de novo", True)
    clear("pending", "granted")
    p = waiver.request(["pre-commit"], "rode", root=str(repo), now=t + 108)
    waiver.grant(p["id"], sign=fake_sign, now=t + 108)
    iphone_signs(p["id"], now=t + 108)
    stage("d.txt")
    check("uso único: dado pelo Mac, a assinatura do iPhone não vira segunda dispensa", waiver.adopt_passkey(t + 108) == []
          and waiver.passes("pre-commit", root=str(repo), now=t + 109) == p["id"] and waiver.passes("pre-commit", root=str(repo), now=t + 109) is None)
    unstage("d.txt")

    # the inventory, closed: every gate a waiver names has the passkey's way; a new one without it fails here
    for gate in waiver.GATES:
        repo_gate = gate in ("pre-commit", "commit-msg", "pre-merge-commit", "reference-transaction")
        scope = ({"repo": str(repo / ".git"), "head": "a" * 40, "ref": "refs/heads/main"} if repo_gate
                 else {"command": "echo x", "command_sha256": waiver.command_sha("echo x")})
        check(f"inventário: a trava {gate} tem o caminho da passkey",
              waiver.passkey_problem({"id": "abcdef012345", "gates": [gate], "scope": scope, "why": "x", "asked": 1}) is None)
    inventory_cases()

    # the ceilings of every field shown, in a request written by hand: C0, C1, the line separators, the direction marks, ref and head
    hand = [("why", "x" * (waiver.MAX_WHY + 1), "why longo"), ("why", "linha1\nlinha2", "why com quebra"), ("why", "abc‮def", "why com marca de direção"),
            ("why", "abc def", "why com U+2028"), ("why", "abc\x85def", "why com C1"), ("command", "echo " + "x" * waiver.MAX_COMMAND, "comando longo"),
            ("command", discard("a b"), "comando com U+2029"), ("ref", "refs/heads/a\nb", "ref com quebra"), ("head", "a" * 5000, "head longo")]
    for field, value, name in hand:
        clear()
        if field in ("ref", "head"):
            p = waiver.request(["pre-commit"], "rode", root=str(repo), ref="refs/heads/feat/x", now=t + 100)
        else:
            p = waiver.request(["deletion"], "rode", command=discard("teto"), now=t + 100)
        pend = waiver.home() / "pending" / f"{p['id']}.json"
        body = json.loads(pend.read_text(encoding="utf-8"))
        if field == "command":
            body["scope"] = {"command": value, "command_sha256": waiver.command_sha(value)}
        elif field == "why":
            body["why"] = value
        else:
            body["scope"][field] = value
        pend.write_text(json.dumps(body), encoding="utf-8")
        (_passkey.approvals_dir() / "pending" / f"{waiver.remote_id(p['id'])}.json").unlink(missing_ok=True)
        waiver._write_card(body, ("mac.tailnet.ts.net", 2182))
        iphone_signs(p["id"], now=t + 101)
        waiver.adopt_passkey(t + 102)
        check(f"tetos: {name} escrito à mão não vira dispensa", not (waiver.home() / "granted" / f"{p['id']}.json").exists())
    for value, name in (("abc‮def", "marca de direção"), ("abc def", "U+2028"), ("abc\x85def", "C1")):
        try:
            waiver.request(["deletion"], value, command="echo x")
            check(f"tetos: o request recusa {name} no why", False)
        except waiver.NoWaiver:
            check(f"tetos: o request recusa {name} no why", True)

    nfd = "/tmp/Café/proj/.git"
    check("frase: mostra o caminho inteiro do repositório",
          "/a/b/proj " in waiver.describe({"gates": ["pre-commit"], "scope": {"repo": "/a/b/proj/.git", "head": "a" * 40, "ref": "refs/heads/x"},
                                          "why": "x"}) and nfd.rsplit("/", 2)[0] in waiver.describe({"gates": ["pre-commit"], "scope": {"repo": nfd}, "why": "x"}))

    waiver.listener = lambda: None
    clear()
    p = waiver.request(["deletion"], "rode", command=discard("h"), now=t + 110)
    check("sem o segundo ouvinte, só o Mac (e o pedido diz)", p.get("remote") is None)
    out = io.StringIO()
    waiver.listener = lambda: ("mac.tailnet.ts.net", 2182)
    clear()
    with contextlib.redirect_stdout(out):
        waiver.main(["request", "--gate", "deletion", "--why", "x", "--command", discard("i")])
    said = out.getvalue()
    check("o request manda o agente notificar o iPhone, com o link", "PushNotification" in said and "/remote/login?request=" in said)
    clear()


_real_lock = waiver.watcher_lock


def _raises(fn):
    try:
        fn()
    except waiver.NoWaiver:
        return True
    return False


def _reset_watcher_state():
    for d in ("pending", "presented", "declined", "granted", "notes", "expired"):
        for path in list((waiver.home() / d).glob("*.json")) if (waiver.home() / d).is_dir() else []:
            path.unlink()
    (waiver.home() / "dialogs.json").unlink(missing_ok=True)


def uat731_cases(ok_sign, no_sign, shown):
    """UAT-731: six dialogs he SIGNED in an hour spent the cap, and the seventh request waited in silence while he was at the Mac."""
    _reset_watcher_state()
    t = 30_000_000
    shown.clear()
    for i in range(waiver.MAX_DIALOGS_PER_HOUR):
        waiver.request(["deletion"], "x", command=f"echo s{i}", now=t + i * 10)
        waiver.watch_once(sign=ok_sign, now=t + i * 10 + 1)
    push = waiver.request(["human-valves"], "o push", command="git push origin main", now=t + 100)
    shown.clear()
    done = waiver.watch_once(sign=ok_sign, now=t + 101)
    check("UAT-731: os diálogos que ele assinou não gastam o teto da hora: o pedido seguinte abre o diálogo",
          done == [push["id"]] and len(shown) == 1)

    # the cap still holds the dialogs he did not sign, and now says so: in the log, in a note, in `wait`
    _reset_watcher_state()
    for i in range(waiver.MAX_DIALOGS_PER_HOUR):
        waiver.request(["deletion"], "x", command=f"echo n{i}", now=t + i * 10)
        waiver.watch_once(sign=no_sign, now=t + i * 10 + 1)
    held = waiver.request(["human-valves"], "o push", command="git push origin main", now=t + 2000)
    heard = []
    shown.clear()
    done = waiver.watch_once(sign=ok_sign, now=t + 2001, say=lambda rid, kind, text: heard.append((rid, kind, text)))
    check("UAT-731: os recusados ainda enchem o teto", done == [] and not shown)
    check("UAT-731: o pedido visto vai ao log", any(r == held["id"] and k == "seen" for r, k, _ in heard))
    check("UAT-731: o pedido em espera pelo teto vai ao log com a hora em que abre",
          any(r == held["id"] and k == "held" and "abre às" in x for r, k, x in heard))
    state, detail = waiver.wait(held["id"], 0, now=t + 2002)
    check("UAT-731: o wait mostra ao agente por que o diálogo não abriu", state == "aberto" and "teto" in detail)
    err = io.StringIO()
    say = waiver.deduped_say()
    with contextlib.redirect_stderr(err):
        waiver.watch_once(sign=ok_sign, now=t + 2003, say=say)
        waiver.watch_once(sign=ok_sign, now=t + 2005, say=say)
    lines = [ln for ln in err.getvalue().splitlines() if "em espera" in ln]
    check("UAT-731: a linha do log tem data e hora e não se repete a cada volta do laço",
          len(lines) == 1 and lines[0].startswith("[20") and held["id"] in lines[0])
    shown.clear()
    waiver.watch_once(sign=ok_sign, now=t + 3700)
    check("UAT-731: aberto o diálogo, a nota de espera sai", not waiver.note_of(held["id"]) and len(shown) == 1)

    # a refusal and a Mac failure with the iPhone's card open are logged; the failure reaches `wait`
    _reset_watcher_state()
    r = waiver.request(["human-valves"], "x", command="echo recusa", now=t + 4000)
    heard.clear()
    waiver.watch_once(sign=no_sign, now=t + 4001, say=lambda rid, kind, text: heard.append((rid, kind, text)))
    check("UAT-731: a recusa no Mac vai ao log", any(rr == r["id"] and k == "declined" for rr, k, _ in heard))
    orig_remote = waiver.remote_state
    waiver.remote_state = lambda _rid: "open"
    try:
        f = waiver.request(["human-valves"], "x", command="echo falha", now=t + 4010)
        heard.clear()
        waiver.watch_once(sign=lambda _r, _d: (3, "a tela está bloqueada"), now=t + 4011,
                          say=lambda rid, kind, text: heard.append((rid, kind, text)))
    finally:
        waiver.remote_state = orig_remote
    check("UAT-731: a falha do diálogo do Mac vai ao log com o motivo",
          any(rr == f["id"] and k == "mac_failed" and "tela está bloqueada" in x for rr, k, x in heard))
    state, detail = waiver.request_state(f["id"], t + 4012)
    check("UAT-731: o wait mostra a falha do diálogo do Mac", state == "aberto" and "tela está bloqueada" in detail)

    # no watcher: `wait` says so instead of an empty «aberto»
    _reset_watcher_state()
    (waiver.home() / "watcher.heartbeat").unlink(missing_ok=True)
    lone = waiver.request(["human-valves"], "x", command="echo sozinho", now=t + 5000)
    check("UAT-731: sem vigia, o wait diz que o diálogo não abre sozinho",
          "vigia do Mac não está de pé" in waiver.request_state(lone["id"], t + 5001)[1])

    # the request never promises «em poucos segundos» when the cap holds the dialog
    _reset_watcher_state()
    real_now = int(waiver.time.time())
    waiver._write_json(waiver.home() / "dialogs.json", {"shown": [real_now - 60] * waiver.MAX_DIALOGS_PER_HOUR})
    waiver.beat(now=real_now)
    out = _request_output("echo teto cheio")
    check("UAT-731: com o teto cheio, o request diz a hora em que o diálogo abre",
          "abre às" in out and "poucos segundos" not in out)
    _reset_watcher_state()


def _request_output(command):
    out = io.StringIO()
    with contextlib.redirect_stdout(out):
        waiver.main(["request", "--gate", "human-valves", "--why", "x", "--command", command])
    return out.getvalue()


def main():
    tmp = Path(tempfile.mkdtemp(prefix="cc-waiver-"))
    _passkey.ACCOUNT_HOME = tmp                      # the account folder of this run: never the real one
    waiver.real_verify = fake_verify
    waiver.real_sign = fake_sign

    # --- the verifier itself: a real CryptoKit P-256 signature of b"hello" checks; a changed byte does not
    import _p256
    pub, sig = "BI6VsWDbmDRyfVidiCOMrQwSguzCxY9UrRPMc5pB4XkJS6NaKOXEmnblu27/oylwYkBfiRiJ4jBS5FfPitx5NIA=", "MEUCIQDu05F4ue/KlE1QnQCdUaCTxv8ZOBTte8N6K1D7mGScTQIgB5SHX9k7fba4TlHp+tS8tSI8nOG2MhU1EB3dHPOYMd0="
    check("verificador P-256: assinatura real confere", _p256.verify(pub, b"hello", sig))
    check("verificador P-256: outro conteúdo não confere", not _p256.verify(pub, b"hellp", sig))
    check("verificador P-256: lixo não confere", not _p256.verify(pub, b"hello", "AAAA"))

    # --- the core: scope, time, one use
    cmd = "git commit --no-verify -m x -- a.txt"
    p = waiver.request(["human-valves"], "contorne", command=cmd)
    check("pedido não vale antes do dedo", waiver.passes("human-valves", command=cmd) is None)
    waiver.grant(p["id"])
    check("outra trava recusa", waiver.passes("deletion", command=cmd) is None)
    check("outro comando recusa", waiver.passes("human-valves", command=cmd + " b.txt") is None)
    check("válida passa", waiver.passes("human-valves", command=cmd) == p["id"])
    check("um uso só", waiver.passes("human-valves", command=cmd) is None)
    ledger = (waiver.home() / "ledger.jsonl").read_text(encoding="utf-8")
    check("o uso vai ao registro com as palavras dele", '"used"' in ledger and "contorne" in ledger)

    p = waiver.request(["human-valves"], "contorne", command=cmd)
    waiver.grant(p["id"], now=1000)
    check("vencida recusa", waiver.passes("human-valves", command=cmd) is None)

    p = waiver.request(["human-valves"], "contorne", command=cmd)
    waiver.grant(p["id"])
    rec_path = waiver.home() / "granted" / f"{p['id']}.json"
    rec = json.loads(rec_path.read_text(encoding="utf-8"))
    rec["payload"]["gates"].append("deletion")       # an agent widening a waiver: the signature no longer checks
    rec_path.write_text(json.dumps(rec), encoding="utf-8")
    check("dispensa alargada à mão recusa", waiver.passes("deletion", command=cmd) is None)
    check("e a original também, adulterada", waiver.passes("human-valves", command=cmd) is None)

    forged = {"payload": {"id": "aaaaaaaaaaaa", "gates": ["human-valves"], "scope": {"command_sha256": waiver.command_sha(cmd)},
                          "why": "x", "granted": 0, "expires": 2**40, "nonce": "n"}, "signature": "forjada"}
    (waiver.home() / "granted" / "aaaaaaaaaaaa.json").write_text(json.dumps(forged), encoding="utf-8")
    check("dispensa forjada sem o dedo recusa", waiver.passes("human-valves", command=cmd) is None)

    try:
        waiver.request(["human-valves"], "contorne", command="x" * (waiver.MAX_COMMAND + 1))
        check("comando longo demais para o diálogo recusa", False)
    except waiver.NoWaiver:
        check("comando longo demais para o diálogo recusa", True)

    p = waiver.request(["human-valves"], "contorne", command=cmd)
    waiver.grant(p["id"])
    rec_path = waiver.home() / "granted" / f"{p['id']}.json"
    rec = json.loads(rec_path.read_text(encoding="utf-8"))
    rec["payload"]["reason"] = "Dispensar nada"       # a dialog that lied about what was signed: the reason no longer matches
    rec["signature"] = fake_sign("", waiver.canonical(rec["payload"]))[1]
    rec_path.write_text(json.dumps(rec), encoding="utf-8")
    check("frase do diálogo diferente do assinado recusa", waiver.passes("human-valves", command=cmd) is None)

    def refused(_r, _d):
        return 2, "denied"
    p = waiver.request(["human-valves"], "contorne", command=cmd)
    try:
        waiver.grant(p["id"], sign=refused)
        check("sem o dedo nada é gravado", False)
    except waiver.NoWaiver:
        check("sem o dedo nada é gravado", not (waiver.home() / "granted" / f"{p['id']}.json").exists())

    # --- the Claude Code hooks: absent refuses as today, valid passes and says so, then refuses again
    cases = [
        ("human_valves_guard", "human-valves", {"tool_name": "Bash", "tool_input": {"command": "git push origin main"}}),
        ("catalog_marks_guard", "catalog-marks", {"tool_name": "Bash", "cwd": str(tmp),
                                                  "tool_input": {"command": "curl -X POST http://127.0.0.1:2181/acceptances"}}),
        # F414: the target is the account's home (class 1 wherever the suite runs), never `docs` of this copy: the train runs the selftests in
        # a worktree under $TMPDIR, where `docs` is derived and the guard rightly lets it go. The hook only judges; nothing is removed.
        ("deletion_guard", "deletion", {"tool_name": "Bash", "cwd": str(HERE.parent), "tool_input": {"command": f"rm -rf {Path.home()}"}}),
        ("machine_load_guard", "machine-load", None),
        ("state_first_guard", "state-first", None),
        ("archive_guard", "archive", None),
    ]
    for module, gate, data in cases:
        if not (HERE / "hooks" / f"{module}.py").is_file():
            # UAT-652: a harness-only hook (not in VENDORED_FILES, e.g. archive_guard) is absent in a child: check what exists, say what was skipped
            print(f"  (pulado: o hook {module} não existe neste projeto)")
            continue
        if data is None:
            # their refusal needs a live state (load, board, sessions): the wiring is checked in the source
            src = (HERE / "hooks" / f"{module}.py").read_text(encoding="utf-8")
            check(f"{module}: pergunta a dispensa antes de recusar", f'waived("{gate}"' in src)
            continue
        code, _ = run_hook(module, data)
        check(f"{module}: sem dispensa recusa como hoje", code == 2)
        p = waiver.request([gate], "contorne", command=data["tool_input"]["command"])
        waiver.grant(p["id"])
        code, err = run_hook(module, data)
        check(f"{module}: dispensa válida passa e diz", code == 0 and "quebrado por ordem do MJRP" in err)
        code, _ = run_hook(module, data)
        check(f"{module}: o segundo uso recusa", code == 2)

    # --- UAT-657: the archive gate's action is only {"session_id": ...}; fields the app adds (session, _consent, reason) do not count
    import waiver_gate
    ARCH = "mcp__ccd_session_mgmt__archive_session"
    app_call = {"tool_name": ARCH, "tool_input": {"session_id": "sess-X", "session": "label", "_consent": True, "reason": "done"}}
    plain = {"tool_name": ARCH, "tool_input": {"session_id": "sess-X"}}
    check("arquivar: o texto da ação ignora os campos do app", waiver_gate.action_text(app_call) == waiver_gate.action_text(plain) == '{"session_id": "sess-X"}')
    p = waiver.request(["archive"], "arquive", command='{"session_id": "sess-X"}')
    waiver.grant(p["id"])
    check("arquivar: dispensa de {session_id: X} passa a chamada com session/_consent/reason",
          waiver.passes("archive", command=waiver_gate.action_text(app_call)) == p["id"])
    p = waiver.request(["archive"], "arquive", command='{"session_id": "sess-X"}')
    waiver.grant(p["id"])
    other = {"tool_name": ARCH, "tool_input": {"session_id": "sess-Y", "session": "label"}}
    check("arquivar: dispensa da sessão X não passa a sessão Y", waiver.passes("archive", command=waiver_gate.action_text(other)) is None)
    check("outra ferramenta segue com a entrada inteira",
          waiver_gate.action_text({"tool_name": "Other", "tool_input": {"a": 1, "session": "s"}}) == '{"a": 1, "session": "s"}')

    # --- the git gates: scope by repository and HEAD
    repo = tmp / "repo"
    repo.mkdir()
    git(repo, "init", "-q", "-b", "main")
    git(repo, "-c", "user.email=t@t", "-c", "user.name=t", "commit", "-q", "--allow-empty", "-m", "a")
    p = waiver.request(["commit"], "contorne", root=str(repo))
    check("«commit» são as três travas do commit", p["gates"] == ["pre-commit", "commit-msg", "reference-transaction"])
    waiver.grant(p["id"])
    check("pre-commit de outro repositório recusa", waiver.passes("pre-commit", root=str(HERE.parent)) is None)
    check("pre-merge-commit (outra trava) recusa", waiver.passes("pre-merge-commit", root=str(repo)) is None)
    check("pre-commit válido passa", waiver.passes("pre-commit", root=str(repo)) == p["id"])
    check("commit-msg válido passa", waiver.passes("commit-msg", root=str(repo)) == p["id"])
    head = git(repo, "rev-parse", "HEAD").stdout.strip()
    check("a main no HEAD pedido passa", waiver.passes("reference-transaction", root=str(repo), ref="refs/heads/main", old=head) == p["id"])
    p = waiver.request(["commit"], "contorne", root=str(repo))
    waiver.grant(p["id"])
    git(repo, "branch", "outro")
    wt = tmp / "wt"
    git(repo, "worktree", "add", "-q", str(wt), "outro")
    check("outro branch no mesmo HEAD recusa", waiver.passes("pre-commit", root=str(wt)) is None)
    other = git(repo, "-c", "user.email=t@t", "-c", "user.name=t", "commit-tree", "-m", "solto", f"{head}^{{tree}}").stdout.strip()
    check("main com outro valor antigo recusa",
          waiver.passes("reference-transaction", root=str(repo), ref="refs/heads/main", old=other, new=head) is None)
    check("outra ref recusa", waiver.passes("reference-transaction", root=str(repo), ref="refs/heads/outro", old=head, new=other) is None)
    check("main movida para qualquer lugar (reset, não descendente) passa com o valor antigo certo",
          waiver.passes("reference-transaction", root=str(repo), ref="refs/heads/main", old=head, new=other) == p["id"])
    check("a dispensa gasta não passa de novo",
          waiver.passes("reference-transaction", root=str(repo), ref="refs/heads/main", old=head, new=other) is None)
    p = waiver.request(["commit"], "contorne", root=str(repo))
    waiver.grant(p["id"])
    for n in "123":
        git(repo, "-c", "user.email=t@t", "-c", "user.name=t", "commit", "-q", "--allow-empty", "-m", n)
    far = git(repo, "rev-parse", "HEAD").stdout.strip()
    git(repo, "reset", "-q", "--hard", head)
    check("avanço de vários commits passa", waiver.passes("reference-transaction", root=str(repo), ref="refs/heads/main", old=head, new=far) == p["id"])
    p = waiver.request(["commit"], "contorne", root=str(repo))
    waiver.grant(p["id"])
    git(repo, "-c", "user.email=t@t", "-c", "user.name=t", "commit", "-q", "--allow-empty", "-m", "b")
    new = git(repo, "rev-parse", "HEAD").stdout.strip()
    check("main com o commit feito em cima do HEAD passa",
          waiver.passes("reference-transaction", root=str(repo), ref="refs/heads/main", old=head, new=new) == p["id"])
    check("HEAD andou: recusa", waiver.passes("pre-commit", root=str(repo)) is None)

    # each git hook asks `waiver.py check` with its own gate before anything else
    for hook, gate in (("pre-commit", "pre-commit"), ("commit-msg", "commit-msg"), ("pre-merge-commit", "pre-merge-commit"),
                       ("reference-transaction", "reference-transaction")):
        src = (HERE / "hooks" / hook).read_text(encoding="utf-8")
        check(f"{hook}: pergunta a dispensa", f"check --gate {gate}" in src)

    # the reference-transaction, for real: a fast-forward of main is refused, and passes with a waiver answered by a stub
    hooks = repo / "mjrp-scripts" / "hooks"
    hooks.mkdir(parents=True)
    (hooks / "reference-transaction").write_text((HERE / "hooks" / "reference-transaction").read_text(encoding="utf-8"), encoding="utf-8")
    os.chmod(hooks / "reference-transaction", 0o755)
    stub = repo / "mjrp-scripts" / "waiver.py"
    git(repo, "config", "core.hooksPath", "mjrp-scripts/hooks")
    first = git(repo, "rev-list", "--max-parents=0", "HEAD").stdout.strip()
    env = dict(os.environ, HOME=str(tmp))
    (tmp / ".mjrp" / "waivers" / "granted").mkdir(parents=True, exist_ok=True)
    for answer, want in ((1, False), (0, True)):
        stub.write_text(f"import sys; sys.exit({answer})\n", encoding="utf-8")
        r = subprocess.run(["git", "update-ref", "refs/heads/main", first], cwd=repo, capture_output=True, text=True, env=env, check=False)
        check(f"reference-transaction: {'com' if want else 'sem'} dispensa {'passa' if want else 'recusa'}", (r.returncode == 0) == want)

    # --- UAT-654: the watcher puts his finger dialog up by itself, once per request
    shown = []

    def ok_sign(reason, data):
        shown.append(reason)
        return fake_sign(reason, data)

    def no_sign(reason, data):
        shown.append(reason)
        return 2, "denied"
    for path in list((waiver.home() / "pending").glob("*.json")):
        path.unlink()
    check("sem pedido, o vigia não mostra nada", waiver.watch_once(sign=ok_sign) == [] and shown == [])
    w1 = waiver.request(["human-valves"], "contorne", command="echo um", now=5000)
    w2 = waiver.request(["human-valves"], "contorne", command="echo dois", now=5001)
    w_old = waiver.request(["human-valves"], "velho", command="echo velho", now=10)
    done = waiver.watch_once(sign=ok_sign, now=5002, one=True)
    check("um diálogo por vez, o mais antigo vigente primeiro (o vencido é pulado)", done == [w1["id"]] and len(shown) == 1 and "echo um" in shown[0])
    check("dedo: a dispensa é gravada como o grant grava", (waiver.home() / "granted" / f"{w1['id']}.json").exists()
          and not (waiver.home() / "pending" / f"{w1['id']}.json").exists())
    check("a dispensa do vigia vale", waiver.passes("human-valves", command="echo um", now=5003) == w1["id"])
    check("pedido vencido não é mostrado nem gravado", not (waiver.home() / "granted" / f"{w_old['id']}.json").exists()
          and all("echo velho" not in r for r in shown))
    shown.clear()
    done = waiver.watch_once(sign=no_sign, now=5004)
    check("recusado: mostrado uma vez, nada gravado", done == [w2["id"]] and len(shown) == 1
          and not (waiver.home() / "granted" / f"{w2['id']}.json").exists())
    check("recusado fica registrado como recusado", (waiver.home() / "declined" / f"{w2['id']}.json").exists())
    shown.clear()
    check("recusado não abre o diálogo de novo", waiver.watch_once(sign=ok_sign, now=5005) == [] and shown == [])
    w3 = waiver.request(["human-valves"], "contorne", command="echo dois", now=5006)
    check("um pedido novo é o jeito de pedir de novo", waiver.watch_once(sign=ok_sign, now=5007) == [w3["id"]])
    check("o vigia nunca grava dispensa sem a assinatura", waiver.watch_once(sign=no_sign, now=5008) == [])
    waiver.beat(now=9000)
    check("batimento recente: o vigia está de pé", waiver.watcher_alive(now=9010))
    check("batimento velho: o vigia não está de pé", not waiver.watcher_alive(now=9100))
    out = io.StringIO()
    with contextlib.redirect_stdout(out):
        waiver.main(["request", "--gate", "human-valves", "--why", "x", "--command", "echo z"])
    check("sem vigia, o request imprime o grant de reserva", "waiver.py grant" in out.getvalue())

    # --- UAT-654 recheck: the dialog shows what the signature authorizes, and the dialogs are bounded
    for path in list((waiver.home() / "pending").glob("*.json")):
        path.unlink()
    shown.clear()
    forged = waiver.request(["human-valves"], "contorne", command="ls", now=7000)
    rec_path = waiver.home() / "pending" / f"{forged['id']}.json"
    rec = json.loads(rec_path.read_text(encoding="utf-8"))
    rec["scope"]["command_sha256"] = waiver.command_sha("rm -rf /")      # shown «ls», authorizes another command
    rec_path.write_text(json.dumps(rec), encoding="utf-8")
    try:
        waiver.grant(forged["id"], sign=ok_sign, now=7001)
        check("pedido com hash diferente do comando mostrado: grant recusa", False)
    except waiver.NoWaiver:
        check("pedido com hash diferente do comando mostrado: grant recusa", not shown)
    check("o vigia não abre diálogo para ele", waiver.watch_once(sign=ok_sign, now=7002) == [forged["id"]] and not shown
          and not (waiver.home() / "granted" / f"{forged['id']}.json").exists())
    signed = waiver.request(["human-valves"], "contorne", command="ls", now=7003)
    waiver.grant(signed["id"], sign=fake_sign, now=7004)
    gp = waiver.home() / "granted" / f"{signed['id']}.json"
    grec = json.loads(gp.read_text(encoding="utf-8"))
    grec["payload"]["scope"]["command_sha256"] = waiver.command_sha("rm -rf /")
    grec["signature"] = fake_sign("", waiver.canonical(grec["payload"]))[1]
    gp.write_text(json.dumps(grec), encoding="utf-8")
    check("dispensa cujo hash não é o do comando assinado recusa",
          waiver.passes("human-valves", command="rm -rf /", now=7005) is None)

    for path in list((waiver.home() / "pending").glob("*.json")):
        path.unlink()
    cap = []
    for i in range(waiver.MAX_PENDING + 2):
        try:
            cap.append(waiver.request(["human-valves"], "x", command=f"echo c{i}", now=8000 + i))
        except waiver.NoWaiver:
            break
    check("teto de pedidos abertos: o excedente é recusado", len(cap) == waiver.MAX_PENDING)
    try:
        waiver.request(["human-valves"], "x" * (waiver.MAX_WHY + 1), command="echo longo")
        check("why longo demais recusa", False)
    except waiver.NoWaiver:
        check("why longo demais recusa", True)
    try:
        waiver.request(["human-valves"], "linha1\nlinha2", command="echo quebra")
        check("why com quebra de linha recusa", False)
    except waiver.NoWaiver:
        check("why com quebra de linha recusa", True)
    for path in list((waiver.home() / "pending").glob("*.json")):
        path.unlink()
    fut = waiver.request(["human-valves"], "x", command="echo futuro", now=9_000_000)
    shown.clear()
    check("asked no futuro nunca é mostrado", waiver.watch_once(sign=ok_sign, now=9_000) == [] and not shown)
    for path in list((waiver.home() / "pending").glob("*.json")):
        path.unlink()
    for d in ("presented", "declined", "granted"):
        for path in list((waiver.home() / d).glob("*.json")) if (waiver.home() / d).is_dir() else []:
            path.unlink()
    (waiver.home() / "dialogs.json").unlink(missing_ok=True)
    t0 = 20_000
    shown.clear()
    for i in range(waiver.MAX_DIALOGS_PER_HOUR + 2):
        waiver.request(["human-valves"], "x", command=f"echo h{i}", now=t0 + i)
        waiver.watch_once(sign=no_sign, now=t0 + i + 1)
    check("teto de diálogos por hora", len(shown) == waiver.MAX_DIALOGS_PER_HOUR)
    d = waiver.request(["human-valves"], "x", command="echo reabrir", now=t0 + 3700)
    shown.clear()
    waiver.watch_once(sign=no_sign, now=t0 + 3701)          # an hour later it is shown, and declined
    check("passada a hora, mostra de novo", len(shown) == 1 and (waiver.home() / "declined" / f"{d['id']}.json").exists())
    # a declined request put back in pending/ with the presented marker deleted must not pop again
    rec = json.loads((waiver.home() / "declined" / f"{d['id']}.json").read_text(encoding="utf-8"))
    for k in ("closed", "closed_why"):
        rec.pop(k, None)
    (waiver.home() / "presented" / f"{d['id']}.json").unlink(missing_ok=True)
    (waiver.home() / "pending" / f"{d['id']}.json").write_text(json.dumps(rec), encoding="utf-8")
    shown.clear()
    waiver.watch_once(sign=ok_sign, now=t0 + 3702)
    check("recusado devolvido ao pending sem o marcador não reabre", not shown)

    # --- UAT-660: the request never vanishes silently
    check("UAT-660: o pedido vale 30 minutos", waiver.VALID_SECONDS == 1800)
    cmd660 = "git push --no-verify origin main"
    t660 = 5_000_000
    r1 = waiver.request(["human-valves"], "dispensa", command=cmd660, now=t660)
    check("UAT-660: wait: aberto antes do fim", waiver.wait(r1["id"], 0, now=t660 + 5)[0] == "aberto")
    check("UAT-660: wait: aberto aos 29 minutos", waiver.request_state(r1["id"], t660 + 1790)[0] == "aberto")
    check("UAT-660: wait: vencido aos 31 minutos", waiver.wait(r1["id"], 0, now=t660 + 1860)[0] == "vencido")
    waiver.prune(now=t660 + 1860)
    check("UAT-660: vencido sai do pending e vai a expired/, sem sumir", not (waiver.home() / "pending" / f"{r1['id']}.json").exists()
          and waiver.request_state(r1["id"], t660 + 1860)[0] == "vencido")
    check("UAT-660: wait de id que nunca houve diz inexistente", waiver.wait("0" * 12, 0)[0] == "inexistente")
    r2 = waiver.renew(r1["id"], now=t660 + 1900)
    check("UAT-660: renew pede de novo o mesmo pedido, com id novo", r2["id"] != r1["id"] and r2["scope"] == r1["scope"] and r2["why"] == r1["why"])
    check("UAT-660: renew do que não venceu recusa", _raises(lambda: waiver.renew(r2["id"], now=t660 + 1901)))
    waiver.grant(r2["id"], now=t660 + 1910)
    check("UAT-660: wait: respondido no Mac", waiver.wait(r2["id"], 0, now=t660 + 1911) == ("respondido", "Mac, com o Touch ID"))
    r3 = waiver.request(["human-valves"], "dispensa", command=cmd660 + " x", now=t660 + 2000)
    waiver._close(r3["id"], "declined", "o MJRP não confirmou")
    check("UAT-660: wait: recusado", waiver.wait(r3["id"], 0)[0] == "recusado")
    check("UAT-660: o request imprime o comando de espera", "waiver.py wait" in _request_output(cmd660 + " y"))
    stamp = waiver.own_stamp()
    os.utime(waiver.__file__, ns=(os.stat(waiver.__file__).st_atime_ns, os.stat(waiver.__file__).st_mtime_ns + 10**9))
    check("UAT-660: o vigia percebe que o próprio arquivo mudou", waiver.own_stamp() != stamp)
    exited = []
    waiver.watcher_lock = lambda: object()
    orig_stamp, calls = waiver.own_stamp, []
    waiver.own_stamp = lambda: calls.append(1) or (len(calls) > 1)    # first read: the one it runs; then it changed
    waiver.watch()
    waiver.own_stamp = orig_stamp
    check("UAT-660: o vigia sai sozinho quando o arquivo muda (o launchd reabre)", len(calls) >= 2 and not exited)

    uat731_cases(ok_sign, no_sign, shown)

    passkey_cases(tmp)

    waiver.watcher_lock = _real_lock
    lock_a = waiver.watcher_lock()
    check("o primeiro vigia pega a trava", lock_a is not None)
    check("um segundo vigia não pega a trava", waiver.watcher_lock() is None)

    if FAILS:
        print(f"\n{len(FAILS)} falha(s)")
        return 1
    print("\nwaiver: tudo verde")
    return 0


if __name__ == "__main__":
    sys.exit(main())
