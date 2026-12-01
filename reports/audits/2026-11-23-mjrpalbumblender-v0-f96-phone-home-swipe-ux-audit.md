---
type: ux-audit
subject: "Proposta do MJRP: a página de entrada no celular em swipe (carrossel dos cinco passos + a caixa do The Album Blender), a ordem invertida na versão vertical e o título da parte educativa, antes de qualquer protótipo"
project: MJRP_AlbumsBalancedPlaylists_v0
feature: F96
moment: discovery
judged: "2026-11-23 16:25"
who_judged: separate-agent
verdict: blocked
p0: 1
p1: 10
p2: 4
human_decisions: 6
status: open
---

## Resumo para o MJRP

- **Veredito:** o swipe pode melhorar a página de hoje, mas recomendo outra versão: **vertical, com a ordem invertida como você pediu, um título para a parte educativa e um swipe só, o da caixa**. Os cinco passos são a explicação do app e não devem ficar atrás de um gesto; os álbuns podem.
- **Você tem razão sobre a ordem:** hoje, logo depois da caixa do Velvet, vem outra capa com outro botão da Apple, e só 269 px abaixo o rótulo «Lado A · 1 — Criar». Parece continuação da caixa, não o começo da explicação.
- **Forte 1 da sua proposta:** tirar os álbuns de dentro dos passos e levá-los para a caixa. Vale nas duas versões.
- **Forte 2:** os rótulos «Lado A · 1 — Criar … Lado B · 2 — Inventário» como espinha da parte educativa.
- **Forte 3:** o swipe encurta de verdade: de 5,5 telas para perto de 2,5. A vertical invertida encurta pouco (perto de 4 a 4,5); o ganho dela é ordem e clareza, não altura (estimativas minhas).
- **Risco 1:** sem conta, o topo do celular não tem «Criar», só «Entrar», e o «Criar» da barra de baixo leva à história. Conserto: o botão do herói sai só para quem tem conta.
- **Risco 2 (do swipe):** quatro dos cinco passos ficam fora da tela. Conserto, se for swipe: rótulos tocáveis, a ponta do próximo cartão à vista, nunca avançar sozinho.
- **Risco 3 (do swipe):** dois swipes iguais empilhados confundem, e o passo «Álbuns» é uns 300 px mais alto que os outros. Conserto: um swipe só, o das capas.
- **Título da parte educativa:** precisa, sim. Proponho «Como o Blender funciona» (ou «O que o app faz», ou «O que você faz no Blender»); a escolha é sua.
- **Fundo alternado entre os passos:** com as cores do site a diferença quase não se vê (1,04 para 1) e apaga o painel ilustrativo. Marca melhor o rótulo reforçado com espaço e linha; vale testar as duas formas no protótipo.
- **Próximo passo:** um protótipo com as duas versões lado a lado (vertical invertida e swipe), contra a página de hoje, para você decidir no iPhone.

# UX audit — a página de entrada no celular em swipe (proposta) · 2026-11-23 15:40

> Momento: Discovery (uma proposta em palavras, antes do protótipo) · Gênero: documento (página narrativa) com um trecho de fluxo (a chamada para abrir o app)
> Objeto: a proposta do MJRP de 2026-11-23, julgada contra a página de hoje (`public/splash.html`, `public/splash/*`, montada com o próprio código do site, conjunto de capas reais) · Viewports: 390×844 e 375×667, motor WebKit (o do Safari), sem conta e com conta · Cânone: `docs/wiki/harness/design-canon.md`
> Quem julgou: agente separado (recebeu só a skill, o cânone e os artefatos)

**O que este relatório é e não é.** Não existe tela nova para julgar: julguei a ideia contra a página real e contra o cânone. Os achados dizem o que a proposta, como escrita, não garante; cada um tem uma pergunta de sim ou não para o protótipo responder. Nada foi mudado, desenhado ou commitado; por isso também não há a entrada no log do projeto nem o commit «julgamento em curso» que a skill pede (a ordem aqui foi não tocar no repositório). O computador não entra: a proposta é só do celular.

**Um aviso sobre as medidas.** 844 e 667 px são a altura da tela inteira. No Safari do iPhone, com as barras dele à vista, sobra menos (perto de 660 e de 550 px; valores que conheço de fora, a confirmar no aparelho). Onde isso muda a conclusão, está dito.

## Veredito

A estrutura em swipe pode ir para protótipo e tem ganho real sobre a página de hoje; **um item dela não passa como está escrito** (um achado estrutural: tirar o botão do herói também de quem não tem conta). Com o botão mantido para quem não tem conta, não sobra bloqueio: sobram condições de construção e acertos de acabamento.

**O que recomendo, entre as duas que você abriu:** a versão vertical com a ordem invertida, o título da parte educativa e um swipe só (a caixa). Motivo, numa frase: só deve ficar atrás de um gesto o que o visitante pode perder sem prejuízo. Perder o álbum número nove da caixa não custa nada; perder o passo «Blend» é perder a explicação do produto. A vertical invertida conserta o que você apontou (ordem, mistura de álbum e ilustração, falta de título), embora encurte pouco a página (perto de 4 a 4,5 telas, contra 2,5 do swipe), sem criar os riscos do carrossel (descoberta, gesto de borda do Safari, alturas, dois swipes), e mantém o que a página já tem de bom: lê-se sem script e a barra de baixo já acompanha a rolagem. O swipe dos passos continua um candidato legítimo, e ganha em altura; como não há medição de uso, a comparação honesta é no seu iPhone. A aprovação é sua, em cima do protótipo.

