#!/usr/bin/env python3
# cópia carimbada do MJRP Harness · versão 2026-12-12 · fonte 075fe0cbc · não edite aqui — edite no harness e rode `new_project.py --refresh-kernel`
"""canon_check.py - the design canon is applied while the screen is made, not caught afterwards by the critique.

The incident (2026-12-07, mjrp-video-ccenter): the v6 prototype of the vccenter was approved and built with ten visual
parity rechecks and no UX audit. The parity checks compared the product with the prototype, so whatever the prototype
got wrong in UX was copied faithfully. Inside `mjrp-designing-ui` the canon was "read on demand by ID", the
prototype's self-check named 31 of the canon's 118 IDs, and explore rounds applied only "what of the canon costs
nothing". MJRP: «a skill que faz o design já deveria considerar e implementar criticamente» - the critique should be a
second eye, not the net. Decided (MJRP, 2026-12-07 17:06 BRT): mandatory reading of the canon, every screen decision
tied to its IDs, a self-check generated from the canon (all IDs in scope, plus the house checks: states, 390 px,
screen text, filters), and a refusal to deliver while any answer is "Não".

The rule:
  - the scope `design` (mjrp-designing-ui, every round, explore and converge) is every rule of the disciplines HI, DE,
    CO, CP, IN, AH, RC, IA and MP - production AND judgment: the designer judges its own screen; with `--site`, CW too;
  - the scope `build` (mjrp-implementing-tasks, a task that touches a screen) is the behaviour a picture does not show:
    IN, AH, RC and CO;
  - each scope adds the house checks (CASA-*), which no canon ID states on its own;
  - a retired rule (its text marked *retirada*) is left out;
  - every row is answered Sim, Não or N/A, and carries its evidence: for Sim, where on the screen (the inventory ID,
    the state's block ID, the measure); for N/A, why it does not apply. One "Não", one blank, one missing ID: refused.

Modes:
  python3 canon_check.py print [--canon <file>] [--scope design|build] [--site]
      prints every rule in scope, whole - the mandatory reading at the start of a round. Exit 0.
  python3 canon_check.py new <prototype or screen> [--canon <file>] [--scope design|build] [--site] [--out <file>]
      writes the checklist to answer, `<prototype>.canon-check.md` beside it (never overwrites). Exit 0, 2 on error.
  python3 canon_check.py check <checklist.md> [--canon <file>]
      the gate: exit 0 passes, 1 refused (lists each row and why), 2 not evaluable.
The canon is found from the current folder or the checklist upwards: `docs/wiki/harness/design-canon.md` (a child
project's stamped copy) or `docs/wiki/kernel/design/design-canon.md` (the harness). Standard library only.
"""
import argparse
import datetime
import hashlib
import re
import sys
from pathlib import Path

CANON_PATHS = (Path("docs/wiki/harness/design-canon.md"), Path("docs/wiki/kernel/design/design-canon.md"))
SCOPES = {
    "design": ("HI", "DE", "CO", "CP", "IN", "AH", "RC", "IA", "MP"),
    "build": ("IN", "AH", "RC", "CO"),
}
HOUSE = {
    "design": [
        ("CASA-01", "Estados: todo template tem dado, vazio, carregando, erro e offline desenhados, cada um com o texto do Content Map e o seu block ID."),
        ("CASA-02", "iPhone: cada tela foi aberta e olhada a 390×844 - sem rolagem lateral, alvos de toque e quebras de linha conferidos; mobile não é a web espremida."),
        ("CASA-03", "Texto da interface: todo elemento com dado ou ação tem texto ou um «sem» declarado; botão diz verbo e resultado; erro diz o que houve e como sair; rótulo visível, nunca só placeholder; texto do agente marcado como proposta."),
        ("CASA-04", "Filtros e facetas (N/A se a tela não filtra): o filtro aplicado fica visível, sai com um toque, há «limpar tudo», nenhuma combinação leva a zero sem dizer por quê, e no celular os filtros abrem numa bandeja."),
    ],
    "build": [
        ("CASA-01", "Estados: cada estado do protótipo aprovado foi construído e capturado; um estado que o protótipo não desenhou NÃO foi improvisado - voltou para a mjrp-designing-ui (responda Não até voltar desenhado)."),
        ("CASA-02", "iPhone: cada estado foi capturado também a 390×844, sem rolagem lateral, com alvos ≥ 44 pt."),
        ("CASA-03", "Texto da interface: os textos da tela construída são os do Content Map do info-arch.md (ou do copy deck), palavra por palavra."),
        ("CASA-04", "Filtros e facetas (N/A se a tela não filtra): o comportamento do protótipo - filtro visível, remoção, «limpar tudo», zero explicado, bandeja no celular - funciona no produto."),
    ],
}
ANSWERS = {"sim": "Sim", "s": "Sim", "yes": "Sim", "y": "Sim",
           "não": "Não", "nao": "Não", "n": "Não", "no": "Não",
           "n/a": "N/A", "na": "N/A", "n.a.": "N/A", "n.a": "N/A"}
