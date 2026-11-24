---
type: ux-audit
feature: F92
subject: "F92 · o menu de receitas do Blend, a seção «Receitas da Mistura» do Painel e o construtor de receitas por blocos (ramo claude/f92-recipes-in-the-panel, d47936e)"
date: "2026-11-24 17:07"
moment: delivery
judged: "/blend, /admin/recipes e o construtor (build local do ramo, pt-BR, escuro) × design/proposals/f92-recipes/prototype-v1.html, abas «Site · Blend (computador)», «Site · Blend (celular)», «Admin · Receitas», «Admin · Construtor», vista «Só a proposta»"
who_judged: separate-agent
verdict: fail
p0: 0
p1: 1
p2: 5
human_decisions: 0
duration_s: 1500
status: open
---

# Reconferência visual independente · F92 · Receitas no Painel e no menu do Blend

**Veredito: não passa (fail), 0 P0 · 1 P1 · 5 P2.** O sensor avaliou (saída 1 nas duas larguras). Nenhum P0: o ramo pode ir para a `main` com as issues abertas (UAT-318 a UAT-323, `fixing (F92)`). As cinco issues do juiz anterior (UAT-313 a UAT-317) estão consertadas na tela e foram fechadas por esta reconferência.

O P1 real: no celular, o título das telas do Painel sai em 28 px; o protótipo aprovado pede 24 px (UAT-318).

## Como foi rodado
- **Objeto:** o ramo construído (`npx vite build`, pela fila da máquina), servido em 127.0.0.1. Português escolhido pela pessoa (`albumblender:lang = pt`), escuro, 1280 × 800 e 390 × 844, Chromium e WebKit.
- **Referência:** `prototype-v1.html` do ramo (igual ao da `main`), servido em 127.0.0.1, vista «Só a proposta», cada estado posto pelo próprio `applyState()` do protótipo.
- **Bloqueios:** todo contexto do Playwright passa pelo calço do juiz (o `@playwright/test` de `deps`, no scratch): aborta Apple Music, iTunes, Spotify e todo esquema que não é http (`music:`, `itms:`, `spotify:`); o Firebase de produção nunca é alcançado — firestore, identitytoolkit e securetoken respondidos pelo dublê `reports/evidence/F92/panel/firestoreStub.mjs`. O administrador é um registro de mentira no armazenamento da página; nenhuma senha digitada, nenhuma conta real, nenhum app do Mac aberto. Único host abortado visto: `apis.google.com`.
- **O sensor:** `mjrp-scripts/visual_parity/run.mjs reports/evidence/F92/panel-recheck/run/f92-panel.config.mjs` com `W=pc` e `W=ph` (o config do projeto só cobre a Home e a página de entrada), 9 cenários × 2 navegadores: Blend (cartões, Deep cuts no pulo 5, As menos ouvidas), Painel (lista, a recomendada que não some, Configurar Deep cuts, a confirmação do salvar), construtor (os blocos de Deep cuts; nova, pular 10 e pegar 6). `facts.root` = `.site, [data-admin-skin]` (a proposta do juiz anterior). Totais: computador P0 9 · P1 12 · P2 27; celular P0 9 · P1 20 · P2 28. Evidência: `reports/evidence/F92/panel-recheck/pc/2026-11-24/`, `.../ph/2026-11-24/`.
- **Os olhos e as mãos:** `reports/evidence/F92/panel-recheck/run/eyes.mjs`, nas 4 combinações navegador × largura, página inteira dos dois lados: no Blend, escolher Deep cuts, mover o pulo pela seta do teclado (3 → 5), ler a dica, a faixa 1–13, a legenda, as notas, o passo 4 e a barra do celular, escolher As menos ouvidas; no Painel, esconder As menos ouvidas, abrir Configurar, subir Deep cuts três vezes, Salvar → Pôr no ar → salvo, os blocos de Deep cuts, uma nova sem nome, uma cópia de As menos ouvidas. Capturas e textos em `reports/evidence/F92/panel-recheck/eyes/` (`eyes.json`). Sem rolagem lateral, sem erro de página do produto, o foco fica no deslizador.

