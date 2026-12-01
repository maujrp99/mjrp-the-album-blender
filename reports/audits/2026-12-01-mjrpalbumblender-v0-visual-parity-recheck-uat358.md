---
type: ux-audit
feature: [UAT-358]
subject: "F80/F96 · reconferência visual independente do conserto da UAT-358: no primeiro carregamento a caixa, a legenda e a fileira do celular não mostram mais o conjunto fixo antes da caixa publicada, ramo claude/f80-fix-crate-first-load (último commit de tela: b804aab; prévia em 509cf78)"
date: "2026-12-01 08:15"
moment: delivery
judged: "a prévia staging do ramo (https://mjrp-playlist-generator--staging-2nu8kutx.web.app, 509cf78, com o banco de verdade, só leitura) × produção (https://mjrp-playlist-generator.web.app, a versão antes do conserto); navegador embutido (Chromium) a 375 × 812 (preset mobile, toque) e a 1280 × 800, visitante, português; referência: o «o que deveria acontecer» da UAT-358 e a página de produção"
who_judged: separate-agent
verdict: pass
p0: 0
p1: 0
p2: 0
human_decisions: 0
duration_s: 130
status: closed
---

# Reconferência visual independente · F80/F96 · a caixa no primeiro carregamento (UAT-358)

**Veredito: passa (pass), 0 P0 · 0 P1 · 0 P2.** Na prévia staging, com a caixa publicada de verdade, o conjunto fixo («The Velvet Underground & Nico») nunca fica à vista: a caixa, a legenda (nome, ano, botão do Apple Music) e a fileira do celular ficam escondidas até a leitura terminar e aparecem uma vez, já com «Surrender (20th Anniversary Edition)», no esmaecer de sempre. Em produção o mesmo teste mostra o defeito. O resto da página não mudou: mesmos lugares e tamanhos, mesma altura.

**Como medi:** um quadro de mesma origem (iframe) abre a página do zero, sem o roteiro de quem consertou, e a cada quadro de animação (`requestAnimationFrame`) lê a classe `crate-ready`, o texto de `#who`, a capa da frente e, subindo pelos pais, a opacidade e a visibilidade efetivas de `#who`, `#am`, `.crate-css` e `.shelf`. Uma linha por mudança de estado. Depois de assentar, captura de tela e o lugar e tamanho dos elementos, staging × produção.

## O primeiro carregamento, quadro a quadro

| Condição | Staging (o conserto) | Produção (antes) |
|---|---|---|
| 375 × 812 | 237 ms: o conjunto fixo no documento, **escondido** (caixa, legenda, botão e fileira `hidden`) · 401 ms: `crate-ready`, já «Surrender», ainda escondido · 434 → 968 ms: aparece uma vez, opacidade 0,04 → 1,00 (o esmaecer de 0,6 s), sempre «Surrender» | 317 ms: **«The Velvet Underground & Nico» à vista**, com a caixa · 481 ms: troca para «Surrender» (o defeito) |
| 1280 × 800 | 309 ms: o fixo escondido · 350 ms: `crate-ready` com «Surrender» · 451 ms: legenda, botão e caixa à vista, «Surrender» · 539 ms: a caixa 3D entra (`live`), com «Surrender» na frente (captura) | não medido quadro a quadro; depois de assentar, igual ao staging |

Nenhum quadro, em nenhuma das duas larguras, mostra o nome ou a capa do conjunto fixo à vista no staging.

## O que não mudou

- **375 × 812, depois de assentar:** a captura é a mesma que a de produção (abertura, caixa, legenda «Surrender (20th Anniversary…» com o botão ao lado, barra de baixo). A altura da página é a mesma (4851 px); a contagem de elementos com tamanho, por pai, é igual nas duas, exceto a fileira do celular, que aparece com 15 ou 20 álbuns conforme o momento da leitura — em produção, lida de novo, tinha os mesmos 20. É o carregamento preguiçoso da fileira, não o conserto.
- **1280 × 800:** cabeçalho, título, botões, palco, legenda, `#who`, `#am`, as nove seções e o rodapé no mesmo lugar e do mesmo tamanho nas duas; altura 4578 px nas duas. A capa da frente da caixa 3D difere entre as duas capturas porque a caixa folheia sozinha; a legenda diz «Surrender» nas duas.

## Para saber, sem issue

- A 375 o nome «Surrender (20th Anniversary Edition)» termina em «Anniversary…» na legenda, igual em produção: é a palavra longa já citada na UAT-356, anterior a este conserto.
- O risco que quem consertou deixou em aberto (a caixa publicada chegar depois do teto de 1,5 s na prévia com o banco de verdade) não apareceu aqui: a leitura terminou em ~0,35–0,40 s. As medidas foram com o cache já quente (a página tinha sido aberta uma vez antes do quadro de teste); um primeiro acesso frio, num celular de verdade, não foi medido.

## O que não foi conferido, e por quê

- «Reduzir movimento» e sem script: não exercidos no navegador; lidos no diff de `public/splash.html` (`transition:none` para `#who`, `#am`, `.shelf`; o `<noscript>` devolve opacidade e visibilidade) e cobertos pelos testes do conserto.
- Inglês, com conta, Safari/WebKit e Firefox, um celular de verdade, o sensor visual do projeto (mesmo motivo das reconferências anteriores).
- Nada foi escrito: nenhuma entrada, nenhum clique além da navegação.