## 1. O que a página de hoje mede (celular, sem conta)

| Medida | 390×844 | 375×667 |
|---|---|---|
| Altura da página | 4.635 px = 5,5 telas | 4.674 px = 7,0 telas |
| Herói (sobretítulo, título em 4 linhas, linha laranja, botão) | termina em 396 px | igual |
| Botão principal «Abrir o app» | de 340 a 388 px, na primeira tela, largura inteira | igual |
| A caixa (cena de 330 px) e a legenda com «Ouça no Apple Music» (151 px) | de 396 a 877 px; a barra de baixo começa em 768 | a barra de baixo começa em 591 e corta a capa da frente |
| Passos: Criar · Álbuns · Blend · Playlists · Inventário | 505 · 822 · 529 · 529 · 560 px | 505 · 837 · 529 · 529 · 560 px |
| Onde começa cada passo, em telas | 1,0 · 1,6 · 2,6 · 3,3 · 3,9 | 1,3 · 2,1 · 3,3 · 4,2 · 5,0 |
| Fecho («Coloque sua primeira série para tocar», segundo «Abrir o app») | 436 px, na 5ª tela | 460 px, na 6ª tela |
| Barra do topo · barra de baixo | 56 px · 76 px | igual |
| Espaço entre as duas barras | 712 px (perto de 530 no Safari) | 535 px (perto de 420 no Safari) |

Três fatos que mudam a leitura da proposta:

1. **Sem conta, o topo do celular não tem «Criar».** Tem o logotipo, PT/EN e «Entrar». O botão principal do topo é escondido no celular, por escolha sua registrada (a opção «A» da rodada do menu do topo: sem conta, o botão principal fica no meio da página). O «Criar» que você vê no topo é a página **com conta**. Capturas: `evidence/f96-home-first-390x844-2026-11-23.png` (sem conta) e `evidence/f96-home-first-in-390x844-2026-11-23.png` (com conta).
2. **Sem conta, a barra de baixo já é um índice das histórias.** «Criar», «Álbuns», «Blend», «Playlists» e «Inventário» levam cada um à sua história nesta página (não ao app), e a fila de barras enche conforme a leitura. Com conta, os mesmos cinco levam às telas do app.
3. **O passo «Álbuns» é o fora da curva:** 822 px contra 505 a 560 dos outros, por causa do cartão do ranking (281 px).

Não encontrei medição de uso na página de entrada (olhei só os arquivos dela): não sei quantos visitantes rolam até o Inventário hoje, então não dá para afirmar que o swipe faria mais gente ver os cinco passos.

## 1b. A sua queixa sobre a página vertical: o título vem depois das ilustrações

Conferi no código e na tela, e procede. Em cada passo, o bloco das ilustrações (`.v4-lead`: a capa do álbum, o painel ilustrativo, o nome do álbum e o botão «Ouça no Apple Music») vem **antes** do rótulo, do título e do parágrafo, no HTML e na tela do celular.

O que as duas primeiras telas mostram a 390×844, de cima para baixo: herói e botão (até 396 px); a caixa com a banana (até 726); a legenda do Velvet com o botão da Apple (até 877); uma linha fina; a capa do The Dark Side of the Moon e o painel (de 914 a 1.086); o nome do álbum e um segundo botão da Apple (até 1.138); **só então** «Lado A · 1 — Criar» (1.146), o título e o parágrafo. O rótulo fica 269 px abaixo do começo do próprio passo.

O efeito: dois blocos de álbum seguidos, cada um com o seu botão da Apple, sem nada entre eles dizendo que a explicação começou. A capa do passo «Criar» lê-se como continuação da caixa. E a ilustração aparece antes da frase que lhe dá sentido (achado 13). Falta também um título para a parte inteira: os rótulos «Lado A · 1» supõem que o visitante já sabe que são passos (achado 14).

Invertida, a ordem de cada passo fica: rótulo, título, parágrafo, ilustração. Se os álbuns saírem dos passos para a caixa (a parte boa da sua proposta de swipe), cada passo fica só com o painel, e some o segundo botão da Apple colado no primeiro.

**Atualização (o MJRP, 2026-11-23):** ele confirmou que a ordem do computador é a certa (texto antes da ilustração) e que o celular inverteu errado; o conserto já está em construção. O achado 13 fica como registro e como pergunta de conferência para quando o conserto chegar.

Captura: `evidence/f96-home-second-screen-390x844-2026-11-23.png` (vale pela ordem dos blocos; a página inteira capturada de uma vez deixa as vinhetas apagadas e a capa fora do lugar, o que não acontece na tela real: ver `evidence/f96-home-albums-390x844-2026-11-23.png`).

## 2. A proposta, parte por parte

**Ganho de altura (estimativa, não medida).** Herói sem botão (cerca de 285 px), caixa, um carrossel de um cartão (400 a 480 px), a prateleira da caixa (300 a 350 px) e o rodapé (234 px): de 1.800 a 2.000 px, isto é, 2 a 3 telas no lugar de 5,5 a 7. A fonte que o cânone usa para densidade diz que a atenção cai depois da terceira tela (NN/g, «Scrolling and Attention», 2018, citada na regra DE-01); hoje Playlists e Inventário começam depois dela. Esse é o argumento mais forte a favor da sua ideia. O que ele não prova: trocar profundidade de rolagem por profundidade de gesto só ajuda se o gesto for descoberto.

