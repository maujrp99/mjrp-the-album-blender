---
type: ux-audit
feature: F92
subject: "F92 · segunda reconferência: UAT-318 a UAT-323, o filtro das faixas longas (REQ-13) e a prévia numa série de exemplo (REQ-14) (ramo claude/f92-recipes-in-the-panel, f7ff1f3)"
date: "2026-11-24 18:47"
moment: delivery
judged: "/admin/recipes e o construtor (build local de f7ff1f3, pt-BR, escuro) × design/proposals/f92-recipes/prototype-v1.html, abas «Admin · Receitas» e «Admin · Construtor», vista «Só a proposta»"
who_judged: separate-agent
verdict: pass
p0: 0
p1: 0
p2: 0
human_decisions: 0
duration_s: 1860
status: closed
---

# Reconferência visual independente · F92 · segunda passada

**Veredito: passa (pass), 0 P0 · 0 P1 · 0 P2.** O sensor avaliou (saída 1 nas duas larguras; nenhuma linha real). As seis issues da primeira passada (UAT-318 a UAT-323) estão consertadas na tela e foram fechadas. As duas partes novas seguem a aparência do protótipo aprovado. Nenhuma issue nova.

## Como foi rodado
- **Objeto:** o ramo `claude/f92-recipes-in-the-panel` (f7ff1f3) trazido para `wip/f92-panel-judge` e construído (`npx vite build`, pela fila da máquina), servido em 127.0.0.1. Português (`albumblender:lang = pt`), escuro, 1280 × 800 e 390 × 844, Chromium e WebKit.
- **Bloqueios:** os mesmos da primeira passada — o calço do juiz aborta Apple Music, iTunes, Spotify e todo esquema que não é http; o Firebase de produção é respondido pelo dublê `reports/evidence/F92/panel/firestoreStub.mjs`; administrador de mentira no armazenamento da página, nenhuma senha, nenhum app do Mac. Os erros gravados na evidência passam por um filtro que troca qualquer `key=` por `key=…`: nenhuma chave nos arquivos desta passada.
- **O sensor:** `mjrp-scripts/visual_parity/run.mjs reports/evidence/F92/panel-recheck-2/run/f92-panel.config.mjs` (`W=pc`, `W=ph`), os 9 cenários da primeira passada. Totais: computador P0 9 · P1 12 · P2 27; celular P0 9 · P1 14 · P2 28. Evidência: `reports/evidence/F92/panel-recheck-2/pc/2026-11-24/`, `.../ph/2026-11-24/`.
- **Os olhos e as mãos:** `reports/evidence/F92/panel-recheck-2/run/eyes2.mjs`, nas 4 combinações: a lista, subir Deep cuts, Salvar (a confirmação), os blocos de Deep cuts, o filtro das longas em 5:00, curtas 4:30 contra longas 4:00. Recortes e textos em `reports/evidence/F92/panel-recheck-2/eyes/` (`eyes.json`).

## As linhas do sensor, julgadas
Sumiu a linha P1 `font-size: h1` do Painel no celular (UAT-318). As que ficam são as da primeira passada, com o mesmo julgamento (relatório `...-recheck-f92-panel.md`): `font: body` e `main-width` (a moldura da página comparadora), `cards-count` de `pc-blend-cards` (o cenário), `cards-count` do Blend no celular e `text-overflow` «60m» (anteriores à fatia), `font-size: h1` do Blend no celular (outro elemento). Nenhuma real.

## As issues da primeira passada, reconferidas (4 combinações)
| Issue | Na tela | Fechada |
|---|---|---|
| UAT-318 | o título do Painel a 24 px no celular e 28 px no computador; «Os blocos de Deep cuts» numa linha | sim |
| UAT-319 | as setas da ordem e o − / + do construtor com borda de 1 px (`rgba(255,255,255,.18)`, a linha do kit) | sim |
| UAT-320 | todas as linhas da prévia com 32 px; nenhum selo em duas linhas | sim |
| UAT-321 | «Salvar» ligado com nada publicado | sim |
| UAT-322 | o menu: Textos · Caixa · Funções · depois · Receitas da Mistura | sim |
| UAT-323 | a confirmação como lista com marcadores (`disc`) | sim |

## As duas partes novas, contra a aparência aprovada
| Parte | Âncora no protótipo | Captura | O que se vê | Julgamento |
|---|---|---|---|---|
| REQ-13 · «Tirar faixas mais longas que …» | bloco 5 «Tirar as faixas curtas» (`#b-short`, deslizador e saída em negrito à direita) | `eyes/proto-chromium-1280-block5-short.jpg` × `eyes/product-chromium-1280-block5-off.jpg`, `…-block5-long.jpg`, `…-block5-crossed.jpg` | o bloco 5 vira «Tirar as faixas curtas e as longas», com dois deslizadores do mesmo desenho, cada um com seu rótulo e a saída («nenhuma», «menos de 4:30», «mais de 5:00»); com as duas cruzadas, o bloco fica vermelho, diz como consertar, a prévia espera e «Guardar os blocos» desliga; os selos «longa demais · NN» e a contagem «N longas demais» em aviso, como «curta demais» | segue o aprovado |
| REQ-14 · a prévia numa série de 3 álbuns | BLD-10 (`aside.pv`: «Como ler», contagens, linhas com o selo «entra / pulada / fica de fora / sem dado · NN») | `eyes/proto-chromium-1280-preview.jpg` × `eyes/product-chromium-1280-preview.jpg`, `eyes/product-webkit-390-preview.jpg` | «O que esta série daria», «A playlist que sai: 8 faixas · 48:55 dos 3 álbuns da série», as contagens da série, e cada álbum com seu título e as linhas no mesmo desenho, os mesmos selos numa linha; o seletor de álbum some (a série substitui) | segue o aprovado |

## O que não foi comparado
- Uma mistura gerada com álbuns de verdade (Apple bloqueada); o estado «A leitura falhou» do Painel.
- A tela de Blend não mudou nesta rodada (só a regra de empate dos algoritmos); o sensor a refez e nada mudou.

## Nota para quem integra
`reports/evidence/F92/raw/browser-proof-*.json` (commit aac4d2c, da primeira fatia, não deste juiz) ainda guarda a chave de API web do Firebase dentro de um endereço; o builder mascarou a da evidência do juiz, não essas.

## Como rodar de novo
`npx vite build --outDir <scratch>/dist`, `W=pc|ph node mjrp-scripts/visual_parity/run.mjs reports/evidence/F92/panel-recheck-2/run/f92-panel.config.mjs` e `SHIM=… DIST=… PROTO=… OUT=… node reports/evidence/F92/panel-recheck-2/run/eyes2.mjs`, tudo pela fila da máquina; os caminhos do calço e do protótipo apontam o scratch do juiz.