ROW_ID = re.compile(r"^\*\*(?P<id>[A-Z]{2}-\d+)\*\*$")
CHECK_ROW = re.compile(r"^\|\s*(?P<id>(?:[A-Z]{2}|CASA)-\d+)\s*\|")
FM_KEY = re.compile(r"^(?P<k>[a-z_0-9]+):\s*(?P<v>.*?)\s*$", re.M)


def find_canon(start):
    here = Path(start).resolve()
    for d in [here, *here.parents]:
        for rel in CANON_PATHS:
            if (d / rel).is_file():
                return d / rel
    return None


def rules(canon_text):
    """Every rule of the canon: (id, discipline, tipo, text), in page order; retired rules left out."""
    out = []
    for line in canon_text.splitlines():
        if not line.startswith("| **"):
            continue
        inner = line.strip().strip("|").strip()
        parts = [p.strip() for p in inner.split(" | ")]
        if len(parts) < 4:
            continue
        m = ROW_ID.match(parts[0])
        tipo = parts[-2]
        if not m or tipo not in ("produção", "julgamento"):
            continue
        text = " | ".join(parts[1:-2])
        if "retirada" in text.lower()[:80]:
            continue
        rid = m.group("id")
        out.append((rid, rid.split("-")[0], tipo, text))
    return out


def in_scope(all_rules, scope, site=False):
    disc = set(SCOPES[scope]) | ({"CW"} if site and scope == "design" else set())
    return [r for r in all_rules if r[1] in disc]


def short(text, limit=170):
    plain = re.sub(r"\*\*|\*|`", "", text).replace("|", "/")
    first = re.split(r"(?<=\.)\s", plain, maxsplit=1)[0]
    return first if len(first) <= limit else first[: limit - 1].rstrip() + "…"