**O que sei de fora sobre carrosséis no celular, e de onde.** Nada abaixo foi reaberto nesta rodada, salvo o que a pesquisa da própria página já registrou; não dou números porque não os conferi.

- A pesquisa da página (rodada 1, 2026-11-20, `design/proposals/f80-splash/proposal.md`) já registrou: herói fixo costuma vencer carrossel, e nada deve avançar sozinho no celular (NN/g, «Designing Effective Carousels»); tirar da pessoa o controle da rolagem custa caro (NN/g, «Scrolljacking 101»).
- De memória, sem reabrir: os estudos de carrossel de página inicial (Erik Runyon, 2013, em sites de universidade; NN/g) mostram que pouca gente interage e que quase toda a interação fica na primeira posição. São estudos antigos, de computador e de carrossel que roda sozinho; valem como alerta, não como medida do seu caso.
- De memória: a Baymard e a NN/g descrevem a «ilusão de completude»: se a tela parece inteira, a pessoa não procura o que está fora dela. O remédio documentado é deixar à vista um pedaço do item seguinte; as bolinhas sozinhas passam despercebidas.
- Fato da plataforma: no Safari do iPhone, o gesto que começa na borda esquerda da tela volta a página, e o da borda direita avança. Um carrossel colado na borda disputa esse gesto.
- Acessibilidade (WCAG 2.2, fichada no cânone; e o padrão de carrossel do W3C, de memória): todo gesto de deslizar precisa de um caminho por toque simples (critério 2.5.1); nada que se mexe sozinho sem um jeito de parar (2.2.2); a ordem do foco segue a ordem visual (2.4.3).
- Desempenho (web.dev, de memória): carrossel é fonte conhecida de salto de layout quando os cartões têm alturas diferentes ou as imagens chegam sem tamanho reservado.

**Parte por parte:**

| Parte da proposta | Julgamento |
|---|---|
| Herói com a caixa em diagonal, sem botão | O herói sem botão só vale para quem tem conta (achado 1). A caixa em diagonal: seção 4. |
| Swipe 1, os cinco passos, só com o painel ilustrativo | A melhor parte da ideia. Hoje cada passo abre com duas imagens de 172 px lado a lado que respondem a perguntas diferentes («que álbum é este?» e «o que este passo faz?»); a proposta dá um lugar a cada uma (CP-02). Cinco itens com nome não pedem agrupamento (DE-04). Condições: achados 2, 3, 5, 7 e 8. |
| Swipe 2, a caixa do The Album Blender | Bom destino para os álbuns e para a curadoria (F95), que ganha título e lugar próprios. Risco: se tiver a mesma forma do swipe 1, viram dois carrosséis iguais empilhados (achado 4). São 15 álbuns: um por tela seria gesto demais. |
| Rodapé logo depois | Some o fecho da página, com o convite e o segundo «Abrir o app», e some a faixa «Vire o lado» (achados 1 e 12). |
| A barra de baixo | Continua ali, na zona do polegar, com os mesmos cinco nomes do carrossel. É uma vantagem (o índice tocável já existe) e um risco (dois índices para a mesma coisa; achado 9). |

**Um swipe dentro de uma página que rola.** O dedo raramente se move numa reta. Um carrossel nativo do navegador trava o eixo no começo do gesto e isso costuma funcionar; o que não funciona é rolagem vertical **dentro** do cartão: a página, o carrossel e o cartão passam a disputar o mesmo dedo. Por isso a altura do passo «Álbuns» é o ponto técnico-visual mais sério do desenho (achado 5).

**Um polegar.** O gesto horizontal no meio da tela é confortável com uma mão. O topo da tela é a zona mais difícil; mandar a única entrada do app para o topo piora o alcance. A barra de baixo é a melhor zona, e com conta ela já leva ao app.

**Sem scripts, buscador, leitor de tela.** Hoje a página se lê inteira sem JavaScript (o texto vem escrito no HTML). O carrossel mantém isso se for uma fila que rola na horizontal feita pelo próprio navegador: os cinco textos continuam no HTML, na ordem, e o leitor de tela os lê em sequência. Perde isso se for um «slider» que só mostra um cartão por script (achado 7).

**O painel ilustrativo sozinho.** Um ponto de atenção para o desenho: os cinco painéis de hoje são decorativos, sem texto, escondidos do leitor de tela, e foram feitos para ficar ao lado de uma capa, com 172 px. Promovidos a única imagem do cartão, precisam dizer o passo por si. Só a tela mostra se dizem (seção 6).

## 3. Tirar o botão «Criar» do herói

**Com conta:** pode sair, e a tela ganha. Hoje a primeira tela de quem tem conta mostra três «Criar» (topo, herói e barra de baixo; os três levam ao mesmo lugar). Sem o do herói, a caixa sobe 56 px e sobra um só botão com o fogo (achado 10).

**Sem conta (o visitante de primeira viagem):** não deve sair. A premissa «já aparece no topo» não vale para ele: o topo dele tem só «Entrar»; o «Criar» da barra de baixo leva à história; e a sua lista (herói, swipe 1, swipe 2, rodapé) também tira o fecho, onde mora o outro «Abrir o app». Sobraria um link de texto no rodapé. A página de entrada existe para levar essa pessoa ao app.

