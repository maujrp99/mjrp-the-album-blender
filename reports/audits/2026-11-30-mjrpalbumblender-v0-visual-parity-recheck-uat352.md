---
type: ux-audit
feature: [UAT-352]
subject: "F80 · reconferência visual independente do conserto da caixa em CSS da página de entrada: os discos da frente não tampam mais a capa erguida (UAT-352), ramo claude/f80-fix-uat-352 em 1ca31ed"
date: "2026-11-30 23:05"
moment: delivery
judged: "o site montado do ramo (dist-branch, em 1ca31ed) × o da base 098dfa6 (dist-main), servidos em 127.0.0.1 pelo roteiro do juiz; referência: a caixa em 3D da própria página, a decisão do MJRP de 2026-11-30 («pode ser um pouco dos 2?») e o «o que deveria acontecer» das issues UAT-352, UAT-237 e UAT-351; Chromium, pt-BR; caixa em CSS com `?nogl` e com «reduzir movimento»; 900, 1024, 1100, 1280 × 800, 1280 × 640, 1366 × 768, 1440 e 1920 de largura e o celular a 390; as oito histórias; o movimento entre as histórias; a caixa em 3D a 1280"
who_judged: separate-agent
verdict: pass
p0: 0
p1: 0
p2: 1
human_decisions: 0
duration_s: 1850
status: closed
---

# Reconferência visual independente · F80 · conserto da caixa em CSS (UAT-352)

**Veredito: passa (pass), 0 P0 · 0 P1 · 1 P2.** O defeito da UAT-352 sumiu no site montado do ramo, em todas as larguras de computador; a UAT-237 e a UAT-351 continuam consertadas na tela parada; o celular e a caixa em 3D não mudaram. Fica um ponto menor, novo, criado pelo conserto: com movimento ligado, um disco vizinho atravessa a capa que sobe por um instante (UAT-353).

**Sobre o tempo:** cerca de 1850 s (com a espera na fila da máquina), bem acima do teto da skill. O pedido cobria oito larguras, dois modos, oito histórias, o movimento e a caixa em 3D; quem pediu decide se vale como está.

**Como medi:** não usei os números nem o modelo de quem consertou. O roteiro (`reports/evidence/F80/recheck-uat352/judge352.mjs`) pinta cada parte da caixa de uma cor (a capa erguida, os discos tombados, os discos em pé, a tábua) e conta os pixels do que o navegador desenha: quanto da capa erguida some quando o resto aparece, e se algum disco tombado aparece ao lado ou embaixo da tábua.

## A issue reconferida

| Issue | Era (base 098dfa6) | Agora (ramo) | Evidência |
|---|---|---|---|
| UAT-352 | A 1280 × 800 os discos da frente tampavam de 26,8% a 36% da área da capa erguida (34,6% a 42,9% da altura); «DUMMY» cortado ao meio | **Consertado.** Criar 0,3% · Blend 0,5% · Playlists 0,4% · Inventário 2,6% da área (12% da altura no Inventário, 0% nas outras). «DUMMY» aparece inteiro. Nas outras larguras (900, 1024, 1100, 1366, 1440, 1920) o pior caso é 5,5%, com `?nogl` e com «reduzir movimento» | `reports/evidence/F80/recheck-uat352/pair-nogl-1280-start-blend-playlists-inventory.jpg`, `reports/evidence/F80/recheck-uat352/measures.txt`, `reports/evidence/F80/recheck-uat352/table-main-vs-branch.txt` |

Comparada com a caixa em 3D (`reports/evidence/F80/recheck-uat352/pair-3d-1280-blend-playlists.jpg`): lá o disco da frente cobre um canto da capa erguida; na caixa em CSS do ramo cobre menos que isso. A linha da UAT-352 no `docs/specs/uat.md` recebeu `recheck independente` (issue aberta por agente).

## O achado novo (1 P2)

| # | Gravidade | O que é | Onde | Como ver |
|---|---|---|---|---|
| UAT-353 | P2 | Com movimento ligado, ao chegar em «Álbuns» e em «Inventário», **o disco vizinho passa pelo meio da capa que sobe**: uma faixa larga de outra capa por cima dela (até 44% da capa aos 90 ms; some aos 210 ms dos 700 ms do movimento). Na base não acontece (0 nos 17 instantes medidos). Parada, a tela está certa | Caixa em CSS, `?nogl` sem «reduzir movimento», 1024 a 1920. `CSS_LEAN` em `public/splash/splash.js` (os 38° de agora) | abrir `/?nogl` a 1280 e rolar de «Criar» para «Álbuns». `reports/evidence/F80/recheck-uat352/moving-nogl-1280-albums-inventory-90-120-150ms.jpg`, `reports/evidence/F80/recheck-uat352/moving-held-instants-branch.txt`, `reports/evidence/F80/recheck-uat352/moving-held-instants-main.txt` |

