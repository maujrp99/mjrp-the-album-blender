---
type: ux-audit
feature: [UAT-356, UAT-357]
subject: "F96 · reconferência visual independente dos dois consertos da página de entrada no celular: a legenda da caixa não corta mais o nome do álbum em celular estreito (UAT-356) e o link do passo «Álbuns» vem antes da ilustração (UAT-357), ramo claude/f80-fix-uat-354 em 84d88b8 (último commit de tela: bd6c842)"
date: "2026-12-01 03:38"
moment: delivery
judged: "o site montado do ramo (84d88b8) × o do commit anterior ao conserto (cdc0208, pai de bd6c842), montados pelo juiz de cópias limpas, pela fila da máquina, com as capas reais (`VITE_SPLASH_COVERS=real`, como no `.env` do projeto), e servidos em 127.0.0.1 pelo roteiro dele; referência: o «o que deveria acontecer» das issues UAT-356, UAT-357 e UAT-298; Chromium com toque (2x) a 320 × 700, 360 × 780, 375 × 812 e 390 × 844, visitante e com conta, português e inglês, com movimento e com «reduzir movimento» (32 casos), mais a legenda sozinha de 300 a 400 px, de 2 em 2; o computador a 1280 × 800 e a 1440 × 900, visitante e com conta"
who_judged: separate-agent
verdict: pass
p0: 0
p1: 0
p2: 0
human_decisions: 0
duration_s: 740
status: closed
---

# Reconferência visual independente · F96 · a legenda da caixa em celular estreito (UAT-356) e o link do passo «Álbuns» (UAT-357)

**Veredito: passa (pass), 0 P0 · 0 P1 · 0 P2.** No site montado do ramo, o nome do álbum na legenda aparece inteiro em toda largura de 300 a 400 px, sem palavra partida e sem «…», e os cinco passos de «Como funciona» mostram rótulo, título, texto, link e só depois a ilustração. A 375 e a 390 a abertura não muda. No computador, o visitante vê a mesma página, elemento por elemento; com conta, só o passo «Álbuns» muda (o link sobe para cima do cartão) e fica igual aos outros quatro. Nenhum defeito novo.

**Sobre o tempo:** cerca de 740 s desde o primeiro comando no produto, acima do teto da skill. O pedido cobria duas montagens, quatro larguras de celular, duas de computador, dois idiomas e as duas condições de conta; quem pediu decide se vale como está. As duas montagens saíram uma segunda vez: a primeira veio com os álbuns fictícios (a cópia limpa não traz o `.env`), e refiz com as capas reais. O relatório «em andamento» (`verdict: running`) não foi commitado no começo: o pedido proibia escrever na pasta do ramo nos primeiros 15 minutos.

**Como medi:** roteiros próprios (`reports/evidence/F96/recheck-uat357/judge357.mjs` e `cmp357.mjs`), sem código de quem consertou. A legenda é medida palavra por palavra (em quantas linhas cada palavra é desenhada, e se sai da caixa do nome); o botão, pelo lugar, pela altura e por estar por cima no próprio centro. Os passos, pela ordem no documento e pela ordem de cima para baixo na tela. A página inteira, pelo lugar e tamanho de todo elemento à vista, antes × depois. 590 conferências por lado: antes 505 passam e 85 falham (todas da UAT-356 e da UAT-357); no ramo 590 passam, 0 falham.

## As issues reconferidas

| Issue | Era (cdc0208, antes do conserto) | Agora (ramo 84d88b8) | Evidência |
|---|---|---|---|
| UAT-356 | Nome cortado com «…» de 300 a 366 px em português e até 370 px em inglês (o botão em inglês é mais largo): «The Velvet / Undergrou… / & Nico» a 360, «The / Velvet / Under… / & Nico» a 320 | **Consertado.** Nos 16 casos a 320 e 360 (com e sem conta, português e inglês, com e sem movimento) e nas 48 larguras da varredura, nenhuma palavra partida, nada cortado, 0 px sobrando. A 360 o nome fica numa linha, com o ano e o crédito embaixo e o botão «Ouça no Apple Music» depois, à esquerda (200 × 44 px; em inglês 206 × 44); a 320 o nome ocupa duas linhas («The Velvet Underground & / Nico»). A legenda tem praticamente a mesma altura de antes a 360 (133,4 → 132,5 px) e fica mais baixa a 320 em inglês (170 → 152,9 px). Depois de um toque em «EN» na própria página, segue inteira. A página continua com a largura exata da tela | `reports/evidence/F96/recheck-uat357/sheet-captions-320-360.jpg`, `sheet-opening-phone.jpg`, `before-vs-after.txt`, `results-before.txt`, `results-after.txt` |
| UAT-357 | Com conta, no passo «Álbuns» o link «Ver seus álbuns →» embaixo do cartão, nos 16 casos de celular e nos 2 de computador | **Consertado.** Nos 16 casos de celular com conta, os cinco passos são lidos e vistos como rótulo, título, texto, link, ilustração. O link de «Álbuns» fica 20 px abaixo do texto e 20 px acima do cartão, igual aos outros quatro; 44 px de altura, mesma cor, mesma letra e sublinhado. O passo e a página ficam da mesma altura | `reports/evidence/F96/recheck-uat357/sheet-steps-phone-360-signed-in.jpg`, `before-vs-after.txt` |