**Recomendação:** tirar para quem tem conta; manter um botão com o fogo na primeira tela para quem não tem. Se o que incomoda é o espaço, o protótipo pode testar o botão mais baixo ou ao lado da linha laranja, mas ele fica. Colocar «Abrir o app» no topo ao lado de «Entrar» não cabe em 390 px (logotipo, PT/EN e «Entrar» já ocupam a largura) e desfaria a sua escolha «A».

## 4. A caixa em diagonal no herói do celular (o lado do desenho)

- **O que a diagonal dá:** de frente, no celular, a caixa mostra uma capa inteira (a banana) e duas tiras das de trás; lê-se «uma capa», não «uma caixa de álbuns». Girada, aparecem as bordas da fila e a ideia de caixa.
- **O que ela cobra:** a capa da frente tem 220 px de lado. Com o giro que a caixa em CSS usa no computador (15 graus), a capa perde pouco de largura e continua legível; com o giro cheio (30 graus) estreita e deforma mais, e o próprio código avisa que os álbuns inclinados passam da frente da caixa. A fila em profundidade se desloca para o lado: em 390 px, as capas de trás podem ser cortadas pela borda da cena.
- **O que ela empurra para baixo:** hoje herói (340) mais cena (330) mais legenda (151) dão 821 px, e o Safari mostra perto de 530 entre as barras. Mesmo sem o botão, a caixa inteira e o começo do carrossel não cabem juntos na primeira tela. Se a caixa ocupar a primeira tela toda, o visitante vê uma tela que parece completa e não descobre o carrossel (achado 6). A caixa do herói precisa ser mais baixa que os 330 px de hoje, ou aceitar ficar cortada pela barra, para que o rótulo do carrossel apareça.
- **Uma decisão sua escondida aqui:** se os álbuns para ouvir vão para o swipe 2, a caixa do herói é um emblema (sem legenda nem botão da Apple, 151 px a menos) ou continua sendo um álbum creditado? A regra da página é que todo álbum mostrado inteiro tem o botão «Ouça no Apple Music»; uma capa inteira na frente da caixa do herói cai nessa regra (achado 11).
- **Registro:** na rodada 1 a caixa era um carrossel que girava e se arrastava; na rodada 2 passou a palco. O swipe 2 retoma a primeira ideia de outra forma. Não é achado, é histórico.

## Achados

O que a proposta, como escrita, não garante. Severidade: P0 é estrutural e segura a aprovação; P1 é de alto impacto e entra no protótipo; P2 é acabamento.