**Dono:** quem consertou a UAT-352 (F80). É o caminho de reserva (sem WebGL) e dura cerca de 0,1 s, por isso P2. Aberta no `uat.md` como `fixing (F80)`.

## UAT-237 e UAT-351 continuam consertadas

- **UAT-237 (nada de disco tombado fora da caixa):** 0 pixel de disco tombado ao lado ou embaixo da tábua em todas as histórias, de 900 a 1920, com `?nogl` e com «reduzir movimento»; e 0 em todos os quadros com a caixa em movimento (900, 1024, 1280, 1366 e 1920, descendo e subindo a página). O detector foi conferido: recolocando um disco na pose do primeiro desenho, ele acusa 910 px² ao lado da tábua. `reports/evidence/F80/recheck-uat352/measures.txt` (item 2), `reports/evidence/F80/recheck-uat352/moving-as-it-runs-branch.txt`
- **UAT-351 (nenhuma faixa sobre a capa erguida):** na tela parada, nenhum disco aparece por cima da capa erguida, em nenhuma história e largura. Em movimento aparece o defeito novo acima (UAT-353), que é outro: não é o disco de trás parado, é o vizinho cruzando no caminho. Não reabri a UAT-351.

## O resto, conferido

- **Histórias que não puxam disco** (abertura, fim) e «Álbuns», «Vire o lado», 1280: os discos estão no mesmo lugar; o que muda é a tábua mais larga (366 → 457 px desenhados) e, em «Álbuns», a capa da frente 13 px mais alta. `reports/evidence/F80/recheck-uat352/pair-nogl-1280-a1-albums-flip-end.jpg`
- **Celular a 390** (`?nogl` e «reduzir movimento», oito histórias cada): cada disco e a tábua no mesmo lugar da base, ao décimo de pixel.
- **Caixa em 3D a 1280** (WebGL ligado): a cena 3D entra nos dois lados e a pose é a mesma. `reports/evidence/F80/recheck-uat352/pair-3d-1280-blend-playlists.jpg`
- **Sem rolagem lateral e sem erro de página** em nenhum caso.
- **Os testes do conserto** (`test/splash/splash.test.js`, 32 testes) passam no ramo, pela fila da máquina. O teste novo afirma o que a issue pede (no máximo 15% da capa coberta, nada ao lado nem embaixo da tábua), num modelo da tela feito com os números da própria página. Limite: mede por área, não vê o corte da cena, a etiqueta nem o movimento.

## Ressalvas para o olho do MJRP (sem issue)

1. **Janela baixa (1280 × 640):** a cena corta de 85 a 90 px do topo da capa erguida (na base, 73 a 77 px) e os discos da frente tampam até 16,6% do que sobra (Inventário). Bem melhor que a base (47% a 55%), mas é onde o «subir mais» custa: o nome «PORTISHEAD» some no topo. `reports/evidence/F80/recheck-uat352/pair-short-windows-1280x640-1366x768.jpg`
2. **A etiqueta «Na caixa do The Album Blender»** fica por cima do canto de cima da capa erguida a 1280 × 800 (12 px de altura, novo) e a 1366 × 768 (já acontecia na base, agora um pouco mais).
3. **A tábua mais larga:** a 900 e a 1920 os discos tombados ficam quase todos atrás da tábua; a capa erguida parece flutuar sobre uma caixa vazia na frente. A 1280 e a 1440 os discos tombados aparecem e a caixa se lê bem. `reports/evidence/F80/recheck-uat352/pair-narrow-900-1024-1100.jpg`, `reports/evidence/F80/recheck-uat352/pair-wide-1440-1920.jpg`

## O que não foi conferido, e por quê

- **O sensor visual do projeto não rodou:** a caixa em CSS do protótipo aprovado é a de antes do giro em diagonal; a comparação medida foi base × ramo, e a referência entrou pelo olho.
- **Safari, Firefox e um Chrome com placa de vídeo real** (a ordem de desenho em 3D pode variar entre eles); **inglês**; uma caixa publicada pelo Painel com outra quantidade de discos.
- Na volta de «Vire o lado» para «Blend» o detector conta um vão na capa erguida que não é disco, na base e no ramo: as capas dos dois lados trocando. Já é da base; não julguei.
- Nada foi publicado, nada foi clicado nem digitado; Apple, Spotify e o Firebase de produção foram barrados (o único pedido barrado foi `firestore.googleapis.com`).

## Como rodar de novo

`PW=<pasta com node_modules/playwright> DIST=<site montado> SIDE=<main|branch> OUT=<pasta> node reports/evidence/F80/recheck-uat352/judge352.mjs`
`MOTION=1 STEP=1 ONLY=nogl-1280` segura a transição em 17 instantes; `ONLY=3d-1280` captura a caixa em 3D; `OUT=<pasta> node reports/evidence/F80/recheck-uat352/table.mjs` monta a tabela dos dois lados.
