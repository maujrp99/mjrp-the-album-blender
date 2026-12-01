---
type: ux-audit
feature: [UAT-354, UAT-355]
subject: "F80, F96 · reconferência visual independente dos consertos da página de entrada: na caixa em CSS o disco de trás não passa mais por cima da capa que desce (UAT-354) e, no celular, a fila de álbuns não corta mais o nome (UAT-355), ramo claude/f80-fix-uat-354 em c76829c"
date: "2026-12-01 02:52"
moment: delivery
judged: "o site montado do ramo (c76829c) × o da main (ecec286), montados pelo juiz de cópias limpas, pela fila da máquina, e servidos em 127.0.0.1 pelo roteiro dele; referência: o «o que deveria acontecer» das issues UAT-354, UAT-355, UAT-353, UAT-352, UAT-351 e UAT-237, das linhas do celular UAT-285 a UAT-301 e a caixa em 3D da própria página; Chromium, pt-BR; caixa em CSS com `?nogl` (movimento ligado) e com «reduzir movimento», a 1280 × 800 e a 1440 × 900; as 14 passagens entre as oito histórias com o movimento segurado em 32 instantes, mais as 4 por «Vire o lado»; a caixa em 3D a 1280; o celular com toque a 390 × 844, 375 × 812 e 360 × 780"
who_judged: separate-agent
verdict: pass
p0: 0
p1: 0
p2: 2
human_decisions: 0
duration_s: 1150
status: closed
---

# Reconferência visual independente · F80, F96 · consertos da caixa em CSS (UAT-354) e da fila de álbuns no celular (UAT-355)

**Veredito: passa (pass), 0 P0 · 0 P1 · 2 P2.** No site montado do ramo, nenhum disco de trás passa mais por cima da capa que desce, nem da que sobe, em nenhum instante de nenhuma passagem, a 1280 e a 1440. Parada, a caixa é a mesma da `main`, pixel a pixel. No celular, os 15 nomes da fila aparecem inteiros e os botões ficam numa linha só. Os dois P2 são defeitos pequenos do celular que já estavam na `main` (não vieram destes consertos): UAT-356 e UAT-357.

**Sobre o tempo:** cerca de 1150 s desde o primeiro comando no produto, bem acima do teto da skill. O pedido cobria duas montagens, duas larguras, o movimento inteiro, a caixa em 3D e o celular em várias larguras; quem pediu decide se vale como está.

**Como medi:** roteiros próprios (`reports/evidence/F80/recheck-uat354/judge354.mjs` para a caixa, `phone354.mjs` para o celular), sem código de quem consertou. Do juiz da UAT-353 aproveitei a ideia de pintar cada disco de uma cor só dele, com a sombra ligada. A conta é outra e mais larga: para **cada disco que se mexe** (não só a capa erguida), a página é fotografada com todos os discos e só com ele, e conto quanto dele fica atrás de um disco que está **mais ao fundo** na fila (o defeito: disco de trás nunca cobre disco da frente). O movimento foi parado de dois jeitos, um conferindo o outro: as transições da página seguradas em 32 instantes exatos (de 0 a 860 ms), e o relógio de animação do navegador 20 vezes mais lento, com a página fotografada andando. As duas montagens (`main` em ecec286, ramo em c76829c) saíram de cópias limpas, pela fila da máquina, com as capas reais.

## As issues reconferidas