| # | ID | Sev | Âncora | Evidência | Check de aceite (S/N) | Esforço/Impacto | Antes → Depois | Skill dona |
|---|---|---|---|---|---|---|---|---|
| 1 | CW-09, IN-10, IN-08 | P0 | `#hero-ctas` e `section#end` em `public/splash.html`; a regra `.top .acct .btn-primary.only-out{display:none}` | Sem conta, o topo do celular tem só «Entrar»; «Criar» na barra de baixo aponta para `#start`; a lista da proposta tira o botão do herói e o fecho. Sobra um link de texto no rodapé. | Sem conta, a primeira tela do celular tem um botão que abre o app, sem rolar nem deslizar? | baixo / alto | «o botão sai, já está no topo» → «sai para quem tem conta; fica para quem não tem» | `mjrp-designing-ui`; a decisão é do MJRP |
| 2 | candidato (ver «Fora do cânone»), com IN-07 e CP-06 | P1 | o carrossel dos cinco passos (hoje as cinco `section` de `main.story`) | Quatro dos cinco passos passam a ficar fora da tela, atrás de um gesto sem sinal; hoje todos estão na rolagem natural. | Na primeira posição do carrossel aparecem uma fatia do cartão seguinte e os cinco rótulos? | médio / alto | «cartão de largura inteira» → «cartão que deixa ver a ponta do próximo, com o índice dos cinco rótulos» | `mjrp-designing-ui` |
| 3 | AH-04, IN-03, IN-16 | P1 | o carrossel e o seu índice | Deslizar é o único caminho descrito. O desenho de celular vale até 899 px de largura: pega tablet em pé e janela estreita no computador, onde não há dedo. | Dá para chegar a cada um dos cinco cartões só com toque simples ou teclado, em alvos de 44 px, sem deslizar? | médio / alto | «só swipe» → «swipe mais rótulos tocáveis» | `mjrp-designing-ui` |
| 4 | candidato, com CP-06 | P1 | o swipe 2, «a caixa do The Album Blender» | Dois trechos horizontais empilhados; nada na proposta diz que têm formas diferentes. A caixa tem 15 álbuns (`public/splash/covers.js`). | Os dois trechos horizontais se distinguem à primeira vista (em cima um cartão por vez com rótulos; embaixo várias capas à vista)? | médio / alto | «dois carrosséis» → «um carrossel de passos e uma prateleira de capas, com título próprio» | `mjrp-designing-ui` |
| 5 | IN-14 (por analogia), CP-01 | P1 | `section#albums` e o cartão `.ranked.rank-real` | Altura dos passos a 390 px: 505 · 822 · 529 · 529 · 560. Num carrossel, ou todos ganham a altura do maior (uns 300 px vazios em quatro cartões), ou a altura muda a cada gesto e o que está embaixo salta, ou o cartão rola por dentro. Entre as barras sobram perto de 530 px no Safari (420 no iPhone pequeno). | Os cinco cartões têm a mesma altura e cabem inteiros entre a barra do topo e a de baixo num iPhone de 667 px, sem rolagem dentro do cartão? | médio / alto | «Álbuns com vinheta, texto e cartão do ranking: 822 px» → «o cartão do ranking passa a ser a ilustração do passo Álbuns, no lugar da vinheta, e o passo fica do tamanho dos outros» | `mjrp-designing-ui` |
| 6 | HI-02 | P1 | `section.hero` e `.stage-col .scene` (330 px) | Herói, cena e legenda somam 821 px; a primeira tela do Safari mostra perto de 530 entre as barras. Com a caixa em destaque, o carrossel começa abaixo da dobra. | Na primeira tela do iPhone, com as barras do Safari à vista, aparece o rótulo do carrossel ou a ponta do primeiro cartão? | médio / alto | «caixa de 330 px mais legenda» → «caixa mais baixa, ou cortada pela barra, com o começo do carrossel à vista» | `mjrp-designing-ui` |
| 7 | IN-07 | P1 | `main.story` (hoje todo o texto vem no HTML; `scripts/entryPage.mjs`) | A proposta não diz como o carrossel é feito. Um que monte os cartões por script tira quatro passos de quem não roda script. | Com o JavaScript desligado, os cinco passos aparecem com o texto e dá para passar de um a outro? | baixo / alto | «a definir» → «fila horizontal do próprio navegador, com os cinco textos no HTML, na ordem» | `mjrp-designing-ui` |
| 8 | RC-06, IN-07 | P1 | o movimento: `public/splash/splash.js` (a janela de 10 s acorda com a rolagem da página) e `public/splash/ambient.js` | Carrossel convida a avançar sozinho, o que a pesquisa da página já recusou. As vinhetas hoje acordam com a rolagem vertical; um gesto horizontal não a dispara. | O carrossel nunca avança sozinho e, com «Reduzir movimento» ligado, o toque num rótulo troca de cartão sem animação? | baixo / médio | «a definir» → «só a pessoa move; o cartão que chega mostra a vinheta viva, ou parada com menos movimento» | `mjrp-designing-ui` |
| 9 | IA-02, IA-03 | P2 | a barra de baixo (`public/splash/menu.js`, `MENU` e `menuHref`) | Sem conta a barra já é o índice das histórias e enche com a rolagem vertical; o carrossel traria um segundo índice com os mesmos nomes. E «Criar» na barra significa a história sem conta e o app com conta. | Há um só índice dos cinco passos na tela, ou os dois marcam sempre o mesmo passo? | médio / médio | «barra mais rótulos do carrossel, soltos» → «um índice, ou dois em sincronia» | `mjrp-designing-ui`; a escolha é do MJRP |
| 10 | HI-06 | P2 | com conta: `.top .btn-start`, o botão do herói `.only-in` e a barra de baixo | Na primeira tela com conta há três «Criar» para o mesmo lugar, dois com o fogo (`evidence/f96-home-first-in-390x844-2026-11-23.png`). A favor da proposta. | Com conta, a primeira tela tem um só botão com o fogo? | baixo / médio | «três Criar» → «topo e barra» | `mjrp-designing-ui` |
| 11 | CP-02 | P1 | `figure#stage` (a caixa e a legenda `#caption`) e o swipe 2 | A caixa passaria a existir duas vezes (herói e swipe 2) sem dizer qual é para olhar e qual é para ouvir; a legenda com o botão da Apple ocupa 151 px da primeira tela. | Os álbuns para ouvir aparecem num lugar só da página, e a caixa do herói diz o que é (emblema ou álbum creditado)? | baixo / médio | «caixa no herói e caixa no swipe» → «um papel para cada uma» | `mjrp-designing-ui`; a decisão é do MJRP |
| 12 | IA-02 | P2 | `section#flip` («Vire o lado») | A faixa que separa o lado A do lado B some da lista; os rótulos continuam dizendo «Lado A» e «Lado B». | O índice mostra onde o lado A acaba e o lado B começa? | baixo / baixo | «faixa Vire o lado» → «a virada marcada no índice» | `mjrp-designing-ui` |
| 13 | CO-03, CP-03 | P1 | `.v4-lead` antes de `.kicker`, `h2.t` e `p` em cada `section` de `public/splash.html`; no celular `.v4-lead{order:0}` | A 390 px o rótulo «Lado A · 1 — Criar» está em 1.146 px, 269 px abaixo do começo do passo (877), depois de uma capa, do painel e de um segundo botão da Apple, logo após a legenda da caixa. | No celular, o rótulo e o título de cada passo vêm antes da ilustração dele? | baixo / alto | «capa, painel, crédito, botão, rótulo, título, texto» → «rótulo, título, texto, ilustração» | `mjrp-designing-ui` |
| 14 | CW-04, CP-04 | P1 | `main.story`, entre `.stage-col` (a caixa) e `section#start` | A parte educativa não tem título próprio: entre a legenda da caixa e o primeiro passo há só uma linha fina. | A parte dos cinco passos tem um título visível antes do primeiro passo, e ele diz o que a parte é? | baixo / alto | «sem título» → «um título de seção antes do passo 1; os títulos dos passos descem um nível» | `mjrp-copywriting` (o texto) e `mjrp-designing-ui` (o lugar); a escolha do texto é do MJRP |
| 15 | HI-07, AH-09, CP-07 | P2 | o fundo de cada `section` de `main.story` (hoje todas sobre `--bg` `#0a0a0c`, com uma linha `--line` no topo) | A ideia de alternar o fundo por passo: os tons escuros declarados diferem do fundo da página em 1,04 a 1,14 para 1, e o painel ilustrativo (`#0f0f13`) sobre o tom «painel» (`#101014`) dá 1,01 para 1. | A troca de passo se percebe por pelo menos dois sinais que não o tom do fundo (rótulo, espaço, linha), e o painel ilustrativo continua destacado do fundo em todos os passos? | baixo / médio | «faixas de fundo alternadas» → «rótulo reforçado, espaço e linha; o tom, se entrar, só como reforço» | `mjrp-designing-ui`; se um tom novo entrar, `mjrp-defining-design-systems` |

