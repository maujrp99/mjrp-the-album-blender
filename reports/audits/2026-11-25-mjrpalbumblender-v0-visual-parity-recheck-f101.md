---
type: ux-audit
feature: F101
subject: "F101 · reconferência visual independente: «Textos» do Painel organizado como o protótipo aprovado A2 (ramo claude/f101-texts-organized até bf50ff4 × design/proposals/f101-texts/option-a2-side-list-b-index.html)"
date: "2026-11-25 21:37"
moment: delivery
judged: "build local do ramo (bf50ff4, vite build feito pelo juiz) × o protótipo A2 aberto do arquivo, pt-BR, Chromium e WebKit, 1280 × 800 e 390 × 844, administrador de prova (registro substituto, sem senha), banco substituto em memória; estados: tela com textos aguardando, só os que aguardam, busca, busca vazia, textos com tela própria, texto do Painel, editando, confirmar, conflito, folha do celular"
who_judged: separate-agent
verdict: fail
p0: 0
p1: 0
p2: 2
human_decisions: 0
duration_s: 1292
status: closed
---

# Reconferência visual independente · F101 · «Textos» organizado (A2)

**Veredito: reprova por dois detalhes pequenos (fail), 0 P0 · 0 P1 · 2 P2.** A tela construída é o protótipo A2: a lista ao lado em formato de índice, as áreas, as contagens, a busca e o filtro por tela, a folha do celular e as funções antigas estão iguais e funcionam nos dois navegadores. Com `p0: 0` o ramo segue para a `main`; os dois P2 viraram issues do ramo (UAT-347 e UAT-348).

## O sensor (a prova do juiz)

- Comando: `DIST=<build do ramo> OUT=reports/evidence/F101/recheck node reports/evidence/F101/recheck/judge.mjs` (pela fila `machine_load.py run --label f101-judge`). Saída 0.
- Totais: **92 de 92 verificações passam** (23 por navegador e largura): `reports/evidence/F101/recheck/judge-proof.txt`.
- Fatos medidos dos dois lados (ponto de 9 px laranja, linha de 1 px, anel e fundo da tela aberta, 236 px de largura, presa ao rolar, fontes, etiquetas de contagem, botão do celular de 52 px, linhas da folha de 48 px): **808 leituras do protótipo, nenhuma diferença de forma no site**, nos 18 pares comparados: `reports/evidence/F101/recheck/judge-facts.json`.
- A prova de quem construiu (`reports/evidence/F101/texts/browser-proof.txt`, 148 de 148) não foi usada como veredito; o juiz escreveu a sua, com outros dados (os do cenário «muitos aguardam» do protótipo) e em português.

## Os olhos nos pares (protótipo à esquerda, site à direita)

Capturas em `reports/evidence/F101/recheck/`: `proto-<navegador>-<largura>-<estado>.jpg` e `prod-<navegador>-<largura>-<estado>.jpg`.

| Bloco | Pares olhados | Julgamento |
|---|---|---|
| A lista ao lado como índice (pontos na linha, nome à esquerda, contagem à direita, anel e fundo na tela aberta, legenda) | `waiting` Chromium e WebKit 1280 | igual |
| Áreas dobradas com o total e a seta; «O Painel» com a etiqueta «novo» | `menu`, `conflict` 1280 | igual; a regra de dobrar é a mesma (aberta a área da tela em uso ou com algo aguardando) |
| Cabeçalho da tela (nome, área, N textos, N aguardam você) e a faixa de aprovar | `waiting` 1280 e 390 | igual |
| «Só os que aguardam você» em todas as telas, por tela, com «N de M» | `only` 1280 | igual na forma; **as caixas de marcar diferem → UAT-347** |
| Busca agrupada por tela; telas sem resultado apagadas, ponto vazado | `search` 1280 | igual (245 em 16 telas no site, 240 em 15 no protótipo: dado) |
| Os oito textos com tela própria (linha tracejada, «Abrir … →», a nota no alto) | `menu` 1280 | igual |
| Editando, confirmar, conflito; Descartar e Salvar na barra do alto | `edit`, `confirm`, `conflict` 1280 e 390; `texts-webkit-1280-8-editing.jpg` de quem construiu | igual |
| Celular: o botão «Tela · área» e a folha «Escolha a tela» | `waiting` e `sheet` 390, Chromium e WebKit | igual na forma; **o respiro lateral da lista na folha difere → UAT-348** |

