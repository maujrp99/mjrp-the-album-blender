# Paridade visual — F94 · o esqueleto e a falha da passagem entre as telas (pc) × produto (2026-11-24)

Gerado por `mjrp-scripts/visual_parity/run.mjs`. Linhas: (cenário, checagem) que divergem; "projetos" são as condições (navegador-viewport-paleta) onde diverge. Dado diferente não conta.

**Totais (linhas):** P0 2 · P1 2 · P2 4

## Por checagem

| Sev | Checagem | Cenários | Condições |
|---|---|---|---|
| P0 | font: body | 2 | 2 |
| P1 | font-size: body | 2 | 2 |
| P2 | header-height | 2 | 2 |
| P2 | token-names | 2 | 2 |

## Por cenário

| Sev | Checagem | Cenário | Condições | Protótipo | Produto |
|---|---|---|---|---|---|
| P0 | font: body | pc-failed | todas (2) | -apple-system (-apple-system, "system-ui", "Segoe UI", system-ui, sans-serif) | Syne (Syne, sans-serif) |
| P0 | font: body | pc-waiting | todas (2) | -apple-system (-apple-system, "system-ui", "Segoe UI", system-ui, sans-serif) | Syne (Syne, sans-serif) |
| P1 | font-size: body | pc-failed | todas (2) | 14px | 16px |
| P1 | font-size: body | pc-waiting | todas (2) | 14px | 16px |
| P2 | header-height | pc-failed | todas (2) | 72px | 117px |
| P2 | header-height | pc-waiting | todas (2) | 72px | 117px |
| P2 | token-names | pc-failed | todas (2) | só no protótipo: --amber --bg --on --orange --tline --tmuted --tpanel --ttext | só no produto: --bar-w --home-dock-h --home-eq-grad --home-flame --home-flame-a --home-flame-b --home-flame-text --home-line --home-muted --home-panel --home-soft --home-text-font --neon-blue --neon-green --neon-orange - |
| P2 | token-names | pc-waiting | todas (2) | só no protótipo: --amber --bg --on --orange --tline --tmuted --tpanel --ttext | só no produto: --bar-w --home-dock-h --home-eq-grad --home-flame --home-flame-a --home-flame-b --home-flame-text --home-line --home-muted --home-panel --home-soft --home-text-font --neon-blue --neon-green --neon-orange - |