## 4c. Alternar o fundo para marcar a troca de passo (ideia do MJRP para a versão vertical)

**O que o design system dá para isso.** Um tema só, escuro, sem troca de paleta (decisão sua de 2026-11-23). As superfícies declaradas: o fundo da página de entrada `#0a0a0c`, o «painel» `#101014` (na página de entrada, `#121216`), o fundo das vinhetas `#0f0f13`, a «superfície» `#1c1c22` (botão neutro) e a linha, branco a 12 %.

**O texto não corre risco.** Medi: sobre qualquer desses tons o branco fica acima de 17 para 1, o cinza do parágrafo acima de 8,9 e o laranja dos rótulos acima de 7,7 (o mínimo é 4,5; AH-01).

**O problema é o contrário: a alternância quase não aparece.** O «painel» contra o fundo da página dá 1,04 para 1; o tom mais claro que ainda parece fundo (`#1a1a20`, que nem é declarado) dá 1,14. Num celular ao sol, ou com o brilho baixo, faixas assim somem. E cobram um preço: o painel ilustrativo, que é `#0f0f13` com um contorno de branco a 8 %, some dentro de uma faixa `#101014` (1,01 para 1), e o cartão do ranking (`#121216`) também.

**O tom já tem dono.** No site, o tom «painel» quer dizer «isto é um cartão ou uma folha». Usado como fundo de passo, a mesma cor faria dois papéis (AH-09), e pelo cânone o tom só conta como sinal de nível quando o design system não lhe dá outro sentido (HI-07). Um fundo tingido de laranja ou vermelho esbarra em duas decisões suas: o laranja é a ação principal e o item atual (AH-08), e o fogo é forte só na abertura e no convite, brando no meio («fogo brando»). Fundo claro está fora (tema único).

**O que marca melhor a troca.** Na ordem do que rende mais:

1. **O próprio rótulo.** Com a ordem consertada, «Lado A · 1 — Criar» passa a abrir o passo. Hoje ele tem 13 px; o número do passo pode ganhar corpo (um «1» grande em Syne, na cor do rótulo). É o sinal mais forte e não custa cor nova.
2. **Espaço e linha.** A linha fina que já existe, de borda a borda, com mais respiro acima do rótulo que abaixo do painel do passo anterior, para o painel grudar no seu texto e não no passo seguinte (CP-04).
3. **Um tom com sentido, uma vez só.** Se você quer ver fundo mudando, a troca que tem significado é a virada do lado A para o lado B, não o zebrado de cinco. Uma mudança só, na faixa «Vire o lado».

**Para o protótipo (versão vertical): três prévias num eixo, «quanto a troca de passo se marca»** (dúvida visual dentro da versão; MP-01):

| Prévia | O que mostra | Arrisca |
|---|---|---|
| A · Rótulo e linha (recomendo) | número grande no rótulo, linha de borda a borda, respiro maior antes do rótulo; fundo igual | pode parecer pouco para quem esperava cor |
| B · Faixas alternadas | passos ímpares sobre `#0a0a0c`, pares sobre `#101014`, de borda a borda; os painéis ilustrativos com o contorno reforçado para não sumirem | quase invisível em alguns aparelhos; o tom «painel» com dois papéis |
| C · Dois lados | lado A sobre o fundo de hoje, lado B sobre o tom mais claro, a troca na faixa «Vire o lado»; dentro de cada lado, rótulo e linha como em A | o mesmo de B, em menor grau; exige declarar o tom novo no design system |

Em B e C, conferir no seu iPhone com o brilho baixo e na rua. Se uma delas ficar, o tom ganha linha no `design-system.md` com o papel «fundo de passo», marcada pendente da sua aprovação.

## 4b. O título da parte educativa

**Precisa?** Sim, nas duas versões. Na vertical ele marca onde a caixa acaba e a explicação começa. No swipe ele é ainda mais necessário: é o que diz ao visitante que aquela faixa horizontal é uma sequência com começo e fim.

**Que tipo de texto é:** um título de seção, no meio da página de entrada, lido por todo visitante do celular e do computador logo depois da caixa; no celular, uma linha em Syne, menor que o título do herói. A página chama o produto de «The Album Blender», «o Blender» e «um app web»; o botão diz «Abrir o app». Em português a página escreve «o app», no masculino.

**Hoje:** não existe.

| Proposta | Português | Inglês | A favor | Contra |
|---|---|---|---|---|
| 1 (recomendo) | Como o Blender funciona | How the Blender works | usa o nome curto que os passos já usam («O Blender monta a série»); promete uma sequência, e os passos são numerados | «o Blender» aparece aqui antes de ser apresentado no texto corrido; o logotipo e o sobretítulo do herói já dizem o nome inteiro |
| 2 | O que o app faz | What the app does | a sua frase, com «o app» como a página escreve; a mais simples | promete uma lista de funções, não um caminho; «o app» é genérico |
| 3 | O que você faz no Blender | What you do in the Blender | fala do visitante, como os títulos dos passos, que são ordens a ele («Comece…», «Ranqueie…», «Junte…») | um pouco mais longa; em 390 px pode quebrar em duas linhas |