| Issue | Era (`main` ecec286) | Agora (ramo c76829c) | Evidência |
|---|---|---|---|
| UAT-354 | Ao sair de «Álbuns» (para «Criar» ou para «Blend») e de «Inventário» (para «Playlists»), o disco de trás cobre a capa que desce: até 58,2% da capa a 1280 e 52,7% a 1440 em «Álbuns», 44,1% e 47,5% em «Inventário» (pior instante entre 100 e 110 ms) | **Consertado.** 0% e 0 px em todo disco que se mexe, nos 32 instantes das 14 passagens, a 1280 e a 1440, e nas 4 passagens por «Vire o lado» de verdade; 0% também em 41 instantes mais finos entre 80 e 160 ms (de 2 em 2 ms), em volta do fim das esperas. Com o relógio lento e a página andando, 0% na capa que desce nas três passagens, nas duas larguras | `reports/evidence/F80/recheck-uat354/zoom-1280-albuns-to-criar-90-to-320ms.jpg`, `zoom-1280-inventario-to-playlists-90-to-320ms.jpg`, `zoom-1440-albuns-to-blend-90-to-320ms.jpg`, `moving-1280-albuns-to-criar.jpg`, `moving-1280-albuns-to-blend.jpg`, `moving-1280-inventario-to-playlists.jpg`, `moving-1440-albuns-to-criar.jpg`, `moving-1440-inventario-to-playlists.jpg`, `held-instants-main.txt`, `held-instants-branch.txt`, `slowed-clock-as-it-runs-main.txt`, `slowed-clock-as-it-runs-branch.txt`, `held-instants-through-vire-o-lado-branch.txt`, `held-instants-fine-80-to-160ms-branch.txt` |
| UAT-355 | No celular, o primeiro nome da fila «Na caixa do The Album Blender» cortado em duas linhas («The Velvet Underground &…»), em todos os casos (390, 375 e 360 px; português e inglês; com e sem conta) | **Consertado.** Nos 8 casos do celular os 15 nomes aparecem inteiros (o mais longo em 3 linhas), os 15 botões «Ouça no Apple Music» na mesma linha (mesmo topo e mesmo pé), 44 px de altura, no pé de cada cartão; nada sobreposto, nada cortado no pé da fila, a página sem rolagem lateral. A fila ficou 17,5 px mais alta (259 → 276,5 px) | `reports/evidence/F80/recheck-uat354/phone-row-main-vs-branch.jpg`, `phone-main.txt`, `phone-branch.txt` |

As linhas da UAT-354 e da UAT-355 no `docs/specs/uat.md` receberam `recheck independente` (issues abertas por agente).

**UAT-353 continua em 0:** a capa que sobe tem 0% atrás de disco de trás nos 32 instantes das passagens em que uma capa sobe, a 1280 e a 1440 (na `main`, que ainda não tem esse conserto, até 57,9% e 52,5%). Com o relógio 20 vezes mais lento a conta dá até 6,4% perto dos 90 ms; é do método, não da tela: as duas fotos de cada instante saem com alguns milissegundos de diferença, justo quando a capa arranca. Com o relógio 100 vezes mais lento o mesmo número cai para 1,0% ou menos (cinco vezes menor, como o intervalo entre as fotos), e com o movimento segurado dá 0%. `reports/evidence/F80/recheck-uat354/moving-1280-criar-to-albuns-uat353.jpg`, `slowed-clock-100x-as-it-runs-branch.txt`

## O que encontrei (2 P2, os dois já existiam na `main`)

| Issue | O que é | Dono | Evidência |
|---|---|---|---|
| UAT-356 (P2) | Num celular com menos de 367 px de largura (360 px, comum em Android), a legenda da caixa corta o nome do álbum no meio: «The Velvet / Undergrou… / & Nico». A 375 e a 390 aparece inteiro | F96 (quem conserta: `mjrp-debugging`) | `reports/evidence/F80/recheck-uat354/uat356-caption-cut-at-360.jpg`, `caption-on-narrow-phones.txt` |
| UAT-357 (P2) | No celular, com conta, o link do passo «Álbuns» («Ver seus álbuns») vem depois da ilustração; nos outros quatro passos vem antes, como a UAT-298 pede | F96 (quem conserta: `mjrp-debugging`) | `reports/evidence/F80/recheck-uat354/uat357-step-link-after-the-illustration.jpg`, `phone-branch.txt` |

Nenhum dos dois veio deste ramo (iguais na `main`), e nenhum impede o merge.

## O que não regrediu no computador

