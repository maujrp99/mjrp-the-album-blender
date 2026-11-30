---
type: ux-audit
subject: "F106 · Ingredientes e temperos, rodada 2 (v2) — a tela de Mistura em fichas e com menos texto, e o Painel com as seis perguntas do MJRP em todo rótulo"
feature: F106
project: mjrp-the-album-blender
moment: discovery
judged: "2026-11-30 15:45"
who_judged: separate-agent
verdict: passes
p0: 0
p1: 3
p2: 9
human_decisions: 4
status: open
---

# UX audit — F106 · Ingredientes e temperos, rodada 2 (v2) · 2026-11-30 15:45

> Momento: Discovery · Desenhar (protótipo antes de chegar ao MJRP) · Gênero: fluxo/formulário (a tela de Mistura, passos 3 e 4; o painel de edição)
> Objeto: `design/proposals/f106-ingredients-and-seasonings/blend-option-a-v2-fewer-words-chips.html` (10 cenários) e `panel-ingredients-and-seasonings-v2-his-questions.html` (11 cenários); o comparador `compare.html` só como lugar da escolha. A v1 serviu de comparação, não foi julgada · Viewports: 1280 × 900 e 390 × 844 (e 320 para o refluxo) · Requisito: `docs/specs/features/F106-ingredients-and-seasonings/spec.md` (REQ-01 a REQ-03) · Descrição: `docs/specs/info-arch.md` § «Ingredientes e temperos (F106) · rodada 2 de desenho» · Padrões: `docs/specs/design-system.md` § «Ingredientes e temperos (F106)» · Cânone: `docs/wiki/harness/design-canon.md`
> Quem julgou: agente separado (recebeu só a skill e os artefatos; não desenhou). Olhou as telas renderizadas no navegador nas duas larguras e mediu por script, em todos os cenários: alturas, fichas (tamanho, cor, contraste, linhas), alvos, tamanhos de texto, transbordo lateral, foco por teclado, e uma varredura de texto, `aria-label`, `title`, `aria-valuetext` e opções de seletor atrás dos rótulos de hoje (também depois de clicar e arrastar cada controle do construtor).
> Fora do julgamento, por serem palavras fixas do MJRP: as seis perguntas, o parêntese da prioridade, «Tempere!», «Ingredientes já prontos:», «Qual a configuração de playlists? Uma ou mais.». O nome da aba de «Configurar» está em aberto com ele e ficou de fora.
> Esta passada escreveu só este arquivo: sem commit, sem entrada no `docs/log.md`, sem capturas em `reports/evidence/` (quem pediu restringiu a escrita). As capturas foram vistas na sessão; cada achado diz o cenário e a largura para refazer.

## Veredito
**Passa (P0: 0 · P1: 3 · P2: 9).** Pode ir ao MJRP; a aprovação é dele.

A v2 responde ao que ele pediu. As frases saíram, os passos encurtaram e a faixa «Ingredientes já prontos:» deixou de parecer defeito. A nomenclatura dele está em todo rótulo do Painel: nenhuma sobra dos rótulos de hoje nos 11 cenários, nas duas larguras.

Três coisas eu levaria a ele junto com a tela, porque são escolhas dele:

1. **A cor das fichas muda com a receita.** Verde no Spotify fica bonito. Rosa na crítica parece etiqueta de erro; âmbar na do Zé fica perto do laranja de «escolhido» (achado 1).
2. **«por álbum» sumiu da vista.** Sem a linha que ele mandou tirar, «Quantas faixas selecionar? Top 3» não diz mais que são 3 de cada álbum (achado 2).
3. **A ficha veio numa forma só.** Para um «tá bem feio», a regra pede duas ou três prévias num eixo (achado 3).

## As quatro conferências pedidas

**(a) As fichas.** Legíveis: 13 px peso 600 no computador, 14 px no celular; contraste medido de 6,52 (rosa) a 9,38 (verde), todos acima de 4,5. Altura 28 px (32 no celular). Não são botões: sem borda, sem foco, sem cursor de mão, sem estado ao passar o mouse; a forma redonda sem borda é a do selo «Passo 3», e os controles são retângulos com borda. Uma linha no computador em 9 dos 10 cenários; em `fixed` (quatro fichas) quebra em duas (achado 4). No celular, o título em cima e uma ficha por linha, sem corte: quebra limpa. A ressalva é a cor (achado 1).