São propostas, nenhuma é final. Evitei «Do álbum à playlist, em cinco passos»: o Inventário não está no caminho da playlist, e o título diria algo que a página não cumpre. Os rótulos «Lado A · 1 — Criar» ficam como estão, sob o título novo.

## 5. O que manter, mudar e acrescentar para a ideia funcionar

Instruções em palavras para a rodada de protótipo; quem desenha é a skill de desenho, não este relatório.

**Manter**

- A separação que você propôs: no swipe 1 só o painel ilustrativo; os álbuns na caixa.
- Os rótulos «Lado A · 1 — Criar» a «Lado B · 2 — Inventário», com os mesmos nomes do menu.
- A primeira frase do herói dizendo o que o produto é, antes de qualquer imagem.
- O ícone de pausa, o movimento que para sozinho e a versão parada com menos movimento.
- Todo o texto escrito no HTML, em português, legível sem script.
- O botão «Ouça no Apple Music» junto de toda capa mostrada inteira.

**Mudar, nas duas versões (vertical e swipe)**

- A ordem de cada passo: rótulo, título, parágrafo, e só então a ilustração (a do computador; o conserto do celular já está em construção).
- Um título para a parte educativa, antes do passo 1 (seção 4b).
- Os álbuns saem dos passos e vão para a caixa.
- O botão do herói sai só para quem tem conta.

**Mudar, só na versão vertical**

- A marca da troca de passo: as três prévias da seção 4c (rótulo e linha, faixas alternadas, dois lados).

**Mudar, só na versão de swipe**

- O cartão não ocupa a largura toda: deixa à vista a ponta do seguinte, e a primeira e a última posição param com a margem de 16 px, para o gesto não começar na borda da tela (onde o Safari volta a página).
- O passo «Álbuns» cabe na mesma altura dos outros: o cartão do ranking vira a ilustração dele.
- A caixa do herói fica mais baixa que hoje, para o começo do carrossel aparecer na primeira tela.
- O swipe 2 tem outra forma: uma prateleira com duas capas e a ponta da terceira, título «Na caixa do The Album Blender», cada capa com o nome e o botão da Apple. É o desenho das prateleiras do Apple Music, que você usa.

**Acrescentar**

- Os cinco rótulos como índice tocável, com o passo atual marcado e a virada do lado A para o B indicada. Decidir se esse índice é a barra de baixo (já existe, está no polegar) ou uma linha junto do carrossel; se forem os dois, andam juntos.
- Uma contagem em palavras para o leitor de tela («passo 2 de 5») e um nome para a região do carrossel.
- O fecho com o convite e o botão, para quem não tem conta: como sexto cartão do carrossel ou como faixa curta antes do rodapé.
- O carrossel pára em cada cartão: um gesto forte não pula dois.

**O que fica vertical:** o herói, a ordem herói, passos, caixa, rodapé, e todo texto. Nenhum cartão rola por dentro.

**As versões para pôr lado a lado.** Um eixo só, nomeado: **como o visitante passa de um passo ao outro**. Em todas, os álbuns saem dos passos e vão para a prateleira «Na caixa do The Album Blender», a ordem de cada passo é invertida e a parte educativa ganha o título; assim a única coisa que muda entre elas é o eixo. A página de hoje entra como referência (MP-01: primeira rodada de redesenho de uma tela que você já usa pede dois níveis e a referência).

| Versão | O que é | Toca | Preserva | Arrisca |
|---|---|---|---|---|
| Referência | a página de hoje | nada | tudo | 5,5 a 7 telas; a ordem que você apontou |
| **Rolar** (elevar; **recomendo**) | herói, caixa, o título da parte educativa, os cinco passos um sob o outro na ordem invertida (rótulo, título, uma linha, painel), a prateleira da caixa em swipe, o fecho, o rodapé; perto de 4 a 4,5 telas | a ordem e a altura dos passos; um swipe só | a rolagem natural, a barra de baixo que enche com a leitura, a leitura sem script | encurta pouco: Playlists e Inventário continuam depois da terceira tela |
| **Deslizar** (transformar; a sua) | herói, caixa, o título, o carrossel dos cinco passos com a ponta do próximo cartão e os rótulos tocáveis, a prateleira da caixa, o fecho, o rodapé; perto de 2,5 telas | a estrutura e o gesto | os rótulos e a ordem | descoberta, gesto de borda, alturas, dois trechos horizontais |
| Tocar (opcional) | um passo por vez; os cinco rótulos são abas e o toque troca o passo | a estrutura dos passos | nenhum conflito de gesto; funciona com mouse | quem não toca vê só o primeiro passo |