As linhas da UAT-356 e da UAT-357 no `docs/specs/uat.md` receberam `recheck independente` (issues abertas por agente).

## O que não mudou, como pedido

- **375 e 390, visitante (8 casos):** todo elemento da página no mesmo lugar e do mesmo tamanho; a legenda é a mesma (nome em 3 linhas, botão ao lado). As fotos da abertura diferem em menos de 0,2% dos pixels, nas brasas e barrinhas animadas.
- **375 e 390, com conta (8 casos):** só o passo «Álbuns» muda (o link sobe 319 px a 375 e 303 px a 390, o cartão desce 50 px); a página tem a mesma altura.
- **Computador, visitante, 1280 e 1440:** idêntico, elemento por elemento (189 elementos). As fotos diferem em 183 a 2009 pixels de 1 a 1,3 milhão, todos na cena da caixa; duas fotos do mesmo site antes do conserto diferem entre si em 283 a 1984 pixels (`reports/evidence/F96/recheck-uat357/same-site-twice.txt`): é o que se mexe sozinho na cena, não o conserto.
- **Computador, a legenda:** idêntica nos quatro casos.

## O passo «Álbuns» no computador, com conta: fica bem?

Fica. A 1280 e a 1440 o link «Ver seus álbuns →» sobe para logo abaixo do texto (20 px, como nos outros passos) e o cartão «Seu ranking · exemplo» vem depois, 12 px abaixo do link. Agora os cinco passos têm a mesma ordem: texto, link laranja, ilustração. Antes, «Álbuns» era o único com o link no pé do cartão. O cartão não é cortado, o passo tem a mesma altura (712 px a 1280, 718 px a 1440) e a página também. O respiro de 12 px entre o link e o cartão é o mesmo que o cartão já tinha a mais para o visitante (26 px contra 14 px nos outros passos). `reports/evidence/F96/recheck-uat357/sheet-steps-1280-signed-in.jpg`, `sheet-steps-1440-signed-in-and-visitor.jpg`

## Para saber, sem issue

- **O botão desce em algumas larguras em que antes cabia ao lado:** a 368 px em português e a 374 px em inglês o nome já aparecia inteiro em 3 linhas ao lado do botão; agora fica numa linha com o botão embaixo. Nada cortado nos dois jeitos; é só onde a troca acontece (um pouco acima dos 367 px da issue).
- **A 375 em inglês a coluna do nome tem cerca de 1 px de folga** para «Underground». Num aparelho que desenhe a letra um pouco mais larga, o botão desce para baixo do nome em vez de cortar: o conserto cobre esse caso.

## O que não foi conferido, e por quê

- **Safari de verdade (iPhone), um Android de verdade e o Firefox.** Só Chromium com toque.
- **A caixa publicada pelo dono:** o pedido ao Firestore de produção é barrado, então a legenda vista é a do conjunto fixo. Uma palavra sozinha mais larga que a legenda inteira ainda termina em «…» (dito por quem consertou na issue), e a regra que segura a altura da legenda nesse caso (`.caption.held`) não foi exercida.
- **A caixa em 3D no computador:** a biblioteca 3D (`cdn.jsdelivr.net`) ficou barrada nos dois lados; a caixa vista foi a em CSS. O conserto não toca nela.
- **O sensor visual do projeto não rodou**, pelo mesmo motivo das reconferências anteriores. A comparação medida foi antes × depois.
- O computador em inglês, larguras entre 400 e 1280, o celular deitado.
- Nada foi publicado. O único toque foi na troca de idioma; nenhum link foi aberto. Hosts barrados: `cdn.jsdelivr.net` e `firestore.googleapis.com`.

**Os testes do conserto** (`test/splash/splash.test.js` e `test/splash/creditWrapsOnThePhone.test.js`, 45 testes) passam na cópia do ramo, pela fila da máquina.

## Como rodar de novo

`PW=<pasta com node_modules/playwright> DIST=<site montado> SIDE=<before|after> OUT=<pasta> node reports/evidence/F96/recheck-uat357/judge357.mjs` (`ONLY=<começo do nome do caso>` escolhe casos), nos dois lados; depois `PW=<idem> OUT=<a mesma pasta> node reports/evidence/F96/recheck-uat357/cmp357.mjs` compara e, com `SHEETS=<json>`, monta as folhas. Montar com `VITE_SPLASH_COVERS=real`.