**(b) O que ficou menos claro sem as frases.** Uma coisa: a unidade «por álbum» (achado 2). O resto se sustenta: a faixa das posições 1 a 13 com a legenda diz o que o «pular» faz; os botões 1 a 10 e «Top 1» a «Top 10» levam a palavra da receita; a duração não precisa da dica. «Opcionais» não está mais escrito no passo 4, mas os temperos já nascem escolhidos e o botão «Misture!» está logo abaixo. A legenda que agora carrega a palavra da receita é pequena no computador (achado 6).

**(c) Sobras dos rótulos de hoje no Painel.** Nenhuma. Varridos os 11 cenários a 1280 e a 390, em texto, `aria-label`, `title`, `aria-valuetext` e opções de seletor, e de novo depois de clicar cada botão e arrastar cada deslizador do construtor: zero ocorrência de «Fonte do ranking» como rótulo, «De onde começar», «Do topo (as mais)», «Do fim (as menos)», «Pular, em cada álbum», «Pegar, em cada álbum», «Tirar…», «Duração máxima», «duração mínima», «sem máxima», «sem mínima», «Agrupamento das faixas», «Estrutura da playlist» como rótulo, «pular N». As opções do «pular» são 0 a 10; o resumo diz «Pula nenhuma» e «Seleciona 3». Sobram três usos em texto corrido, fora dos rótulos (achado 8).

**(d) Alvos, foco, contraste, transbordo.** Alvos: nenhum controle dos passos 3 e 4 abaixo de 44 px nas duas larguras; no Painel, as caixas de marcar têm 18 px dentro de rótulos de 44 px ou mais. Foco: contorno laranja de 2 px, visto com Tab no deslizador e nos botões; a ordem do Tab é a da tela. Contraste: nenhum texto novo abaixo de 4,5. Transbordo lateral: 0 px a 1280 e a 390 nas duas telas; a 320 sobra 1 px na Mistura (igual à rodada 1). Numa receita do fim (`bottom`, `bottom5`, `fixed`), nenhum «Top» nos passos 3 e 4, nem em `aria-label` (REQ-03).

## Medidas (1 tela = 900 px no computador, 844 no celular)

| Cenário | Passo 3 + passo 4 a 1280 | a 390 | Faixa «Ingredientes já prontos:» a 1280 / 390 |
|---|---|---|---|
| `top` | 275 + 600 = 875 px (0,97 tela) | 411 + 1.059 = 1.470 (1,74) | 28 px, 1 linha / 136 px, 3 fichas |
| `bottom` | 464 + 550 = 1.014 (1,13) | 551 + 1.028 = 1.579 (1,87) | 28 px, 1 linha / 98 px, 2 fichas |
| `fixed` | 160 + 550 = 710 (0,79) | 271 + 1.028 = 1.299 (1,54) | **62 px, 2 linhas** / 174 px, 4 fichas |
| `ze` | 285 + 229 = 514 (0,57) | 539 + 262 = 801 (0,95) | 28 px, 1 linha / 98 px, 2 fichas |

Batem com as medidas do `info-arch.md`. Contra a v1 no celular: passo 3 de 467 para 411 px (`top`) e de 721 para 551 px (`bottom`).

## Achados

### P1

