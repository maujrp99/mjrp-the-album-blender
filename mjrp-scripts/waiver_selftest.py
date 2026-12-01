#!/usr/bin/env python3
# cópia carimbada do MJRP Harness · versão 2026-11-30 · fonte 49ee0ed03 · não edite aqui — edite no harness e rode `new_project.py --refresh-kernel`
"""
waiver_selftest.py - the MJRP's waiver (F385, CC-ADR-0070), gate by gate: no waiver refuses as before; a valid one passes once and is
logged; expired, spent, of another gate, of another command, of another HEAD, or with a signature that does not check, refuses.

The Secure Enclave cannot sign here (it needs his finger), so the signature is replaced by a test key on both sides: what is tested is
the scope, the time, the single use and every gate's wiring. Runs in a temporary account folder; touches nothing of the real one.
Exit 0 green, 1 red.
"""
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
        ("deletion_guard", "deletion", {"tool_name": "Bash", "cwd": str(HERE.parent), "tool_input": {"command": "rm -rf docs"}}),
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
    check("main movida para um commit que não descende do HEAD recusa",
          waiver.passes("reference-transaction", root=str(repo), ref="refs/heads/main", old=head, new=other) is None)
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

    if FAILS:
        print(f"\n{len(FAILS)} falha(s)")
        return 1
    print("\nwaiver: tudo verde")
    return 0


if __name__ == "__main__":
    sys.exit(main())
