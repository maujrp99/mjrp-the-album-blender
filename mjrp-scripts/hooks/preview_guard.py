#!/usr/bin/env python3
# cópia carimbada do MJRP Harness · versão 2026-11-30 · fonte 49ee0ed03 · não edite aqui — edite no harness e rode `new_project.py --refresh-kernel`
"""preview_guard.py - the PreToolUse hook on `preview_start`: a page session opens no preview (F351, UAT-587, orchestrator rule 31).

The app asks the MJRP's permission in the window of the session that asked, and he does not watch a page session's window: the F267 and F264
sessions stayed stopped for hours (2026-11-16/17). A page session is one in a LINKED worktree whose branch or lease names a feature; the
orchestrator (the main checkout) and a session with no feature (the Designer) pass, because he watches those windows. It refuses (exit 2, the
reason and the way out on stderr). A doubt of its own passes (exit 0) and says so: `stuck_session.py` is the net that wakes the orchestrator.
"""
import json
import re
import sys
from pathlib import Path

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

TOOL = re.compile(r"^mcp__\w+__preview_start$")


def page_feature(cwd):
    """The feature ids of the page session in `cwd`, or [] when it is not a page session."""
    import returned_check
    import session_lease
    if returned_check.is_orchestrator(cwd):
        return []
    branch = (session_lease._git(cwd, "branch", "--show-current") or "").strip()
    found = {f"F{n:02d}" for n in session_lease.branch_features(branch)}
    top = (session_lease._git(cwd, "rev-parse", "--show-toplevel") or "").strip()
    if top:
        found |= {session_lease.feature_id(l.get("feature")) for l, s in session_lease.leases(top) if s == "active"} - {None}
    return sorted(found)


def main():
    try:
        data = json.load(sys.stdin)
        if not TOOL.match(str(data.get("tool_name") or "")):
            return 0
        features = page_feature(data.get("cwd") or ".")
    except Exception as exc:  # noqa: BLE001
        print(f"preview-guard: nao avaliou ({type(exc).__name__}: {exc})", file=sys.stderr)
        return 0
    if not features:
        return 0
    print(f"preview-guard: sessão de página ({', '.join(features)}) não abre prévia: o app pede a permissão do MJRP numa janela que ele não "
          "olha e a sessão fica parada (UAT-587, regra 31). Confira a tela com um navegador sem janela (script de captura, Playwright). "
          "Se o MJRP precisa ver, commite o arquivo e leve ao orquestrador por `SendMessage` o caminho e o que olhar; ele abre.",
          file=sys.stderr)
    return 2


if __name__ == "__main__":
    sys.exit(main())