| # | Onde | ID | Sev | Âncora | Evidência | Check de aceite (S/N) | Esforço/Impacto | Antes → Depois | Skill dona |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Mistura v2 | AH-08 | P1 | `.rdy .p-rose li`, `.rdy .p-amber li`, `.rdy .p-sky li`, `.rdy .p-green li` em `build/blend.css`; cenários `bea`, `ze`, `user`, a 1280 e a 390 | O mesmo conceito, «já pronto», muda de cor com a receita. Na crítica (`bea`) as fichas são rosa `#fb7185` sobre rosa a 14 %: é o tratamento que o `design-system.md` declara para «o motivo de uma linha que não entrou» (rosa sobre vermelho a 14 %); «Pula nenhuma» e «Faixas de qualquer duração» leem como aviso de erro. Na do Zé (`ze`) são âmbar `#fbbf24` sobre âmbar a 14 %, a um passo do «escolhido» (texto laranja sobre laranja suave), logo acima do cartão «Combinada» escolhido. O verde do Spotify é `#4ade80`, que o design system reserva para «pronto, salvo»: só as receitas do Spotify ganham a cor certa para «pronto». A cor da fonte está declarada para o selo da receita, não para respostas que não são a fonte | As fichas de «já prontos» têm a mesma cor em toda receita, e nenhuma usa o rosa do «não entrou» nem um tom vizinho do laranja de «escolhido»? S/N | baixo / alto | cinco cores para «pronto», uma delas a do erro → uma cor só para «pronto» em toda receita (a neutra que o `.rdy li` já tem de base, ou o verde «pronto» declarado); a cor da receita, se ficar, só no ícone ou na ficha da fonte | `mjrp-defining-design-systems` (a cor da ficha é decisão revisável do agente: o MJRP decide) |
| 2 | Mistura v2 | RC-03 · CO-05 | P1 | `[data-ing="trackCount"]` (`.ig-l.own.alone` + `.g5`) em `build/blend.js`; cenários `top`, `bea`, `user`, `adjusted`, `noseason` (e `bottom`, `bottom5`), a 1280 e a 390 | Com a linha da receita retirada, a pergunta mostra «Quantas faixas selecionar?» e «Top 1» a «Top 10» (ou 1 a 10). Em nenhum texto à vista dos passos 3 e 4 aparece «por álbum»: quem escolhe «Top 3» numa série de 12 álbuns recebe 36 faixas e a tela não diz. A tela de hoje dizia «…de cada álbum»; a v1 dizia «…por álbum». A unidade só sobrevive no `aria-label` do grupo e na ficha «Seleciona 3 por álbum», que aparece quando não há botões | Com os botões de «quantas» à vista, a tela diz, sem leitor de tela, que o número vale para cada álbum? S/N | baixo / alto | número sem unidade → a unidade dentro de uma peça que já existe, sem linha nova: por exemplo no resumo do passo «Misture!» e na barra do celular («Top 3 por álbum · 60 min»), ou junto do grupo de botões | `mjrp-designing-ui` (a linha saiu a pedido do MJRP: ele decide onde a unidade volta) |
| 3 | a rodada (Mistura) | MP-01 | P1 | `compare.html` (visão «v2 e v1»: uma forma nova ao lado da antiga); `docs/specs/info-arch.md` § rodada 2 › «O diagnóstico do "tá bem feio"» e «Decisões do agente» | O retorno «tá bem feio» é uma dúvida visual, decidida pelo gosto dele. A rodada escreveu o diagnóstico e entregou uma forma só (fichas redondas, com ícone, na cor da receita). Faltam as duas ou três prévias num eixo, ou a dispensa dele por escrito. As decisões «a ficha não leva o nome da pergunta» e «a cor é a da receita» foram tomadas pelo agente dentro dessa forma única | O MJRP escolheu a forma da faixa «já prontos» entre duas ou três prévias num eixo nomeado, ou dispensou as prévias por escrito? S/N | baixo / médio | uma forma → duas ou três prévias do passo 3 no comparador, num eixo só (por exemplo o quanto de cor e de forma: texto com ícone, sem ficha · ficha neutra · ficha na cor da receita), o que também responde ao achado 1 | `mjrp-designing-ui` |

### P2

