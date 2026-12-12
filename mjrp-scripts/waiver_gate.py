# cópia carimbada do MJRP Harness · versão 2026-12-12 · fonte 9a29520f9 · não edite aqui — edite no harness e rode `new_project.py --refresh-kernel`
"""
waiver_gate.py - what every Claude Code hook asks before it refuses (F385, CC-ADR-0070): a valid waiver of the MJRP, proven by his Touch ID,
for THIS gate and THIS exact action. The action is the Bash command, or for another tool its input as canonical JSON (what
`waiver.py request --command` must be given). Any doubt is no waiver: the gate refuses as before.
"""
import json
import sys

import pathlib as _pl, sys as _sys  # noqa: E401  (F73 GV-06: this script's folder on sys.path even when it is loaded by path)
_sys.path[:0] = [d for d in [str(_pl.Path(__file__).resolve().parent)] if d not in _sys.path]
import _boot  # noqa: F401  (the scripts folder on sys.path, F73 R17)



ARCHIVE_TOOL = "mcp__ccd_session_mgmt__archive_session"


def action_text(data):
    tool_input = (data or {}).get("tool_input") or {}
    command = tool_input.get("command")
    if (data or {}).get("tool_name") == "Bash" and isinstance(command, str):
        return command
    if (data or {}).get("tool_name") == ARCHIVE_TOOL:
        # UAT-657: the app adds `session`/`_consent`/`reason` after the agent builds the call; only the session id is the action
        tool_input = {"session_id": tool_input.get("session_id")}
    return json.dumps(tool_input, sort_keys=True, ensure_ascii=False)


def waived(gate, data):
    """True (and the «quebrado por ordem do MJRP» line on stderr) when a waiver covers it; it is spent."""
    try:
        import waiver
        wid = waiver.passes(gate, command=action_text(data))
    except Exception:  # noqa: BLE001
        return False
    if wid:
        print(waiver.broken_line(gate, wid), file=sys.stderr)
        return True
    return False