def sha(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()[:16]


def frontmatter(text):
    if not text.startswith("---"):
        return {}
    end = text.find("\n---", 3)
    return {m.group("k"): m.group("v") for m in FM_KEY.finditer(text[3:end])} if end > 0 else {}


def render(target, canon, scope, site):
    rows = in_scope(rules(canon.read_text(encoding="utf-8")), scope, site)
    today = datetime.date.today().isoformat()
    lines = [
        "---",
        "kind: canon-check",
        f"subject: {target}",
        f"scope: {scope}",
        f"site: {'yes' if site else 'no'}",
        f"canon: {canon}",
        f"canon_sha: {sha(canon)}",
        f"generated: {today}",
        "---",
        "",
        f"# Canon check · {Path(str(target)).name}",
        "",
        "Responda cada linha com **Sim**, **Não** ou **N/A**. Evidência: em Sim, onde na tela (ID do inventário, block ID do",
        "estado, a medida); em N/A, por que não se aplica. Um Não, um `?` ou uma linha a menos e a entrega é recusada:",
        "`python3 mjrp-scripts/canon_check.py check <este arquivo>`.",
        "",
        "| ID | Tipo | Regra | Resposta | Evidência |",
        "|---|---|---|---|---|",
    ]
    for rid, _d, tipo, text in rows:
        lines.append(f"| {rid} | {tipo} | {short(text)} | ? |  |")
    for hid, text in HOUSE[scope]:
        lines.append(f"| {hid} | casa | {text} | ? |  |")
    return "\n".join(lines) + "\n", len(rows) + len(HOUSE[scope])


def parse_checklist(text):
    """{id: (answer_raw, evidence)} from the table rows."""
    got = {}
    for line in text.splitlines():
        m = CHECK_ROW.match(line)
        if not m:
            continue
        cells = [c.strip() for c in line.strip().strip("|").split("|")]
        if len(cells) < 5:
            got[m.group("id")] = ("", "")
            continue
        got[m.group("id")] = (cells[-2], cells[-1])
    return got


def problems(checklist, canon=None):
    """List of (id, why) - empty passes; None when not evaluable (no canon, no front matter)."""
    path = Path(checklist)
    if not path.is_file():
        return None
    text = path.read_text(encoding="utf-8")
    fm = frontmatter(text)
    scope = fm.get("scope")
    if fm.get("kind") != "canon-check" or scope not in SCOPES:
        return None
    canon = Path(canon) if canon else find_canon(path.parent) or find_canon(Path.cwd())
    if not canon or not canon.is_file():
        return None
    wanted = [r[0] for r in in_scope(rules(canon.read_text(encoding="utf-8")), scope, fm.get("site") == "yes")]
    wanted += [h[0] for h in HOUSE[scope]]
    got = parse_checklist(text)
    out = []
    for rid in wanted:
        if rid not in got:
            out.append((rid, "falta a linha (regra nova no cânone? gere de novo com `new --out` e responda)"))
            continue
        raw, ev = got[rid]
        ans = ANSWERS.get(raw.strip().strip("*").lower())
        if ans is None:
            out.append((rid, f"sem resposta ({raw or 'vazio'})"))
        elif ans == "Não":
            out.append((rid, f"Não - corrija a tela antes de entregar ({ev or 'sem evidência'})"))
        elif not ev.strip():
            out.append((rid, f"{ans} sem evidência" + (" (onde na tela?)" if ans == "Sim" else " (por que não se aplica?)")))
    return out


def main(argv):
    ap = argparse.ArgumentParser(prog="canon_check.py")
    sub = ap.add_subparsers(dest="mode", required=True)
    for name in ("print", "new"):
        p = sub.add_parser(name)
        if name == "new":
            p.add_argument("target")
            p.add_argument("--out")
        p.add_argument("--canon")
        p.add_argument("--scope", choices=sorted(SCOPES), default="design")
        p.add_argument("--site", action="store_true")
    c = sub.add_parser("check")
    c.add_argument("checklist")
    c.add_argument("--canon")
    a = ap.parse_args(argv)

    if a.mode == "check":
        probs = problems(a.checklist, a.canon)
        if probs is None:
            print(f"canon_check: não avaliável - {a.checklist} sem front matter `kind: canon-check` válido, ou cânone não encontrado")
            return 2
        if probs:
            print(f"canon_check: RECUSADO - {len(probs)} linha(s) em {a.checklist}:")
            for rid, why in probs:
                print(f"  {rid}: {why}")
            return 1
        print(f"canon_check: ok - {a.checklist}")
        return 0

    canon = Path(a.canon) if a.canon else find_canon(Path.cwd())
    if not canon or not canon.is_file():
        print("canon_check: cânone não encontrado (docs/wiki/harness/design-canon.md ou docs/wiki/kernel/design/design-canon.md)")
        return 2
    if a.mode == "print":
        rows = in_scope(rules(canon.read_text(encoding="utf-8")), a.scope, a.site)
        print(f"# Cânone de design · escopo {a.scope} · {len(rows)} regras · {canon}\n")
        for rid, _d, tipo, text in rows:
            print(f"{rid} ({tipo}): {text}\n")
        print("# Checagens da casa\n")
        for hid, text in HOUSE[a.scope]:
            print(f"{hid}: {text}\n")
        return 0
    out = Path(a.out) if a.out else Path(str(a.target) + ".canon-check.md")
    if out.exists():
        print(f"canon_check: {out} já existe - responda esse, ou passe --out para uma versão nova")
        return 2
    body, n = render(a.target, canon, a.scope, a.site)
    out.write_text(body, encoding="utf-8")
    print(f"canon_check: {out} escrito, {n} linhas a responder")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