| # | Onde | ID | Sev | Âncora | Evidência | Check de aceite (S/N) | Esforço/Impacto | Antes → Depois | Skill dona |
|---|---|---|---|---|---|---|---|---|---|
| 4 | Mistura v2, 1280 | design-system § «A ficha de resposta pronta» («Uma linha no computador») | P2 | `.rdy ul` em `build/blend.css`; cenário `fixed` | Com quatro fichas a faixa quebra: três em cima e «Seleciona 3 por álbum» sozinha embaixo (62 px, duas linhas); o título fica centrado na altura das duas. Nos outros nove cenários, uma linha de 28 px | A 1280, as fichas cabem numa linha em todos os cenários? S/N | baixo / baixo | 3 + 1 → uma linha (os textos das fichas são do agente e podem encurtar: «Seleciona 3 por álbum» repete o verbo que o ícone já diz) | `mjrp-designing-ui` |
| 5 | Mistura v2 | AH-04 (WCAG 1.3.1) | P2 | `.rdy li .vh` e `.rdy > b` + `ul` em `build/blend.js`; todos os cenários | O nome escondido da pergunta repete o verbo da ficha: o leitor de tela ouve «Pula: Pula nenhuma» e «Seleciona: Seleciona 3 por álbum». A lista não está ligada ao título dela (`ul` sem `aria-labelledby` para «Ingredientes já prontos:») | O leitor de tela ouve cada resposta sem palavra repetida, e a lista anuncia o título dela? S/N | baixo / baixo | «Pula: Pula nenhuma» → uma vez só; lista solta → lista com nome | `mjrp-designing-ui` / esta mede de novo |
| 6 | Mistura v2, 1280 | CO-08 | P2 | `.leg` em `build/blend.css` («1 = a menos ouvida», «1 = a mais popular»); cenários `bottom`, `bottom5`, `deep` | Sem a frase embaixo do «pular», a legenda é o único texto à vista que diz o que é a posição 1, e é onde a palavra da receita (REQ-03) mora. No computador tem 11 px, cinza, no fim da linha, depois de «fica de fora». No celular tem 12 px ou mais | A 1280, a legenda «1 = …» tem pelo menos o tamanho do menor texto de apoio do passo (13 px)? S/N | baixo / médio | 11 px no rodapé da faixa → tamanho de guia de leitura | `mjrp-designing-ui` |
| 7 | Mistura v2, passo 4 | CP-01 | P2 | a `.rdy` do `#step4` em `build/blend.js`; cenários `ze`, `noseason` | No passo 3 a faixa mostra tudo o que a receita já decidiu. No passo 4 mostra só «Faixas de qualquer duração»: quando o dono esconde o agrupamento, a configuração de playlists ou a duração (`noseason`, `ze`), o valor que vai valer não vira ficha. Em `noseason` a tela diz «Esta receita não tem outros temperos para ajustar.» e não diz quais valem (igual na v1 e na tela de hoje) | No passo 4, todo tempero que a pessoa não ajusta aparece em «Temperos já prontos:» com o valor que vale? S/N | baixo / médio | uma ficha fixa → uma ficha por tempero já decidido («Por álbum», «Automático», «60 min») | `mjrp-designing-ui` (o MJRP decide se quer) |
| 8 | Painel v2 | IA-02 | P2 | `build/panel.js`: a nota do construtor («Os outros dois temperos, a **estrutura da playlist** e a **duração total**…», cenários `builder-*`); a faixa da regra (`.rcp-rule`: «…a estrutura da playlist e a duração total», todos os cenários); o cartão «Criar algoritmo próprio com IA» («…a fonte do ranking de uma receita…», botão «Criar uma fonte do ranking», cenários de lista e «Configurar»); o bloco 1 do construtor («Minha classificação») | Fora dos rótulos, o texto corrido ainda usa os nomes antigos: «estrutura da playlist» para a pergunta que agora é «Qual a configuração de playlists? Uma ou mais.»; «fonte do ranking» onde a palavra dele é «fonte de ranqueamento»; «Minha classificação» no construtor contra «A sua classificação» na ficha da Mistura | Cada pergunta tem um nome só também no texto corrido do Painel (a regra, a nota do construtor, o cartão da IA)? S/N | baixo / médio | dois nomes por conceito → um | `mjrp-designing-ui` (o texto da regra e o do cartão da IA são do MJRP: ele decide se a nomenclatura vale ali) |
| 9 | Mistura v2 e Painel v2 | IA-02 | P2 | a ficha da prioridade em `build/blend.js` («Bottom · menos ouvidas»); `.rcp-fxv`, `.ak-badge` de «Os blocos» e o botão do bloco 2 em `build/panel.js` («Bottom (menos populares)»); o resumo do passo «Misture!» e a barra do celular («pula 0»); cenários `bottom`, `least`, `builder-least` | A mesma receita, o mesmo valor, duas palavras: «menos ouvidas» na Mistura e «menos populares» no Painel, onde a linha logo abaixo diz «nesta receita: quantas das menos ouvidas pular». E a ficha diz «Pula nenhuma» enquanto o resumo do passo 5 e a barra do celular dizem «pula 0» (texto de hoje, agora ao lado do novo) | A prioridade do fim e o «não pula» têm a mesma palavra na ficha, no resumo do passo 5, na barra do celular e no Painel? S/N | baixo / médio | «menos ouvidas» / «menos populares»; «Pula nenhuma» / «pula 0» → uma palavra cada | `mjrp-designing-ui` |
| 10 | Painel v2, 1280 | DE-02 · CP-04 | P2 | `.rcp-sg .rcp-igr` em `build/panel.js` / `panel.css`; cenários `least`, `least5`, `blocks` | A linha da prioridade passou de 91 para 163 px: o parêntese dele quebra em seis linhas numa coluna de 198 px, com espaço vazio ao lado. «Quantas faixas selecionar?» tem 145 px, com duas linhas de apoio embaixo da pergunta («nesta receita: …» e «ligado, o que a pessoa escolher vale por cima do bloco 4»). É o mesmo tipo de linha que ele chamou de excesso na Mistura; o agente a manteve no Painel por decisão própria | A 1280, a pergunta com o parêntese ocupa no máximo três linhas, e o MJRP confirmou que quer as linhas «nesta receita: …» em «Configurar»? S/N | baixo / médio | pergunta espremida em 198 px → a pergunta na largura da linha, o valor embaixo ou ao lado | `mjrp-designing-ui` (as linhas de apoio: decisão do MJRP) |
| 11 | Painel v2 | DE-02 | P2 | `.pp` (o sublinhado tracejado de texto proposto) em `build/panel.css`; todos os cenários | O Painel ainda usa a marca que ele apontou como parte do «feio» na Mistura. Em «Configurar» quase toda linha de apoio, os títulos «Ingredientes» e «Temperos», a contagem e «desligado» aparecem sublinhados; a Mistura já trocou pelo ponto. É marca de protótipo, não vai para o produto, mas é a tela que ele vai julgar | No Painel v2, o texto proposto é marcado sem sublinhar a frase inteira (o ponto da Mistura)? S/N | baixo / baixo | sublinhado em tudo → o ponto | `mjrp-designing-ui` |
| 12 | Painel v2 | AH-04 | P2 | `subgroup()` em `build/panel.js` | Os títulos pulam de `h1` («Receitas da Mistura») para `h3` («Ingredientes», «Temperos»), com «Os blocos» em `h4`. Na rodada 1 o salto era de `h1` para `h4` (achado 22): melhorou, não fechou | Os títulos dos grupos seguem o nível anterior sem pular? S/N | baixo / baixo | `h1` → `h3` → sem salto | `mjrp-designing-ui` |

