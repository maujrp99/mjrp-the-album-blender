# Proposta — a página de entrada no celular: a de hoje, a do MJRP e a do especialista (F96, TASK-01)

Rodada 1 de protótipo, 2026-11-23. Ramo `wip/f96-phone-home-prototype`. Nada em `public/` mudou.

- **Comparador (repositório):** `design/proposals/f96-phone-home/comparator.html`
- **Comparador publicado (artefato do Claude, privado):** https://claude.ai/artifact/Qs64Xut1fuKQ6z1Sf8tjTd
- **Crítica do especialista (cópia fiel):** `reports/audits/2026-11-23-mjrpalbumblender-v0-f96-phone-home-swipe-ux-audit.md`
- **Estado:** esperando a escolha do MJRP. Nenhuma versão está aprovada.

## A decisão, em uma frase

Qual versão vai para o celular (ou que partes de cada uma). O especialista recomenda a vertical com um swipe só, o dos álbuns: os cinco passos são a explicação do app e não deveriam depender de um gesto; perder um álbum da caixa não custa nada.

## O pedido, nas palavras dele (MJRP, 2026-11-23)

- A ideia: «Para a versão mobile, to pensando aqui que em vez de a home ser vertical, se nao seria melhor os passos do que ela ensina, ser em formato de swipe para o usuario como num carrossel com os labels Lado A · 1 — Criar...Lado B · 2 — Inventário. Acho que a experiencia e o unclutter da tela ficariam melhor, o que nosso expert de UX e UI diria? Ah e abaixo do carrossel teria a caixa do The Album Blender em Swipe, aí...aí neste caso, no primeiro swipe teríamos somente o os elementos de UI ilustrativos pra como funcionaria a app.»
- A estrutura: «Entao ficaria assim no mobile: 1. Hero/Header com a caixa na diagonal - o botao criar creio que poderia sair, pois já aparece no top nav 2. Swipe 1 - a parte educativa da app 3. Swipe 2 - a parte da caixa do the album blender 4. footer»
- O que pediu do protótipo: «traga o prototipo com a minha versao e com uma versao do especialista, nao precisando necessariamente ter 2 swipes se ele julgar nelhor nao ser assim»
- Sobre a página de hoje: «o que está ruim na atual é que o titulo do mapa educativo nao começa logo depois do velvet, fica abaixo, isso teria que ser invertido se for pra continuar vertical e nao ter swipe»; «e talvez ter um titulo apropriado pra essa seção, O que é a App ou O que a App faz?, algo que faça sentido para o usuario entender»; «na web está correto no mobile que inverteu errado, inclusive se for vertical, poderia ter variacoes de contraste de fundo de cor pra realçar a transição de etapa (à considerar no prototipo tb)».
- Sobre a linha laranja que abre a página: «eu acho que essa parte aqui tb é desnecessária, eu removeria já», «vai ficar mais lean e limpo».

## O que foi lido antes de desenhar

- A página real: `public/splash.html`, `public/splash/copy.js`, `covers.js` (os 15 álbuns), `splash.js`, `menu.js`, `phoneBar.js`, `ambient.js`, `bar-menu.css`, `scripts/entryPage.mjs`.
- A spec, o plano e as tarefas da F96; a crítica do especialista, inteira (incluindo a seção sobre o fundo alternado).
- A proposta da curadoria (F95, ramo `wip/f95-blender-curation-prototype`) e o conserto da legenda (ramo `fix/f80-crate-caption-album-and-year`: álbum e ano, a linha «Capa do Apple Music» fica).
- `docs/specs/design-system.md` (tema único escuro; painel `#101014`, superfície `#1c1c22`; fogo, equalizador, Syne; a vinheta de cada história).
- A habilidade de desenho do harness: a rodada de redesenho, versões e prévias.

## Como o protótipo é feito (fidelidade)

Cada quadro **é a página de entrada real**: `build/build.mjs` monta `public/splash.html` com o código do próprio site (`fillEntryPage`, capas reais), embute o estilo do menu, a marca e o script da página, e só então aplica a camada da versão (`build/variant.css`, `build/variant.js`, `build/strings.json`). Nada foi redesenhado de memória; os painéis ilustrativos sozinhos usam as medidas que a página já dá a eles no computador (420 × 200). As capas vêm do endereço que a página real usa; na cópia publicada vão embutidas, porque o artefato não carrega imagem de fora. Nenhuma capa fica no repositório.

Para refazer: `node design/proposals/f96-phone-home/build/build.mjs`.

**O que o protótipo não é:** na página de verdade o texto viria escrito no HTML (lê-se sem script); aqui um script rearranja a página real. A caixa em diagonal é a caixa parada da própria página, girada 30 graus, não a cena 3D viva.

