---
type: ux-audit
feature: [UAT-237, UAT-351]
subject: "F80 · reconferência visual independente do conserto da caixa em CSS da página de entrada: os discos inclinados dentro da caixa (UAT-237) e a faixa sobre a capa erguida (UAT-351), ramo claude/f80-fix-uat-237 em 81268a9"
date: "2026-11-30 21:22"
moment: delivery
judged: "o site montado do ramo (dist-final) × o da main antes do conserto (dist-main), servidos em 127.0.0.1 pelo roteiro do juiz; referência: o protótipo aprovado design/inception/splash-crate-v2.html, a caixa em 3D da própria página e o «o que deveria acontecer» das duas issues; Chromium, pt-BR, 1280 × 800 e 390 × 844; caixa em CSS com `?nogl` e com «reduzir movimento»; as oito histórias; caixa em 3D a 1280"
who_judged: separate-agent
verdict: pass
p0: 0
p1: 0
p2: 1
human_decisions: 0
duration_s: 574
status: closed
---

# Reconferência visual independente · F80 · conserto da caixa em CSS (UAT-237, UAT-351)

**Veredito: passa (pass), 0 P0 · 0 P1 · 1 P2.** Os dois defeitos sumiram no site montado do ramo, o celular e a caixa em 3D não mudaram. Fica um ponto menor, novo, criado pelo conserto: os discos da frente agora tampam o pé da capa erguida (UAT-352).

**Sobre o tempo:** 574 s, acima do teto de 5 minutos da skill. O pedido cobria mais do que o teto comporta (duas larguras, dois modos, oito histórias, a transição e a caixa em 3D); quem pediu decide se vale como está ou se quer uma passada curta.

## As duas issues reconferidas

| Issue | Era | Agora | Evidência |
|---|---|---|---|
| UAT-237 | Os discos da frente saíam pela lateral da caixa: cunha branca à esquerda e uma lâmina clara por baixo da tábua (até 89 px para fora e 2 px abaixo da tábua, na `main`) | **Consertado.** Nas quatro histórias que inclinam discos (Criar, Blend, Playlists, Inventário), com `?nogl` e com «reduzir movimento», nada aparece ao lado nem embaixo da tábua. O disco mais baixo termina 24 px acima do pé da tábua | `reports/evidence/F80/recheck-uat237/pairs-1280-default-headless-main-vs-branch.jpg`, `reports/evidence/F80/recheck-uat237/pair-nogl-1280-blend-playlists-gpu-compositing.jpg`, `reports/evidence/F80/recheck-uat237/measures.txt` |
| UAT-351 | Uma faixa de outro disco atravessava a capa erguida, perto do topo. Reproduzi na `main` nas quatro histórias que erguem um disco do meio | **Consertado.** Nenhuma faixa no ramo, parada ou chegando na história | `reports/evidence/F80/recheck-uat237/pairs-1280-default-headless-main-vs-branch.jpg`, `reports/evidence/F80/recheck-uat237/moving-nogl-1280-blend-playlists.jpg` |

As duas linhas do `docs/specs/uat.md` receberam `recheck independente` (são issues abertas por agente).

## O achado novo (1 P2)

| # | Gravidade | O que é | Onde | Como ver |
|---|---|---|---|---|
| UAT-352 | P2 | Os discos da frente, agora quase em pé, **tampam de 36% a 44% da altura da capa erguida** (na `main` eram 3% a 15%; na caixa em 3D e no protótipo a capa fica quase inteira). Em «Blend» o título «DUMMY» fica cortado ao meio; em «Playlists» some o menino na água. A capa erguida ainda se lê como o álbum em foco: é a mais alta, a metade de cima aparece e a legenda embaixo diz o nome | Caixa em CSS, 1280, Criar, Blend, Playlists e Inventário. `CSS_LEAN` em `public/splash/splash.js` (`drop: 8`, `deg: 12`) | abrir `/?nogl` a 1280 e rolar até «Lado A · 3 — Blend». `reports/evidence/F80/recheck-uat237/pair-nogl-1280-blend-playlists-gpu-compositing.jpg`, `reports/evidence/F80/recheck-uat237/pair-3d-1280-blend-playlists.jpg` (a caixa em 3D, para comparar), `reports/evidence/F80/recheck-uat237/measures.txt` |