Herdado, fora da contagem (igual na tela de hoje ou na F103 aprovada): os números da faixa das posições com 11 px; as linhas de apoio dos cartões de agrupamento com 10 px no computador; os selos `.ak-badge` com 10,5 px; a opção «Por artista e depois por posição» pede 229 px num seletor de 222; o contorno de foco laranja sobre o botão escolhido, também laranja.

Fechados desde a rodada 1, conferidos aqui: os deslizadores têm `aria-valuetext` e a frase do «pular» é região viva (achado 14); o valor escolhido de cada seletor do Painel aparece inteiro (21); a legenda nova tem 12 px ou mais no celular (15).

Checagens do momento sem achado: a descrição no `info-arch.md` nomeia os dois arquivos da v2 e os estados; os padrões novos (a ficha, o ponto, o rótulo sem linha) têm linha no `design-system.md`, marcados como pendentes; o conjunto atual não tem link para a versão anterior (a v1 só aparece no comparador, como comparação); nenhum e-mail, telefone ou número de terceiro nas telas. Sem pesquisa de referências: é ajuste de telas que existem.

## O que está bom, manter
- **A faixa «Ingredientes já prontos:» na receita do Spotify.** Título branco, fichas com ícone, uma linha de 28 px. O defeito que ele apontou (pares cinza com sublinhado) não existe mais.
- **A quebra no celular.** Título em cima, uma ficha por linha, nada cortado; a 320 a ficha longa vira duas linhas em vez de estourar.
- **A palavra da receita nos controles.** Botões 1 a 10 no fim e «Top 1» a «Top 10» no topo; a legenda muda com a receita («a menos ouvida», «a mais popular»). Nenhum «Top» numa receita do fim.
- **A faixa das posições no lugar da frase do «pular».** Mostra o mesmo sem texto; a frase continua para o leitor de tela.
- **O Painel com as perguntas dele.** As seis perguntas são os rótulos em «Configurar» e os títulos dos blocos no construtor; «Os blocos» diz «Pula nenhuma» e «Seleciona 3»; o bloco 5 diz «Curtas», «Longas», «desligado» e «Agora: Qualquer».
- **Os passos mais curtos.** Topo: 0,97 tela no computador e 1,74 no celular (v1: 1,14 e 1,92).
- **O comparador.** Abre na v2 ao lado da v1, já no passo 3, sem marcador cru.

## Próximos checks (nova passada roda só estes)
1. Achado 1: as fichas têm uma cor só em toda receita, sem o rosa do «não entrou»? S/N
2. Achado 2: com os botões de «quantas» à vista, a tela diz que o número vale para cada álbum? S/N
3. Achado 3: o MJRP escolheu a forma da faixa entre prévias, ou dispensou? S/N
4. Achado 4: a 1280, uma linha de fichas também em `fixed`? S/N

Decisões que são do MJRP (4): a cor das fichas (1); onde volta o «por álbum» (2); se «Temperos já prontos:» mostra todo tempero já decidido (7); se a nomenclatura dele vale no texto corrido e no cartão da IA, e se «Configurar» mantém as linhas «nesta receita: …» (8 e 10).

## Fora do cânone (candidatos)
- Nenhum.