**Segurança:** nenhum botão aponta para um serviço de música. A montagem troca todo endereço do Apple Music por `#` e falha se sobrar algum; o clique num botão que sairia da página só mostra «No protótipo, este botão não abre nada.»

## As três versões

O comparador mostra as três em quadros de celular (390 × 844, com troca para 375 × 667), em português e inglês, sem conta e com conta; lado a lado numa tela larga, uma por vez numa estreita.

### Hoje (referência)

A página no ar mais os três acertos em construção: sem a linha laranja do topo, legenda da caixa com álbum e ano, e rótulo, título e texto antes das ilustrações.

### A sua (como ele descreveu, sem melhorar)

Topo com a caixa na diagonal e sem botão; swipe 1 com os cinco passos em carrossel, cada um com o rótulo («Lado A · 1 — Criar» a «Lado B · 2 — Inventário»), o título, o texto e só o elemento ilustrativo; swipe 2 «Na caixa do The Album Blender»; rodapé.

**Onde as palavras dele deixaram um detalhe em aberto, a leitura mais literal escolhida:**

1. A legenda do Velvet e o botão do Apple Music continuam sob a caixa do topo (ele não disse para tirar).
2. O carrossel dos passos não tem título acima (a lista dele não tem; o título foi dito para a versão vertical).
3. Cada passo ocupa a largura inteira, sem a ponta do próximo à vista.
4. No passo «Álbuns», o elemento ilustrativo é o cartão do ranking, como no computador (lá a vinheta não aparece). Ele é mais alto que os outros painéis, e o carrossel fica com a altura dele.
5. A caixa em swipe é a fileira de capas da rodada da curadoria (F95): capa, nome do álbum e botão «Ouça no Apple Music», os 15 álbuns.
6. A faixa «Vire o lado» e o convite do fim da página saíram (não estão na lista dele).
7. Com conta, o link de cada passo («Começar uma série» etc.) continua.
8. Setas e o contador «1 de 5» nos dois swipes: ele não pediu, mas sem eles não há caminho por toque simples nem por teclado (a garantia da página).
9. A barra de baixo continua; tocar num item leva ao passo dele no carrossel, e a barra marca o passo à vista.
10. O giro da caixa: 30 graus, o mesmo ângulo da câmera da cena do computador.

### A do especialista (a recomendada na crítica)

O que muda em relação à de hoje, e por quê, uma linha cada:

- **Título da parte que ensina** («Como funciona o The Album Blender», com troca para as outras duas redações): diz onde a caixa acaba e a explicação começa.
- **Cada passo abre com rótulo, título e texto, depois o painel**: a ilustração vem depois da frase que lhe dá sentido.
- **Os álbuns saem dos passos**: some a capa com o segundo botão do Apple Music colado no primeiro; cada passo fica com um painel só.
- **Um swipe só, a caixa «Na caixa do The Album Blender»**, com a ponta da próxima capa à vista, setas tocáveis e nenhum avanço automático: só fica atrás de um gesto o que se pode perder sem prejuízo.
- **O botão do topo fica para quem não tem conta e sai para quem tem**: sem conta a barra do alto só tem «Entrar».
- **A troca de passo**, num eixo com três prévias («quanto a troca de passo se marca»):
  - A · Rótulo e linha (recomendada, a que abre): o número cresce no rótulo, linha fina de borda a borda, mais respiro; fundo igual. Risco: pode parecer pouco para quem esperava cor.
  - B · Faixas alternadas (a ideia do MJRP): passos pares sobre `#101014`, contorno dos painéis reforçado. Risco: quase não se vê em alguns aparelhos; o tom dos cartões com dois papéis.
  - C · Dois lados: o lado B sobre `#1c1c22`, a troca na faixa «Vire o lado». Risco: o mesmo de B em menor grau; pede um papel novo para o tom no design system.
- Os títulos dos passos descem um nível e ficam menores (24 px) sob o título da parte (28 px): decisão do agente, reversível.

Se B ou C ficar, o tom ganha uma linha no `design-system.md` com o papel «fundo de passo», pendente da aprovação dele. A prateleira de capas e o carrossel também são padrões novos, a registrar lá na versão que ele escolher.

## Alturas medidas (neste protótipo, Chromium, tela inteira)

| Versão | 390 × 844 sem conta | 390 × 844 com conta | 375 × 667 sem conta | 375 × 667 com conta |
|---|---|---|---|---|
| Hoje | 4.702 px · 5,6 telas | 4.866 px · 5,8 telas | 4.742 px · 7,1 telas | 4.929 px · 7,4 telas |
| A sua | 2.175 px · 2,6 telas | 2.262 px · 2,7 telas | 2.190 px · 3,3 telas | 2.326 px · 3,5 telas |
| A do especialista | 4.807 px · 5,7 telas | 4.923 px · 5,8 telas | 4.903 px · 7,4 telas | 5.043 px · 7,6 telas |