- **Caixa parada (UAT-237, UAT-351, UAT-352), 1280 e 1440, com `?nogl` e com «reduzir movimento»:** nas 32 histórias (8 × 4 casos) todo disco tem o mesmo lugar, a mesma pose e o mesmo empilhamento da `main`, e as fotos são iguais pixel a pixel, pintadas e em cores reais (em 16,7 milhões de pixels, 145 diferentes nas fotos pintadas e 72 nas de cores reais, todos em «Fim» a 1280, nas barrinhas animadas da etiqueta da cena). Nenhum disco atrás de outro mais ao fundo; a capa erguida com no máximo 3,7% coberto (sombra) e 2,4% por disco da frente («Inventário» a 1280), iguais aos da `main`. `reports/evidence/F80/recheck-uat354/settled-main-vs-branch.txt`, `settled-main.txt`, `settled-branch.txt`
- **«Reduzir movimento»:** nada espera. Dois quadros depois da rolagem todo disco já está no lugar final nas 16 histórias (1280 e 1440), com 0 transição rodando; a duração e a espera valem `0s/0s` para o navegador.
- **Caixa em 3D a 1280 (UAT-289):** a cena 3D entra nos dois lados e mostra o mesmo em «Abertura», «Criar», «Blend», «Playlists» e «Inventário». O arquivo montado da cena 3D é igual ao da `main`, fora o nome do arquivo que ele importa. A UAT-289 é do MJRP: não fechei, só confirmei que este ramo não mexe nela. `reports/evidence/F80/recheck-uat354/pair-3d-1280-criar-blend-playlists-inventario.jpg`, `crate-3d-main.txt`, `crate-3d-branch.txt`
- **Rolagem rápida por várias histórias** (o caso que quem consertou disse não ter coberto): seis sequências em que a próxima troca começa com a anterior pela metade (a cada 80, 160, 240 e 320 ms), com o relógio lento e todo disco medido. Na `main`, cruzamento de 47% a 59% em todas; no ramo, de 1,5% a 12,2% no pior instante, e a soma dos pixels cruzados cai de 9 a 300 vezes. Esses números do ramo incluem o erro do método descrito acima (aqui maior, porque são 8 fotos por instante), então são um teto. O ramo nunca fica pior que a `main`. `reports/evidence/F80/recheck-uat354/fast-scroll-chains-main.txt`, `fast-scroll-chains-branch.txt`
- **Sem rolagem lateral e sem erro de página** em nenhum caso. **Os testes dos consertos** (`test/splash/splash.test.js` e `test/splash/creditWrapsOnThePhone.test.js`, 40 testes) passam no ramo, pela fila da máquina.

## O celular (Chromium com toque, 2x)

Oito casos no ramo: 390 × 844 e 375 × 812 (visitante, português), e a 390 também «reduzir movimento», inglês e com conta; 360 × 780 com e sem conta; 375 em inglês com conta. 516 conferências: 511 passam, 5 falham, e as 5 são os dois achados acima (na `main`: 494 passam, 22 falham: as mesmas 5 e as 17 da UAT-355).

- **Cada história** (as nove paradas da página, fotografadas): a página tem exatamente a largura da tela, nada sai de lado, nenhum texto cortado nem menor que 12 px (fora o achado da legenda a 360), cada passo com rótulo, título, texto e uma ilustração só. `reports/evidence/F80/recheck-uat354/phone-390-every-stop-branch.jpg`
- **A caixa:** a leve, em CSS, na diagonal (30°), 8 capas carregadas, nenhuma erguida; a biblioteca 3D nunca é pedida; nenhuma história mexe nela (0 transição), então as esperas de 90 e 100 ms nunca entram no celular.
- **A fila com os nomes em três linhas:** fica bem. O nome mais longo («The Velvet Underground & Nico») ocupa 3 linhas, seis ocupam 2 e oito ocupam 1; a folga entre o nome e o botão vai de 8 a 25,5 px e os botões continuam alinhados; os cartões têm a mesma altura (262,5 px); a ponta do terceiro álbum fica à vista; as setas (44 px) ficam livres da barra de baixo. Em inglês, por toque em «EN», o mesmo.
- **O dedo** (toque do próprio navegador): de lado sobre a fila anda a fila e não a página; para cima sobre a fila rola a página sem trocar de álbum; de lado sobre uma história não empurra a página; para cima rola. As setas andam e voltam; no fim da fila o último álbum fica inteiro e a seta de avançar desliga. Todas essas conferências passam, nos 8 casos.
- **A barra de baixo:** presa no pé em todas as paradas, cinco itens de 78 × 75 px a 390, rótulos sem encostar; sem conta o «Criar» abre o app e os outros levam aos passos (toque em «Playlists» leva à história); com conta, cada item leva à sua tela do app.

