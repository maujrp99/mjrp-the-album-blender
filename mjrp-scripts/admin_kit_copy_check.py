#!/usr/bin/env python3
# cópia carimbada do MJRP Harness · versão 2026-12-13 · fonte 191db6fac · não edite aqui — edite no harness e rode `new_project.py --refresh-kernel`
"""
admin_kit_copy_check.py - the pre-commit gate of the admin kit copy (F332, REQ-03, CC-ADR-0068): the kit is edited only in the harness, so a
commit in a project that declares `admin_kit:` may not edit the copy there. It reads the INDEX (what the commit will hold) against HEAD:

  1. a staged file inside the kit's folders that differs from the sha256 the staged record (`.mjrp-admin-kit.json`) lists for it, one the
     record does not list, or one it lists that is gone - the plain edit;
  2. the record and the contract disagree on the version;
  3. the record itself changed while its version stayed the same as HEAD's - the digest redone by hand (a real refresh moves the version,
     and a refresh to the same version over a drifted copy leaves the record byte-equal to HEAD's);
  4. the `admin_kit:` block of the contract gone from the index while the copy (or its record) is still there - the declaration erased
     to silence the check.

The first copy (HEAD declares no kit) is judged only by 1 and 2. Reads git only (a child has no harness); exit 0 passes, 1 refuses and
says where to edit, 2 not evaluable (git or the contract unreadable) - and «not evaluated» is never approval.

  python3 mjrp-scripts/admin_kit_copy_check.py <root> --staged
"""
import hashlib
import json
import subprocess
import sys
from pathlib import Path

sys.dont_write_bytecode = True
sys.path[:0] = [str(Path(__file__).resolve().parent)]
from _contract import CONTRACT, read_yaml  # noqa: E402

RECORD = ".mjrp-admin-kit.json"   # new_project_admin_kit.RECORD (this gate travels without the builder)
FOLDER_KEYS = ("ui_path", "core_path", "tools_path")
WHERE = "edite no harness (kits/admin-kit/) e rode `new_project.py --refresh-admin-kit --version X.Y.Z` neste projeto"


class NotEvaluable(Exception):
    pass


def _git(root, *args):
    done = subprocess.run(["git", "-C", str(root), *args], capture_output=True)
    return done.returncode, done.stdout


def _show(root, ref, rel):
    """The bytes of `rel` at `ref` (`:` is the index), or None when it is not there."""
    code, out = _git(root, "show", f"{ref}:{rel}")
    return out if code == 0 else None


def _block(raw):
    try:
        data = read_yaml(raw.decode("utf-8")) or {}
    except Exception as exc:
        raise NotEvaluable(f"o contrato não se lê: {exc}")
    block = data.get("admin_kit") if isinstance(data, dict) else None
    return block if isinstance(block, dict) else None


def _contract_block(root, ref):
    raw = _show(root, ref, CONTRACT)
    return _block(raw) if raw is not None else None


def _record(raw):
    try:
        data = json.loads(raw.decode("utf-8"))
        return str(data["version"]), dict(data["files"]), raw
    except (ValueError, KeyError, TypeError, UnicodeDecodeError):
        return None


def _under(rel, folders):
    return any(rel == f or rel.startswith(f + "/") for f in folders)


def _folders(block):
    return [Path(block[k]).as_posix().rstrip("/") for k in FOLDER_KEYS if block.get(k)]


def _indexed(root, folders):
    code, out = _git(root, "ls-files", "-z", "--", *folders)
    if code != 0:
        raise NotEvaluable("git ls-files falhou")
    return [p for p in out.decode("utf-8").split("\0") if p and not p.endswith(".DS_Store") and "node_modules/" not in p]


def judge(root):
    """[problem] for the index of `root`; raises NotEvaluable."""
    code, _ = _git(root, "rev-parse", "--git-dir")
    if code != 0:
        raise NotEvaluable("não é um repositório git")
    head_block = _contract_block(root, "HEAD")
    new_block = _contract_block(root, "")
    if new_block is None:
        return _erased(root, head_block)
    folders = _folders(new_block)
    raw_record = _show(root, "", RECORD)
    record = _record(raw_record) if raw_record is not None else None
    if record is None:
        return [f"o contrato declara `admin_kit:` e o registro {RECORD} falta ou não se lê neste commit"]
    version, files, _ = record
    problems = _edits(root, folders, files)
    if version != str(new_block.get("version")):
        problems.append(f"o contrato diz admin_kit.version {new_block.get('version')} e o registro diz {version}")
    problems += _redone_digest(root, head_block, version, raw_record)
    return problems


def _edits(root, folders, files):
    problems = []
    for rel, sha in sorted(files.items()):
        data = _show(root, "", rel)
        if data is None:
            problems.append(f"{rel} sumiu do kit")
        elif hashlib.sha256(data).hexdigest() != sha:
            problems.append(f"{rel} foi editado")
    for rel in _indexed(root, folders):
        if rel not in files:
            problems.append(f"{rel} foi acrescentado dentro do kit")
    return problems


def _redone_digest(root, head_block, version, raw_record):
    """Rule 3: HEAD already had a record of the same version and this commit changes it."""
    if head_block is None:
        return []
    head_raw = _show(root, "HEAD", RECORD)
    head = _record(head_raw) if head_raw is not None else None
    if head is not None and head[0] == version and head_raw != raw_record:
        return [f"o registro {RECORD} mudou sem a versão mudar ({version}): o digest foi refeito à mão"]
    return []


def _erased(root, head_block):
    """Rule 4: no `admin_kit:` in the index; fine when HEAD had none or the copy is gone with it."""
    if head_block is None:
        return []
    folders = _folders(head_block)
    left = _indexed(root, folders) if folders else []
    if left or _show(root, "", RECORD) is not None:
        return [f"o bloco `admin_kit:` saiu do contrato mas a cópia do kit ({len(left)} arquivo(s)) e o registro continuam no índice"]
    return []


def main(argv):
    args = [a for a in argv if not a.startswith("--")]
    if not args or "--staged" not in argv:
        print("uso: admin_kit_copy_check.py <raiz> --staged", file=sys.stderr)
        return 2
    try:
        problems = judge(Path(args[0]))
    except NotEvaluable as exc:
        print(f"  [admin-kit] NÃO AVALIOU: {exc}", file=sys.stderr)
        return 2
    if problems:
        print(f"  [admin-kit] a cópia do kit do admin não se edita aqui ({len(problems)}): " + "; ".join(problems[:6])
              + (" …" if len(problems) > 6 else "") + f". {WHERE}.")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