## As mãos na tela (no site construído, Chromium e WebKit, 1280 e 390)

Tudo passou: a tela clicada fica marcada e vai para o endereço; a área dobra e desdobra; no celular a folha abre, escolhe a tela e fecha; «Ver mais 30» traz 30; aprovar um texto, aprovar os selecionados (2) e aprovar todos da tela gravam só o que dizem e as contagens acompanham (30 → 29 → 27 → 24); o filtro mostra as 4 telas com pendência na ordem das áreas; «Abrir a tela» de um grupo abre a tela; a busca agrupa e a busca vazia oferece limpar; os oito textos com tela própria não têm «Editar» e abrem Identidade e marca, Ícone e aba e Topo e menu; um texto do Painel («Salvar» → «Salvar agora») é editado, descartado, editado de novo, confirmado, publicado e lido de volta pelo próprio Painel, sem entrar em «aguardando»; o conflito mostra as três versões e «Salvar a minha» grava a minha; inglês e português lado a lado a 1280; sem rolagem lateral; sem erro no console; nenhum pedido a Apple ou Spotify; o Firebase de produção nunca foi alcançado.

## As diferenças declaradas por quem construiu, julgadas

| Diferença | Julgamento |
|---|---|
| «O Painel» com 13 telas e 915 textos (protótipo: 11 e 639) | dado: telas do Painel nascidas depois do protótipo; a forma é a mesma |
| «Ver mais N» traz N (o protótipo dizia 30 e trazia 60) | correção de um defeito do protótipo; conferido (30 → 60 linhas) |
| O arquivo de texto (.md) mantém a ordem antiga | fora da tela julgada; não comparado |
| Os textos do próprio Painel nascem aprovados | decisão de modelo, não de forma; conferido: nenhum entra em «aguardando» depois de publicado |

## Issues novas abertas (do ramo, trilha do agente)

- **UAT-347 (P2):** as caixas de marcar de «Textos» são as do navegador, pequenas (13 px) e azuis; no protótipo têm 18 px e são laranja. Pares: `prod-chromium-1280-only.jpg` × `proto-chromium-1280-only.jpg`. Já era assim nos Textos da F100.
- **UAT-348 (P2):** no celular, a lista dentro de «Escolha a tela» fica 10 px mais perto das bordas que no protótipo. Par: `prod-chromium-390-sheet.jpg` × `proto-chromium-390-sheet.jpg`.

## Fora do escopo, só registrado

- **O «Voltar» do navegador depois de «Abrir … →» sai do Painel** (vai para `/start`), porque toda navegação do Painel troca a entrada do histórico em vez de somar uma. É a convenção do Painel desde a F100 (está na `main`), não da F101; fica registrado no log para o MJRP decidir se vira issue.
- **As margens laterais do Painel a 390** são maiores que as do protótipo (o botão da tela tem 326 px, não 366): é a moldura do Painel da F100, igual nas outras seções.
- **«Traduzir do …» aparece apagado** no site de prova e como botão no protótipo: estado (sem a fonte de tradução no banco substituto), não forma.

## O que não foi comparado

- «Lendo» e «a leitura falhou» (^f101-texts-reading, ^f101-texts-read-failed): são o portão do Painel, que o ramo não mudou; sem captura.
- A paleta clara: o Painel só tem a escura.

## Como rodar de novo

`npx vite build --outDir <pasta>` no ramo, depois `DIST=<pasta> OUT=reports/evidence/F101/recheck node reports/evidence/F101/recheck/judge.mjs`.