**As linhas do celular postas como `fixed` neste ramo (UAT-285 a UAT-301):** conferi por amostra, no site montado, e seguram: UAT-285 e UAT-287 (os 15 álbuns com o mesmo botão, cada um para a página dele no Apple Music), UAT-286 e UAT-290 (a legenda com álbum e ano e o botão de 44 px; fora o corte a 360, UAT-356), UAT-288 (nenhum «disco/discos»), UAT-291 (rótulo, título e texto antes da ilustração), UAT-292 (a abertura começa no título), UAT-293 e UAT-297 (caixa na diagonal, sem botão grande), UAT-294 (sem botão grande com conta), UAT-295 («The Album Blender» inteiro), UAT-296 («Catalogue…»), UAT-299 (a fila, as setas, o dedo), UAT-300 («Criar» abre o app), UAT-301 (largura exata a 390, 375 e 360, com conta). A UAT-298 segura, menos a ordem do link no passo «Álbuns» (UAT-357); o tom do laranja no aparelho não dá para julgar aqui. Essas linhas são do MJRP: não fechei nenhuma.

## As esperas de 90 e 100 ms leem como travada?

Não, pelos quadros, com uma ressalva para o olho dele.

- **Quando uma capa desce** («Álbuns» → «Criar», «Álbuns» → «Blend», «Inventário» → «Playlists»): ela parte na hora (o topo desce 108 px nos primeiros 90 ms, igual à `main`), e só os discos de trás esperam. O que se vê é uma ordem: a capa desce, os de trás tombam atrás dela.
- **Quando uma capa sobe** («Criar» → «Álbuns» e as outras da UAT-353): os vizinhos já andam enquanto ela espera, como na reconferência anterior.
- **Ressalva:** em «Abertura» → «Criar» e em «Fim» → «Inventário» os três discos que se mexem esperam todos (90, 100 e 100 ms). Nos primeiros 90 ms depois da rolagem **nada se mexe na caixa**; antes do conserto da UAT-354 os dois da frente já tombavam nesse tempo. O movimento termina aos 800 ms em vez de 700. A troca é disparada pela rolagem, não por um toque, e 90 ms são cerca de 5 quadros: não espero que se perceba como travada, mas é o único ponto em que a caixa fica parada. `reports/evidence/F80/recheck-uat354/moving-1280-abertura-to-criar-the-wait.jpg`, `held-tops-of-the-moving-records-1280-main.txt`, `held-tops-of-the-moving-records-1280-branch.txt`

**Limite desta resposta:** julguei por quadros parados e pelos tempos, não vendo a animação correr a 60 quadros por segundo. O olho do MJRP decide.

## O que não foi conferido, e por quê

- **WebKit:** o WebKit do Playwright não desenha 3D em CSS (a caixa sai plana), então não serve para a caixa; não rodei, nem no computador nem no celular. **O Safari de verdade (iPhone e Mac), o Firefox e um Chrome com placa de vídeo real** não foram conferidos: a ordem de desenho dos planos pode variar entre eles.
- **O sensor visual do projeto não rodou**, pelo mesmo motivo das duas reconferências anteriores: a caixa em CSS do protótipo aprovado é de antes do giro em diagonal. A comparação medida foi `main` × ramo.
- **A caixa publicada pelo dono:** o pedido da página ao Firestore de produção é barrado, então o que se viu foi o conjunto fixo de 15 álbuns. Um nome com mais de três linhas, numa caixa publicada, ainda termina em «…» (decisão de quem consertou, dita na issue).
- Outras larguras de computador (900 a 1100, 1366, 1920), o celular deitado, e o computador em inglês.
- Nada foi publicado. Os únicos toques foram nas setas da fila, num item da barra de baixo que leva a uma história da própria página e na troca de idioma; nenhum link para fora foi aberto. Apple, Spotify e o Firebase de produção ficam barrados pelos roteiros; o único pedido barrado foi `firestore.googleapis.com`.

## Como rodar de novo

`PW=<pasta com node_modules/playwright> DIST=<site montado> SIDE=<main|branch> OUT=<pasta> MODE=<held|slow|settled|chain|3d> node reports/evidence/F80/recheck-uat354/judge354.mjs`
`GRID=80,82,...` troca os instantes segurados; `PASSES='albums>start,...'` escolhe as passagens; `MID=1` para a página parar em «Vire o lado» de verdade; `RATE=0.01` deixa o relógio 100 vezes mais lento; `TOPS=1` escreve o topo de cada disco em cada instante. `phone354.mjs` (mesmas variáveis, `ONLY=<caso>`) confere o celular; `cap360.mjs` mede a legenda em larguras estreitas; `cmp354.mjs <pasta> <pasta do 3D>` compara a caixa parada dos dois lados; `sheet354.mjs` monta as folhas.