**Por que «Rolar» é a que recomendo.** Ela resolve as três coisas que você apontou (a ordem, a tela carregada pela mistura de capa e painel, a falta de título) mexendo pouco, e o único gesto horizontal fica onde ele é convenção e onde perder um item não custa: a prateleira de capas. O preço é claro e não escondo: ela continua longa (perto de 4 a 4,5 telas, contra 2,5 da «Deslizar»; contas minhas sobre as medidas de hoje, com passos de uns 420 px), e os dois últimos passos seguem fundo na página. Aposto nela mesmo assim por um juízo, não por medida: rolar é o gesto que todo visitante de celular faz, e o que sei de carrosséis diz que a interação se concentra na primeira posição. Na «Deslizar» o ganho de altura é maior, mas a explicação do produto passa a depender de um gesto que parte dos visitantes não faz. Nas duas, a barra de baixo leva a qualquer passo com um toque. A dúvida que resta só o seu iPhone tira; por isso as duas vão lado a lado. «Tocar» entra só se couber na rodada.

## 6. O que só um protótipo no seu iPhone responde

1. O gesto que começa perto da borda esquerda move o cartão ou volta a página do Safari?
2. O polegar em diagonal rola a página ou move o carrossel? Dá para descer a página passando por cima dele sem trocar de cartão?
3. Com as barras do Safari à vista, o que cabe na primeira tela do seu aparelho: aparece o começo do carrossel?
4. Um gesto forte pára no cartão seguinte ou pula?
5. Os painéis ilustrativos, sozinhos e sem a capa ao lado, dizem o passo? As vinhetas se mexem quando o cartão chega?
6. Os dois trechos horizontais parecem coisas diferentes, ou você hesita em qual deslizar?
7. A caixa em diagonal: as capas se leem em 390 px? Alguma é cortada na borda? Quanto giro agrada?
8. Tocar «Blend» na barra de baixo (a página rola e o carrossel anda) parece um movimento só ou dois?
9. Com «Reduzir movimento» ligado e com o VoiceOver: os cinco passos são lidos em ordem, com a posição?
10. Quantas pessoas chegam ao quinto passo. Isso nem o seu iPhone responde: pede três a cinco pessoas com o protótipo na mão, ou a medição de uso com a página no ar.

## O que está bom, manter

- A página de hoje já se lê inteira sem JavaScript e não sequestra a rolagem.
- Os alvos de toque medem 44 px ou mais (topo, botão, barra de baixo de 78×75 px por item).
- O movimento pára sozinho e tem pausa; com menos movimento nada se mexe.
- A barra de baixo é o mesmo componente na página de entrada e no app.
- O herói abre dizendo o que o produto é.
- Na proposta: separar álbum e ilustração, usar os rótulos como espinha, dar à curadoria um lugar próprio.

## Próximos checks (para a passada sobre o protótipo)

1. As quinze perguntas de sim ou não da tabela de achados (as de número 2 a 5 e 9 só valem para a versão de swipe).
2. A rodada entrega as variantes num eixo nomeado, com a página de hoje como referência, cada uma com o que toca, preserva e arrisca (MP-01).
3. É um tipo de tela novo no produto (carrossel): o protótipo cita as referências com fonte, data e tipo, ou diz que você dispensou (falta disso é P1).
4. Carrossel e prateleira não existem em `docs/specs/design-system.md` § Componentes: o padrão novo ganha a sua linha lá, marcada pendente da sua aprovação, na mesma rodada.
5. Medidas a 390×844 e 375×667: altura da página, o que aparece na primeira tela, altura dos cartões.
6. Capturas no celular e também no computador, para provar que o computador não mudou.

## Decisões que são suas

1. O botão do herói: sai só com conta (recomendado) ou sai para todos.
2. A caixa do herói: emblema sem legenda, ou álbum creditado com o botão da Apple.
3. O índice dos cinco passos: a barra de baixo, uma linha junto do carrossel, ou os dois juntos (só na versão de swipe).
4. A versão: «Rolar» (recomendada) ou «Deslizar», depois de ver as duas no iPhone.
5. O texto do título da parte educativa, entre as três propostas da seção 4b.
6. Como marcar a troca de passo na versão vertical, entre as três prévias da seção 4c.

## Fora do cânone (candidatos)

- **Passos escondidos atrás de um gesto precisam de sinal à vista e de caminho por toque.** Nenhum ID do cânone trata de carrossel. Fontes que conheço e não reabri nesta rodada: NN/g («Designing Effective Carousels», já citada na pesquisa da página; «Carousels on Mobile Devices»), Baymard (carrosséis de página inicial no celular), W3C (o padrão de carrossel das práticas de ARIA; WCAG 2.2, critérios 2.5.1 e 2.2.2). Decidi usar só o qualitativo, sem números. Se o achado se sustentar no protótipo, vira retorno ao harness com as fontes reabertas e fichadas.
- **Dois trechos horizontais empilhados têm formas diferentes.** Sem fonte fichada; a referência é a convenção das prateleiras do Apple Music e da App Store (várias capas à vista, a ponta da seguinte), observada, não lida em guia. Candidato fraco: vale como pergunta para o protótipo, não como regra.
- **O gesto de borda do Safari.** Fato da plataforma, sem regra no cânone além de «convenção de plataforma antes de invenção» (CP-06). Só o aparelho mede.

## Evidências

Pasta `evidence/` ao lado deste arquivo (fora do repositório, por ordem desta passada): a primeira tela sem conta a 390×844 e a 375×667, a primeira tela com conta, a segunda tela (recorte da página inteira), a página inteira nos dois tamanhos, os passos Álbuns e Inventário, e `f96-home-measures-2026-11-23.json` com todas as medidas. Hosts de música bloqueados na renderização; nenhum link do Apple Music foi tocado; o servidor de teste foi encerrado.