## As linhas do sensor, julgadas
| Linha (P0/P1) | O que é | Julgamento |
|---|---|---|
| P0 `font: body` (9 cenários, 2 navegadores, 2 larguras) | a fonte do `body` da página comparadora (sistema) contra a do produto (Syne) | falso positivo do juiz: dentro da moldura, o protótipo usa a mesma fonte (pares `pc-admin-list`, `pc-blend-deep5`) |
| P1 `main-width` (computador, 9) | a moldura do protótipo tem 1230 px; o produto ocupa a página (1280) ou não tem a raiz (0 px no Blend) | falso positivo do juiz (moldura) |
| P1 `cards-count` `pc-blend-cards` | o estado «código» do protótipo já tem uma receita escolhida (4 passos); o produto abre sem receita (3) | falso positivo do cenário |
| P1 `cards-count` `ph-blend-deep5`, `ph-blend-least` | no celular o protótipo leva o passo 4 só para a barra de baixo; o produto mantém o cartão «Misture!» e a barra | anterior a esta fatia (a casca do Blend no celular não mudou no ramo); não julgado aqui |
| P1 `text-overflow` `pc-blend-deep5`, `pc-blend-least`: «60m» +13 px | o número da duração (`#blend-duration-display`, caixa `w-12`) passa 13 px da caixa, dentro do espaço entre os elementos | anterior à F92 (linha não tocada pelo ramo); anotado no log, não aberto |
| P1 `font-size: h1` no Blend do celular (26 × 22) | o protótipo acha «Blend» da barra do celular; o produto, «O Menu de Mistura» | falso positivo do juiz (outro elemento) |
| **P1 `font-size: h1` no Painel do celular (24 × 28), 6 cenários** | o título da seção em 28 px; o protótipo declara 24 px até 860 px | **real → UAT-318** |
| P2 `font-size: body`, `header-height`, `token-names`, `cards-order-or-title` | a página comparadora e a barra do site simulada | falso positivo do juiz |

## O que o olho achou (as divergências reais)
| Issue | Sev | Âncora no protótipo | Captura | Evidência | O conserto |
|---|---|---|---|---|---|
| UAT-318 | P1 | CSS `@container (max-width:860px)` `.cms-head h1{font-size:24px}` (Admin · Receitas e Construtor, celular) | `ph/2026-11-24/pairs/webkit-w390-dark/ph-builder-deep.pair.jpg` | 24 px × 28 px nos 6 cenários do Painel; «Os blocos de Deep cuts» em duas linhas | em `public/css/admin-skin.css`, `@media (max-width: 860px) { .cms-head h1 { font-size: 24px } }` |
| UAT-319 | P2 | `.ak-icon{…border:1px solid var(--ak-line)}`, blocos RCP-03 (setas) e BLD-04/05 (− / +) | `pc/2026-11-24/pairs/chromium-w1280-dark/pc-admin-list.pair.jpg`, `pc/…/webkit-w1280-dark/pc-builder-bounds.pair.jpg` | a borda do kit é transparente; só a Caixa a pinta | pintar a borda em `.rcp-ord .ak-icon` e `.rcp-stp .ak-icon` (ou no `.ak-icon` da pele) |
| UAT-320 | P2 | BLD-10, `.pvr` (selo numa linha) | `pc/2026-11-24/pairs/chromium-w1280-dark/pc-builder-deep.pair.jpg` | alturas das linhas da prévia: 32 ×6, 48 ×6 (`eyes.json`) | coluna do selo larga o bastante ou `white-space: nowrap` no selo |
| UAT-321 | P2 | RCP-02, `data-act="save" ${n \|\| code \|\| failed ? '' : 'disabled'}` | `eyes/proto-chromium-1280-admin-list.jpg` × `eyes/product-chromium-1280-admin-list.jpg` | «Salvar» desligado com nada publicado nas 4 combinações | ligar «Salvar» quando a origem é o código ou a leitura falhou |
| UAT-322 | P2 | `rail(false)`: Textos · Caixa · Funções · depois · Receitas da Mistura | `pc/2026-11-24/pairs/chromium-w1280-dark/pc-admin-list.pair.jpg` | menu do produto: Textos · Caixa · Receitas da Mistura · Funções · depois | pôr «Receitas da Mistura» por último, ou o MJRP aprova a ordem nova |
| UAT-323 | P2 | RCP-12, `<ul class="prop">` na confirmação | `pc/2026-11-24/pairs/chromium-w1280-dark/pc-admin-confirm.pair.jpg` | as três linhas sem marcadores | a confirmação como lista com marcadores |

