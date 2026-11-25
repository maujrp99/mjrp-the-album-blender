---
type: ux-audit
feature: F99
subject: "F99 slice 1 · reconferência visual independente: o ramo não muda nenhuma tela (claude/f99-source-language até 5739fa4 × main ba13128)"
date: "2026-11-25 11:04"
moment: delivery
judged: "build local do ramo (5739fa4) × build local da main (ba13128, código idêntico ao da base af42dda), pt-BR, Chromium, 1280 × 800 e 390 × 844, telas /start, /albums, /blend, /playlists com o mesmo mundo de álbuns"
who_judged: separate-agent
verdict: pass
p0: 0
p1: 0
p2: 0
human_decisions: 0
duration_s: 1500
status: closed
---

# Reconferência visual independente · F99 slice 1 · nenhuma tela muda

**Veredito: passa (pass), 0 P0 · 0 P1 · 0 P2.** O ramo só acrescenta uma linguagem de fonte de ranking, o validador e o interpretador, sem tela. Provado de três jeitos: o site construído é idêntico byte a byte, as telas são idênticas e a ordem da «equilibrada» é idêntica.

## O que foi conferido
| Prova | Resultado |
|---|---|
| Site construído (`vite build`, pela fila da máquina) do ramo × da main: `diff -rq dist-main dist-branch` | **sem nenhuma diferença** (mesmos arquivos, mesmos bytes). O `import()` tardio de `ranking/index.js` não tem quem o chame, então o empacotador não o leva ao app. `dist-diff.txt` |
| Telas `/start` (início), `/albums` (Álbuns), `/blend` (mistura), `/playlists`, a 1280 e a 390, mesmo mundo de álbuns, animações paradas, Chromium | PNG idêntico em 7 de 8; `playlists-1280` difere só pelo relógio «Última atualização: hh:mm:ss» (o HTML das 8 telas é idêntico depois de tirar a hora). Nenhum erro de página nos dois lados. `branch/`, `main/`, `shots.mjs` |
| Ordem da «equilibrada» (`createRankingStrategy('balanced')`) na amostra fixa do teste de ouro: 21 álbuns, 156 faixas | idêntica (a ordem, a posição de origem, o título e o `_rank`; só os ids aleatórios das faixas variam e foram ignorados). `order-branch.json`, `order-main.json` |

## Limites
- O sensor do projeto (`sensors.visual`, comparação com a referência aprovada) não foi rodado: como o site construído é idêntico ao da main, não há o que comparar com a referência que já não valha para a main. WebKit não foi usado.
- A geração de playlist não foi percorrida pela tela (clicando), só a estratégia no nó sobre a amostra fixa; a tela de mistura foi comparada parada.
- Bloqueios: tudo que não é http para 127.0.0.1 foi abortado (Google Fonts, Firebase, Apple, Spotify); sem conta, chave ou app do Mac aberto.

## Divergências reais
Nenhuma; nenhuma issue aberta em `uat.md`. Nada com o MJRP.

## Como rodar de novo
`node reports/evidence/F99/slice-1-recheck/shots.mjs <nome> <dist> <pasta>` nos dois builds; a ordem com `order.tmp.test.js` (vitest, trocando `/ROOT`, `/SAMPLE`, `/OUT`).