**Uma diferença para a crítica:** ela estimou a vertical em 4 a 4,5 telas. Medida, ela fica do tamanho da de hoje (5,7 telas): cada passo perde a capa mas ganha o painel maior, e a prateleira de capas entra no fim. O ganho dela é ordem e clareza, não altura. A do MJRP é a única que encurta, para menos da metade.

## O que cada uma dá, custa e arrisca

| Versão | O visitante ganha | Custa | Risco |
|---|---|---|---|
| Hoje | nada novo | 5,6 telas (5,8 com conta) | longa; cada passo mistura álbum e ilustração |
| A sua | a página mais curta e uma tela limpa | 2,6 telas (2,7 com conta) | quatro dos cinco passos atrás de um gesto; sem conta, nenhum botão abre o app (no alto só há «Entrar») |
| A do especialista | ordem clara, os cinco passos só rolando, os álbuns num lugar só | 5,7 telas (5,8 com conta) | não encurta; os dois últimos passos continuam fundo na página |

## Conferido num navegador de verdade

Chromium (Playwright), a 1280 e a 390, com os endereços de música bloqueados: sem erro no console; a página do comparador não rola de lado; as três versões alcançáveis; cada swipe (os passos e a caixa na versão dele, a caixa na do especialista) andou por arrasto de toque, por toque nas setas e por teclado; nenhum swipe andou sozinho; as trocas de conta, tamanho, idioma, título e marca de passo funcionam; nenhum link aponta para um serviço de música.

**Não conferido:** um iPhone de verdade, o Safari (o gesto de borda, as barras dele), o leitor de tela, «reduzir movimento», a cópia publicada depois de publicada, o computador (a proposta é só do celular).

**Visto de passagem na página de hoje (possível issue):** a 375 px, com conta, o botão «Criar» do alto encosta na borda direita e é cortado.

## O que só o iPhone dele responde

1. O dedo perto da borda esquerda move o carrossel ou volta a página do Safari?
2. Dá para descer a página passando o polegar por cima de um swipe sem trocar de cartão?
3. Com as barras do Safari à vista, o que cabe na primeira tela de cada versão?
4. Os painéis sozinhos, sem a capa ao lado, dizem o passo?
5. Na versão dele, os dois swipes parecem coisas diferentes, ou ele hesita em qual deslizar?
6. A caixa na diagonal: as capas se leem? Quanto giro agrada?
7. Faixas alternadas e dois lados: a diferença de fundo aparece com o brilho baixo e na rua?

## O nome do produto

O MJRP, 2026-11-23: «primeira coisa imporntate pra vc e seus agentes. a app nao chama blender e sim The Album Blender». No protótipo o nome aparece sempre inteiro: as três redações do título foram reescritas («Como funciona o The Album Blender», «O que o app faz», «O que você faz no The Album Blender»), e as frases da página que diziam «O Blender monta a série» e «O Blender pega faixas…» passaram a «The Album Blender monta a série» e «The Album Blender pega faixas…» (a página no ar está sendo corrigida do mesmo jeito). «Blend», o nome da tela, fica. A crítica do especialista foi copiada sem mudança e ainda traz as redações antigas.

## Textos — o que é de quem

Dele ou já na página: os rótulos dos passos, os títulos e textos dos passos, «Ouça no Apple Music», «Na caixa do The Album Blender» (escolha dele na F95), «O que o app faz» (a frase dele, na grafia da página).

**Propostos, nenhum final (a ideia das três redações é do especialista; a escrita com o nome inteiro é do agente desta rodada):** «Como funciona o The Album Blender» / «How The Album Blender works»; «O que você faz no The Album Blender» / «What you do in The Album Blender»; «What the app does».

**Propostos pelo agente desta rodada, nenhum final:**

- «In The Album Blender's crate» (o nome da caixa em inglês)
- «Anterior», «Próximo» / «Previous», «Next» (o nome das setas para o leitor de tela)
- «1 de 5» / «1 of 5» (o contador do carrossel)
- «Os cinco passos do app, um por vez» / «The app's five steps, one at a time» (o nome do carrossel para o leitor de tela)
- «Álbuns da caixa do The Album Blender» / «Albums in The Album Blender's crate» (o nome da prateleira para o leitor de tela)
- «No protótipo, este botão não abre nada.» (só do protótipo)
- Os textos do próprio comparador (título, as três linhas sob cada versão, os riscos das prévias).