O que bate: os seis cartões do Blend na ordem, com «★ RECOMENDADA» uma só e «EQUILIBRADA»; o bloco do pulo inteiro; a lista do Painel (ícone, nome, nome em inglês, «de blocos / do código», selos, «escondida», interruptor «Aparece / Escondida», «Recomendar / Recomendada», «Configurar / Fechar»); a recomendada que não some, com o motivo; Configurar (textos nos dois idiomas, 8 cores, 10 ícones, os ingredientes, o cartão «Como fica na tela»); a confirmação e o «Salvo e no ar»; o construtor (os 7 blocos, os limites com o aviso, a prévia em OK Computer: 3 puladas, 3 entram; «Dê um nome à receita…»; a cópia de As menos ouvidas com a faixa sem dado); «Criar algoritmo próprio com IA» marcado como depois. Chromium e WebKit iguais. «álbuns», nunca «discos».

Não é divergência: o produto diz «tela de Mistura» onde o protótipo diz «tela de Blend» (é o nome da tela no menu do produto em português); com nada publicado, Deep cuts e As menos ouvidas aparecem (desvio do REQ-04 decidido pelo MJRP, `tasks.md` TASK-02) — mas `info-arch.md` §§ `^f92-blend-code-fallback` e `^f92-admin-recipes-code` ainda dizem «as duas novas nascem escondidas»: um texto a acertar pelo passo de documentação (`mjrp-syncing-docs`); a regra de empate nova no bloco «Sempre» do construtor (TASK-12).

## As issues do juiz anterior, reconferidas
| Issue | Na tela | Fechada |
|---|---|---|
| UAT-313 | rótulo «Quantas das mais populares pular»; «as 3 + 2»; «Pula as 5 mais tocadas… (da 6ª à 8ª)»; faixa 1–13 `ssssstttrrrrr` com «pulada · entra · fica de fora»; «Num álbum com menos faixas com dado, entram menos.» — 4 combinações | sim |
| UAT-314 | «(60 min, pula 5, modo automático)» no passo 4; «Deep cuts · pula 5 · 60 min» na barra do celular | sim |
| UAT-315 | as descrições aprovadas nos dois idiomas; «Deep Cuts» / «Least Played» em inglês | sim |
| UAT-316 | «Sem «Aleatório»: esta receita dá sempre as mesmas faixas.»; sem a opção «Aleatório» | sim |
| UAT-317 | o cartão «As menos ouvidas» desenha a seta para baixo (trending-down) | sim |

## O que não foi comparado
- Uma mistura gerada com álbuns de verdade (os álbuns vêm da Apple, bloqueada); o estado «A leitura falhou» do Painel (o dublê não simula a falha).
- A prévia publicada (staging): não aberta; o build local do mesmo commit foi usado.

## Como rodar de novo
`npx vite build --outDir <scratch>/dist`, depois `W=pc node mjrp-scripts/visual_parity/run.mjs reports/evidence/F92/panel-recheck/run/f92-panel.config.mjs` (e `W=ph`), e `SHIM=… DIST=… PROTO=… OUT=… node reports/evidence/F92/panel-recheck/run/eyes.mjs`; tudo pela fila da máquina (`machine_load.py run`). O config e o script apontam o calço, o servidor e o protótipo pelo scratch do juiz: ajustar os caminhos.