**Dono:** quem consertou a UAT-237 (F80). É o caminho de reserva (sem WebGL ou com «reduzir movimento»), por isso P2. Aberta no `uat.md` como `fixing (F80)`.

## O resto, conferido

- **Histórias sem disco inclinado** (abertura, Álbuns, «Vire o lado», fim), 1280: iguais à `main`; só as fagulhas do fogo mudam. `reports/evidence/F80/recheck-uat237/pair-nogl-1280-a1-flip.jpg`
- **Transição com movimento ligado** (`?nogl` sem «reduzir»): três instantes (120, 300 e 520 ms) chegando em cada uma das cinco histórias. Nada sai da caixa no caminho; a faixa da `main` não aparece no ramo. `reports/evidence/F80/recheck-uat237/moving-nogl-1280-blend-playlists.jpg`, `reports/evidence/F80/recheck-uat237/moving-branch-start-albums-inventory.jpg`
- **Celular a 390** (`?nogl`, «reduzir movimento» e sem nada): igual à `main` em todas as histórias, pixel a pixel, fora as fagulhas do fogo na abertura e no fim. `reports/evidence/F80/recheck-uat237/pair-nogl-390-a1-blend-end.jpg`
- **Caixa em 3D a 1280** (WebGL ligado): mesma pose na `main` e no ramo nas sete poses capturadas (a de «Vire o lado» saiu na pose de Playlists); nenhuma capa atravessa a madeira (UAT-289). `reports/evidence/F80/recheck-uat237/pair-3d-1280-blend-playlists.jpg`, `reports/evidence/F80/recheck-uat237/pair-3d-1280-start-inventory.jpg`
- **Sem rolagem lateral e sem erro de página** em nenhum caso. `reports/evidence/F80/recheck-uat237/run-default-headless-branch.txt`
- **Os testes do conserto** (`test/splash/splash.test.js`, 31 testes) passam no ramo, pela fila da máquina.

## Uma ressalva sobre a faixa (UAT-351)

A faixa depende de como o navegador compõe a cena. No Chromium sem cabeça padrão ela aparece na `main` e some no ramo. Forçando a composição pela placa de vídeo (SwiftShader), ela não aparece nem na `main`. Ou seja: a prova vale para o modo em que o defeito existia; não conferi num Chrome com placa de vídeo real, nem no Safari ou no Firefox.

## O que não foi conferido, e por quê

- **O sensor visual do projeto não rodou:** a caixa em CSS do protótipo aprovado é a de antes do giro em diagonal (câmera de frente, discos tombados a 38°), então a comparação medida foi `main` × ramo, e a referência entrou pelo olho.
- **Safari, Firefox e um Chrome com placa de vídeo real**; **1440, 1920 e 900 de largura** (o pedido era 1280 e 390).
- **Inglês**; uma caixa publicada pelo Painel com outra quantidade de discos.
- **A transição quadro a quadro:** vi três instantes por história, não o filme inteiro.
- A contagem `top-over-lifted` dos arquivos `run-*.txt` não vale como prova (o teste de ponto do navegador não segue o que é pintado em 3D); a prova da faixa é a imagem.
- Nada foi publicado, nada foi clicado nem digitado; Apple, Spotify e o Firebase de produção foram barrados (o único pedido barrado foi `firestore.googleapis.com`).

## Como rodar de novo

`PLAIN=1 ONLY=nogl-1280,reduce-1280,nogl-390 PW=<pasta com node_modules/playwright> DIST=<site montado> SIDE=<main|branch> OUT=<pasta> node reports/evidence/F80/recheck-uat237/judge.mjs`
Sem `PLAIN=1` roda também a caixa em 3D (`3d-1280`), com a composição pela placa de vídeo. `BLOCK=center TRACKS=flip` captura a história «Vire o lado».
