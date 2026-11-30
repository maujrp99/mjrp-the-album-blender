---
type: ux-audit
subject: "F106 · Ingredientes e temperos, a regra «base e ajuste» — duas opções da tela de Mistura (A, B), a Referência, o Painel sobre a opção C da F103 e o comparador"
feature: F106
project: mjrp-the-album-blender
moment: discovery
judged: "2026-11-30 15:10"
who_judged: separate-agent
verdict: passes
p0: 0
p1: 1
p2: 10
human_decisions: 4
status: open
---

# UX audit — F106 · Ingredientes e temperos, rodada 1 · 2026-11-30 14:50

> Momento: Discovery · Desenhar (protótipo antes de chegar ao MJRP) · Gênero: fluxo/formulário (a tela de Mistura, passo 3; o painel de edição) · Viewports: 1280 × 900 e 390 × 844 (e 320 para o refluxo)
> Objeto: `design/proposals/f106-ingredients-and-seasonings/` — `blend-option-a-two-sections.html`, `blend-option-b-seasonings-folded.html`, `blend-reference-today.html` (10 cenários cada), `panel-ingredients-and-seasonings.html` (11 cenários) e `compare.html`; fontes em `build/{blend.js,blend.css,panel.js,panel.css}` · Requisito: `docs/specs/features/F106-ingredients-and-seasonings/spec.md` (REQ-01 a REQ-03) · Cânone: `docs/wiki/harness/design-canon.md` · Design system: `docs/specs/design-system.md` § «Celular», «Receitas da mistura (F92)», «A tela de uma receita (F103)»
> Quem julgou: agente separado (recebeu só a skill e os artefatos; não desenhou nem conversou com quem desenhou). Olhou as telas renderizadas (Chromium sem janela, Playwright) nas duas larguras e mediu por script: alturas, alvos, tamanhos de texto, contraste, títulos, ordem do Tab, foco depois de cada ação, valores de partida e largura dos seletores.
> Fora do escopo, por já estar aprovado: o casco da opção C da F103 (as abas, as linhas da lista, a barra de salvar, a lista da prévia) e os botões de 36 px do kit no computador.

## Veredito
**Depois da reconferência (2026-11-30 15:10): passa (P0: 0 · P1: 1 · P2: 10).** Dos 9 P1 da primeira passada, 8 fecharam; sobra o 9 (a descrição no `info-arch.md`). A reforma não trouxe P0 nem P1 novo. Pode ir ao MJRP para a escolha. As opções da Mistura julgadas na primeira passada não existem mais: ver § Reconferência, no fim.

Na primeira passada (2026-11-30 14:50): **passa (P0: 0 · P1: 9 · P2: 14).** Pode ir ao MJRP para a escolha, que é dele. Recomendo consertar antes os dois achados do comparador (6 e 7), porque é por ele que a escolha é feita, e, se a B for a recomendada, os dois que são só dela (3 e 4).

Os três requisitos estão na tela. REQ-01: a regra está em negrito (peso 700) na faixa logo abaixo do cabeçalho de «Receitas da Mistura». REQ-02: a tela de Mistura, «Configurar» e o construtor agrupam as perguntas em Ingredientes e Temperos, na mesma ordem (na B, com a ressalva do achado 3). REQ-03: na receita do fim o texto é «Quantas das menos ouvidas por álbum», os botões são 1 a 10 sem «Top», e a partida segue o bloco (medido: com o bloco em 5, o botão «5» nasce escolhido na Mistura e o seletor do Painel mostra «5»).

Esta passada não gravou a entrada no `docs/log.md`, não copiou capturas para `reports/evidence/` e não fez commit: quem pediu a passada restringiu a escrita a este arquivo.

## Qual opção da Mistura eu mandaria como recomendada
**A B (temperos dobrados), consertados os achados 3 e 4.** Três razões, medidas:

1. **É a que cumpre a regra na forma.** «Tempero é ajuste opcional» vira um toque; a base fica inteira à vista, e a linha dobrada diz o que está valendo («Por álbum · Automático · 60 min»).
2. **É a única que encurta o celular.** Passo 3, receita do topo: hoje 1.226 px (1,45 tela); A 1.483 px (1,76); B 614 px (0,73). Na receita do fim com o deslizador: hoje 1.457; A 1.699 (2,01 telas); B 861 (1,02). A A fica mais comprida que hoje nas duas larguras.
3. **Os defeitos da B são baratos:** falta o título «Temperos» (achado 3) e a marca «os da receita» pode mentir depois de trocar de receita (achado 4). Os dois se consertam sem mudar a ideia.

O custo real da B: na receita recomendada (a do Zé) o único ajuste que decide quantas faixas entram, a duração, fica atrás da dobra (achado 18). A A não tem achado P1 próprio; perde só no comprimento.

## Achados

### P1

| # | Onde | ID | Sev | Âncora | Evidência | Check de aceite (S/N) | Esforço/Impacto | Antes → Depois | Skill dona |
|---|---|---|---|---|---|---|---|---|---|
| 1 | Mistura A e B, Painel | CO-06 · IA-02 | P1 | `duration()` em `build/blend.js` (rótulo novo «Duração total (minutos)» sobre a dica de hoje); `ingredientRow()` em `build/panel.js` («Duração total»); todos os cenários com o tempero | O rótulo novo diz «Duração total» e a frase logo abaixo pergunta «Quanto tempo cada volume deve ter?». Com «Várias playlists» ou «Automático», os 60 min valem para cada playlist, não para o total. Rótulo e dica se contradizem na mesma peça | O rótulo e a dica da duração dizem a mesma coisa (o total, ou cada playlist) nos três modos de estrutura? S/N | baixo / alto | «Duração total» + «cada volume» → um nome só, verdadeiro nos três modos | `mjrp-designing-ui` (o nome é decisão do MJRP) |
| 2 | Painel (a regra e «Configurar») | CO-01 · CO-06 | P1 | `RULE.sea` em `build/panel.js` (linha 69) contra o grupo «Temperos» de `ingredientsBody()`; cenários `code`, `least`, `blocks`, `ze` | A regra em negrito diz que os temperos «começam em «qualquer»». No grupo logo abaixo, três dos quatro começam em outra coisa: «Por álbum», «Automático», «60 min». Só «Duração das faixas» diz «qualquer». Na Mistura a frase é outra: «se você não mexer, vale o da receita» | A frase da regra sobre onde os temperos começam é verdadeira para os quatro temperos em «Configurar»? S/N | baixo / alto | a regra promete «qualquer» e a tela mostra um padrão → a regra e a tela dizem o mesmo | `mjrp-designing-ui` (a frase da regra é do MJRP: decisão dele) |
| 3 | Mistura B | CP-01 | P1 | `ingredientsNew()` em `build/blend.js`: `<section class="grp" aria-label="Temperos">` só com o botão `.fold`; cenários com tempero, 1280 e 390 | «Ingredientes» é um título (`h3`, 17 px) com a frase «A base da receita.». «Temperos» não tem título: é o botão «Ajustar temperos», que vira «Fechar temperos» aberto. A frase que explica o grupo («Ajustes opcionais…») só aparece depois de abrir. Na lista de títulos: `h3 Ingredientes` sozinho. No cenário `noseason` a própria B mostra o título «Temperos» | Na opção B, fechada e aberta, «Temperos» é um título no mesmo nível de «Ingredientes», com a frase dele à vista? S/N | baixo / alto | um grupo com título e um botão → dois grupos com título; a dobra fica dentro do segundo | `mjrp-designing-ui` |
| 4 | Mistura B | IN-04 | P1 | `choose()` em `build/blend.js` (linha `S.starts = clone(S.choices)`) e a marca `.fold .tag` | Medido: abrir os temperos, escolher «Por posição», fechar (marca «1 ajustado»), trocar para «Deep cuts Spotify». A linha passa a dizer «Por posição · Automático · 60 min» com a marca **«os da receita»**. O agrupamento é o que a pessoa escolheu na receita anterior, não o da receita | Depois de trocar de receita com um tempero mexido, a marca «os da receita» só aparece quando os valores são mesmo os da receita? S/N | baixo / alto | a escolha antiga viaja e ganha a marca «os da receita» → ou volta ao da receita, ou a marca diz que foi ajustado | `mjrp-designing-ui` |
| 5 | Painel, «Configurar» de receita do código | IN-04 | P1 | `startOf('rankingType')` em `build/panel.js` (linhas 113–118); cenário `code` (Top Faixas por Popularidade no Spotify) | Primeira linha de «Ingredientes»: «Fonte do ranking», desligada, mostra **«Combinada»**. A linha seguinte, nova, diz «Do topo (as mais populares)», e a Mistura diz «Fonte: Popularidade no Spotify». O valor apagado vem de hoje (a F103 já mostrava «Combinada»), mas agora contradiz as duas linhas novas ao lado | Em «Configurar» de uma receita do código, a linha «Fonte do ranking» desligada mostra a fonte que a receita usa? S/N | baixo / alto | «Combinada» numa receita do Spotify → a fonte da receita | `mjrp-designing-ui` |
| 6 | comparador | MP-01 · CP-03 | P1 | os `iframe` de `compare.html` (visão «Tela de Mistura», 1280: 404 × 284 px cada; 390: 358 × 252) | Ao abrir, os três quadros (A, B, hoje) mostram o topo da página: o título, o passo 1 e as receitas. São iguais. O passo 3, onde está toda a diferença, fica abaixo, e é preciso rolar dentro de cada quadro | Ao abrir o comparador, cada quadro da Mistura mostra o passo 3 sem rolar dentro do quadro? S/N | baixo / alto | três quadros iguais na primeira vista → os três já no passo 3 | `mjrp-designing-ui` |
| 7 | comparador | MP-01 · CO-04 | P1 | `compare.html`, linhas 82–83 (o campo `ruler` das opções A e B) | A régua de cada opção termina em «Altura do passo 3 (…): **@@A@@**.» e «**@@B@@**.»: o número que sustenta a recomendação nunca foi preenchido. Medido nesta passada, receita do topo: A 908 px (1,01 tela) e 1.483 px (1,76); B 443 px (0,49) e 614 px (0,73) | A régua da A e da B mostra a altura medida, sem marcador cru? S/N | baixo / médio | «@@A@@» → o número | `mjrp-designing-ui` |
| 8 | a rodada (Mistura) | MP-01 | P1 | `compare.html`: duas opções (A, B) e a «Referência» | O eixo tem nome («o quanto dos Temperos fica à vista») e a régua «Mexe / Mantém / Arrisca» existe. Mas são duas opções, não três: a tela de hoje não cumpre o REQ-02, então não é opção. Falta o ponto do meio (entre tudo aberto e tudo numa linha) | O MJRP escolhe entre três opções no eixo, ou dispensou a terceira por escrito? S/N | médio / médio | duas opções → três, ou a dispensa dele registrada | `mjrp-designing-ui` |
| 9 | a descrição | checagem do momento (a descrição bate com a versão julgada) | P1 | `docs/specs/info-arch.md` | Nenhuma menção à F106: sem a descrição da rodada, sem os estados com ID, sem as medidas. O `design-system.md` também não tem a seção dela (achado 23) | O `info-arch.md` nomeia estes arquivos e descreve as telas e os estados da F106? S/N | médio / médio | protótipo sem descrição → descrição da rodada escrita | `mjrp-designing-ui` |

### P2

| # | Onde | ID | Sev | Âncora | Evidência | Check de aceite (S/N) | Esforço/Impacto | Antes → Depois | Skill dona |
|---|---|---|---|---|---|---|---|---|---|
| 10 | as três telas | IA-02 | P2 | `RULE` e `block()` em `build/panel.js`; `decided()` e `SOURCE_NAME` em `build/blend.js` | Um conceito, vários nomes. A regra diz «fonte de ranqueamento» e «quantas selecionar»; as linhas dizem «Fonte do ranking», «Fonte», «Pegar, em cada álbum», «Seleciona», «Quantas … por álbum». Na Mistura, a mesma linha diz «A sua classificação» e «as primeiras do seu ranking»; o construtor diz «Minha classificação» | Cada uma das oito perguntas tem o mesmo nome na regra, na Mistura, em «Configurar» e no construtor? S/N | baixo / médio | «selecionar» / «Pegar» / «Seleciona» → um nome por pergunta | `mjrp-designing-ui` |
| 11 | Mistura A e B, receitas do topo | IA-02 (e REQ-03) | P2 | `topNumber()` em `build/blend.js`; cenários `top`, `bea`, `user` | Na receita do topo o rótulo fica «Escolha o seu Top nº» para qualquer fonte; só a dica segue a fonte («…das mais aclamadas…»). «Configurar» chama a mesma pergunta de «Quantas das mais aclamadas por álbum (Top nº)» | Na receita do topo, o rótulo da Mistura e o de «Configurar» nomeiam a pergunta do mesmo jeito? S/N | baixo / médio | rótulo genérico na Mistura → o mesmo nome nas duas telas | `mjrp-designing-ui` |
| 12 | Mistura A e B | CP-03 | P2 | `ingredientsNew()` em `build/blend.js` (a ordem `skipControl` antes de `topNumber`); cenários `bottom`, `bottom5` | «Pular» vem antes de «quantas por álbum» (a ordem da regra), mas a frase e a régua sob «pular» («pega as 3…», três casas laranja) dependem do número escolhido no controle de baixo. Hoje a ordem é a inversa | Ao mudar «quantas por álbum», a pessoa vê a frase e a régua do «pular» mudarem sem rolar para cima, a 390? S/N | baixo / baixo | o efeito acima da causa → o efeito à vista de quem mexe | `mjrp-designing-ui` |
| 13 | Mistura A e B | CO-05 | P2 | `decided()` em `build/blend.js`; cenário `fixed` | A linha «A receita já decide» responde três das quatro perguntas da base (Fonte, Prioridade, Seleciona). «Pular» some quando a receita não pula | Com nada da base para ajustar, a linha responde as quatro perguntas (inclusive «não pula nenhuma»)? S/N | baixo / baixo | três respostas → quatro | `mjrp-designing-ui` |
| 14 | Mistura A e B | AH-04 | P2 | `#skip-slider`, `#dur-slider` e `#fold` em `build/blend.js` | Medido: o Tab segue a ordem da tela, o foco fica no controle depois de cada ação, e o contorno de foco aparece (2 px laranja). Faltam: `aria-valuetext` nos deslizadores; aviso para leitor de tela quando a frase do «pular» ou a marca «N ajustados» muda (nenhuma região viva no passo 3); e, fechada, a dobra aponta `aria-controls` para um elemento que não existe. O nome do botão muda («Ajustar» / «Fechar») junto com `aria-expanded` | Os deslizadores têm `aria-valuetext`, a mudança da frase é anunciada, e `aria-controls` aponta sempre para um elemento que existe? S/N | baixo / médio | três lacunas → nenhuma | `mjrp-designing-ui` / esta mede de novo |
| 15 | Mistura A e B, 390 | design-system § Celular · Medidas mínimas | P2 | `.leg` em `build/blend.css` (linha 107); a legenda nova «1 é a menos ouvida do álbum» | O texto novo nasce com 11 px no celular; o piso é 12 px. (A régua e a legenda de hoje, ao lado, também têm 11 px: herdado.) | A 390, a legenda nova tem 12 px ou mais? S/N | baixo / baixo | 11 px → 12 px | `mjrp-designing-ui` |
| 16 | Mistura A e B, 390 | AH-11 | P2 | `stepper()` em `build/blend.js`: «Ingredientes e temperos» | A 390 o nome novo do passo quebra em duas linhas (97 × 33 px) e empurra «Misture! Pronto!» para duas também (hoje, uma linha cada) | A 390, os quatro nomes do passo a passo cabem em uma linha cada? S/N | baixo / baixo | duas linhas → uma | `mjrp-designing-ui` |
| 17 | Mistura A | DE-01 (nota: formulário, não tela de monitorar) | P2 | `#step3`, opção A | O passo 3 fica mais comprido que hoje. Topo: 908 px contra 764 (1280) e 1.483 contra 1.226 (390). Fim: 1.074 contra 934 e 1.699 contra 1.457 (2,01 telas no celular) | A 390, o passo 3 da opção A não passa da altura de hoje? S/N | médio / médio | +17% a +21% no celular → no máximo o de hoje. Alternativa: divulgação progressiva com resumo por grupo (IN-01), que é a opção B | `mjrp-designing-ui` |
| 18 | Mistura B | IN-01 | P2 | `seasonings()` e `.fold`; cenário `ze` | Na receita do Zé há um tempero só, a duração, e a base diz «Seleciona: o que couber na duração total». A dobra esconde esse único controle e poupa 88 px no celular (732 contra 820 da A) | Com um tempero só, o controle aparece sem precisar abrir a dobra? S/N | baixo / médio | um toque para um controle → o controle à vista | `mjrp-designing-ui` |
| 19 | Mistura B | IN-05 | P2 | `.fold .tag.on` («2 ajustados») | A marca conta o que saiu do padrão, mas não há como voltar ao da receita de uma vez | Com temperos ajustados, existe uma ação para voltar aos da receita? S/N | baixo / baixo | só a contagem → a contagem e a volta | `mjrp-designing-ui` |
| 20 | Painel | DE-02 | P2 | `ruleBand()` e `subgroup()` em `build/panel.js` | A regra inteira aparece três vezes na mesma página: na faixa do cabeçalho e, palavra por palavra, sob «Ingredientes» e sob «Temperos». E há três contagens («4 de 6 à vista», «2 de 3», «2 de 3»). A 390 a faixa ocupa 224 px e a lista começa em 408 px | A regra completa aparece uma vez por página, e os grupos levam só o nome e a contagem? S/N | baixo / médio | três vezes → uma (a do cabeçalho, que é o REQ-01) | `mjrp-designing-ui` |
| 21 | Painel, 1280 | DE-03 | P2 | `.rcp-sg select` (170 px); cenários `least`, `least5`, `blocks` | Com a partida seguindo o bloco, a «Fonte do ranking» mostra «Popularidade no Spotify», que pede 178 px: aparece cortada («Popularidade no Sp»). Na F103 a caixa mostrava «Combinada» e cabia | A 1280, o valor de cada seletor dos dois grupos aparece inteiro? S/N | baixo / médio | valor cortado → inteiro | `mjrp-designing-ui` |
| 22 | Painel | AH-04 | P2 | `subgroup()` em `build/panel.js` (`h4`) | Os títulos pulam de `h1` («Receitas da Mistura») para `h4` («Ingredientes», «Temperos», «Os blocos») | Os títulos dos grupos seguem o nível anterior sem pular? S/N | baixo / baixo | `h1` → `h4` → sem salto | `mjrp-designing-ui` |
| 23 | as três telas | design-system § Componentes (peça nova sem linha) | P2 | `docs/specs/design-system.md` | Sem linha para as peças novas: a dobra «Ajustar temperos» com a marca, a linha «A receita já decide», a faixa da regra, o subgrupo com contagem e a linha fixa «a receita decide» | Cada peça nova da F106 tem a sua linha no `design-system.md`? S/N | baixo / baixo | cinco peças sem linha → declaradas | `mjrp-defining-design-systems` |

Herdado de hoje, fora da contagem (igual na «Referência» ou na F103 aprovada): a régua das posições e a legenda com 11 px; os nomes do passo a passo com 11 px no celular; «Top 1» em duas linhas nos botões a 390; os selos `.ak-badge` com 10,5 px; o seletor de 170 px que cortaria «Por artista e depois por posição» (229 px); os deslizadores do construtor sem `aria-valuetext` (o leitor de tela ouve segundos).

Sem achado de cor por gosto. Contraste medido nos textos novos, tudo acima de 4,5:1: frase do grupo 7,42; «A receita já decide» 6,86; linha da dobra 6,67; marcas «os da receita» e «2 ajustados» 5,41; botão escolhido 4,70. Alvos no celular: nenhum abaixo de 44 px nas peças novas (dobra 56 px a 1280 e 104 px a 390; botões 1 a 10 com 44 px; deslizadores 44 px; linhas e seletores do Painel 44 px). Refluxo a 320 px: 0 px de transbordo lateral nas duas opções e no Painel. «Álbum» em todo texto, nunca «disco»; «The Album Blender» por extenso. Sem pesquisa de referências: é ajuste de telas que existem. No Painel há uma versão só, e está certo: a forma já foi fechada pela opção C aprovada.

## Decisões do MJRP
1. **Qual opção da Mistura:** A ou B. Eu mandaria a B, consertados os achados 3 e 4.
2. **O nome do quarto tempero** (achado 1): «Duração total» não é verdade quando a playlist se divide.
3. **A frase «começam em «qualquer»»** (achado 2): a regra é dele; hoje só a duração das faixas começa assim.
4. **Os textos propostos** (sublinhado tracejado): as palavras por fonte e prioridade («menos ouvidas», «pior avaliadas», «piores», «últimas do seu ranking»), o nome da aba «Ingredientes e temperos», o passo «Ajuste os Ingredientes e os Temperos», «A receita já decide», «Ajustar temperos» e «os da receita».
5. **Duas opções ou três** (achado 8): aceitar a rodada com duas, ou pedir o ponto do meio.

## O que está bom, manter
- **A receita do fim fala certo:** «Quantas das menos ouvidas por álbum», botões 1 a 10, «Não pula nenhuma: pega as 3 menos ouvidas de cada álbum no Spotify.», com singular e zero tratados. Nenhum «Top» em receita do fim, nas três telas.
- **A partida segue o bloco:** medido na Mistura (A e B) e no Painel, com o bloco em 3 e em 5.
- **A mesma ordem nas três telas:** fonte, prioridade, pular, selecionar; depois duração das faixas, agrupamento, estrutura, duração. No construtor, os blocos 1 a 4 e 5 a 6 caem nos dois grupos sem renumerar.
- **«A receita já decide»:** a base que a pessoa não ajusta fica dita numa linha quieta, sem cara de controle. Com nada para ajustar (cenário `fixed`), o grupo não fica vazio.
- **Os estados sem tempero:** «Esta receita não tem temperos para ajustar.» nas duas opções.
- **A dobra da B diz o que vale:** os valores na linha fechada e a marca «N ajustados»; o Tab passa por ela na ordem da tela, Enter e Espaço abrem e fecham, e o foco fica no botão.
- **As linhas «a receita decide» do Painel:** prioridade e duração das faixas aparecem como fato, com onde mudar («Mudar os blocos» ou «é do código»), sem caixa nem seletor falsos.
- **A frase do construtor sobre os dois temperos que não são blocos:** diz onde a estrutura e a duração se ajustam.
- **A regra no cabeçalho:** em negrito, com os dois nomes destacados, e rola com a página (a barra de salvar fica).

## Próximos checks (nova passada: só estes)
1. Achados 6 e 7 (o comparador): os quadros abrem no passo 3; a régua mostra os números.
2. Achados 3 e 4 (a B): o título «Temperos»; a marca verdadeira depois de trocar de receita.
3. Achados 1, 2 e 5 (os textos que se contradizem): a duração, o «qualquer» e a fonte «Combinada».
4. Achados 8 e 9 (o registro): três opções ou a dispensa; a descrição no `info-arch.md`.

## Fora do cânone (candidatos)
- Nenhum. Todo achado tem ID do cânone, seção do design system ou a checagem do momento.

## Reconferência · 2026-11-30 15:10

> O que mudou desde a primeira passada, por duas instruções do MJRP e pelos consertos: a tela de Mistura tem **cinco passos** (3 «Escolha os Seus Ingredientes», 4 «Ajuste os Seus Temperos», 5 «Misture!»); os rótulos das seis perguntas são as palavras dele, sem sublinhado, com a linha da receita embaixo; as opções da Mistura são outras, num eixo novo (como o passo dos Temperos se apresenta): `blend-option-a-seasonings-step-open.html` (aberto) e `blend-option-b-seasonings-step-folded.html` (dobrado).
> Medido de novo, mesmo método: as duas opções e a Referência (cenários `top`, `bottom`, `bottom5`, `deep`, `ze`, `adjusted`, `fixed`, `noseason`), o Painel (`list`, `code`, `least`, `least5`, `ze`, `builder-least`, `builder-length`) e o comparador, a 1280 × 900 e 390 × 844 (e 320 para o refluxo). Quem julgou: o mesmo agente separado.
> As palavras do MJRP nos rótulos (a pontuação, «Top or Bottom») não são achado. Esta passada também não gravou o log nem fez commit.

**Veredito: passa (P0: 0 · P1: 1 · P2: 10).**

### Os nove P1 da primeira passada

| # | Estado | O que foi medido |
|---|---|---|
| 1 | **fechado** | O rótulo é «Duração total de cada playlist (minutos)» e a dica continua «Quanto tempo cada volume deve ter?»: dizem o mesmo. O nome segue sendo decisão do MJRP |
| 2 | **fechado na tela; a frase da faixa fica com o MJRP** | Os grupos do Painel não repetem mais a regra («A base: as quatro perguntas…», «Os ajustes opcionais: quatro, e nenhum é obrigatório.»). A Mistura diz «Opcionais: começam no padrão da receita. Se você não mexer, nada muda.». A faixa em negrito mantém «começam em «qualquer»», palavras dele |
| 3 | **fechado** | «Ajuste os Seus Temperos» é um passo próprio, com título (`h2`), selo «Passo 4» e a frase à vista, aberto ou dobrado. Títulos da página: cinco `h2`, sem salto |
| 4 | **fechado** | Ajustar «Por posição», fechar e trocar de receita duas vezes: a linha diz «Por posição · Automático · 60 min» com a marca **«1 ajustado»**. Sem mexer, «no padrão da receita». A marca é verdadeira nos dois casos |
| 5 | **fechado** | `code`: a linha da fonte, desligada, mostra «Popularidade no Spotify» |
| 6 | **fechado** | Os quadros da Mistura abrem com o passo 3 a 12 px do topo do quadro, a 1280 e a 390 |
| 7 | **fechado** | Sem marcador cru. Os números conferem com a medida: A 1,14 tela (1.027 px) e 1,92 (1.619 px); B 0,59 (528 px) e 0,85 (718 px); hoje 0,85 e 1,45 |
| 8 | **fechado, pela palavra do MJRP** | Quem pediu a passada informa que o eixo de duas saídas foi nomeado por ele. Falta só escrever essa dispensa onde a rodada é descrita (entra no achado 9) |
| 9 | **aberto** | `docs/specs/info-arch.md` segue sem nenhuma menção à F106 |

### P1 aberto

| # | Onde | ID | Sev | Âncora | Evidência | Check de aceite (S/N) | Esforço/Impacto | Antes → Depois | Skill dona |
|---|---|---|---|---|---|---|---|---|---|
| 9 | a descrição | checagem do momento (a descrição bate com a versão julgada) | P1 | `docs/specs/info-arch.md` | Zero menções à F106: sem os arquivos novos, sem os cinco passos, sem os estados com ID, sem as medidas, sem a dispensa da terceira opção | O `info-arch.md` nomeia os arquivos de hoje e descreve os cinco passos, os estados e a dispensa do MJRP? S/N | médio / médio | protótipo sem descrição → descrição da rodada escrita | `mjrp-designing-ui` |

### P2 abertos

| # | Onde | ID | Sev | Âncora | Evidência | Check de aceite (S/N) | Esforço/Impacto | Antes → Depois | Skill dona |
|---|---|---|---|---|---|---|---|---|---|
| 10 | Mistura e Painel | IA-02 | P2 | `fixedRow()` e `blockSummary()` em `build/panel.js`; `decided()` em `build/blend.js`; `RULE` | Reduzido: os rótulos agora são um só nas três telas. Sobra a mesma coisa com duas palavras lado a lado: em «Configurar» de As menos ouvidas, «Bottom (**menos populares**)» e, duas linhas abaixo, «quantas das **menos ouvidas** pular»; a Mistura diz «Bottom (as menos ouvidas)». A faixa da regra diz «do topo ou do fim» e «a duração total»; as linhas dizem «Top or Bottom» e «Duração total de cada playlist» | Na mesma receita, a prioridade tem a mesma palavra na linha da prioridade, nas linhas de pular e selecionar, e na Mistura? S/N | baixo / médio | «menos populares» e «menos ouvidas» juntas → uma palavra por receita | `mjrp-designing-ui` (as palavras são do MJRP: decisão dele) |
| 12 | Mistura A e B | CP-03 | P2 | `stepIngredients()` em `build/blend.js`; `bottom`, `bottom5` | Segue igual: a frase e a régua sob «Quantas faixas pular?» dependem do número escolhido em «Quantas faixas selecionar?», logo abaixo | Ao mudar «quantas selecionar», a pessoa vê a frase do «pular» mudar sem rolar para cima, a 390? S/N | baixo / baixo | o efeito acima da causa → o efeito à vista | `mjrp-designing-ui` |
| 16 | Mistura A e B, 390 | AH-11 | P2 | `stepper()` em `build/blend.js` | Reduzido: com cinco passos, quatro nomes cabem em uma linha; «Misture! Pronto!» quebra em duas (62 × 26 px). Hoje, com quatro passos, cabe em uma | A 390, os cinco nomes do passo a passo cabem em uma linha cada? S/N | baixo / baixo | um nome em duas linhas → uma | `mjrp-designing-ui` |
| 17 | Mistura A | DE-01 (nota: formulário) | P2 | `#step3` + `#step4`, opção A | Os passos 3 e 4 juntos, a 390: 1.619 px no topo (1,92 tela) e 1.842 px no fim (2,18), contra 1.226 e 1.459 de hoje. A 1280: 1.027 contra 764 | A 390, os passos 3 e 4 da opção A não passam da altura do passo 3 de hoje? S/N | médio / médio | +26% a +32% no celular → no máximo o de hoje. Alternativa: divulgação progressiva com resumo (IN-01), que é a opção B | `mjrp-designing-ui` |
| 19 | Mistura B | IN-05 | P2 | `.fold .tag.on` | Segue sem ação para voltar ao padrão da receita; a escolha ajustada viaja de receita em receita com a marca «1 ajustado» | Com temperos ajustados, existe uma ação para voltar ao padrão da receita? S/N | baixo / médio | só a contagem → a contagem e a volta | `mjrp-designing-ui` |
| 22 | Painel | AH-04 | P2 | `subgroup()` em `build/panel.js` | Reduzido: os grupos passaram de `h4` para `h3`; ainda pulam o `h2` (de «Receitas da Mistura» direto para `h3`) | Os títulos dos grupos seguem o nível anterior sem pular? S/N | baixo / baixo | `h1` → `h3` → sem salto | `mjrp-designing-ui` |
| 23 | as três telas | design-system § Componentes (peça nova sem linha) | P2 | `docs/specs/design-system.md` | Segue sem linha para as peças novas (a dobra com a marca, «A receita já decide», a faixa da regra, o subgrupo com contagem, a linha fixa), e agora o passo a passo de cinco passos | Cada peça nova da F106 tem a sua linha no `design-system.md`? S/N | baixo / baixo | peças sem linha → declaradas | `mjrp-defining-design-systems` |
| 24 (novo) | construtor, bloco 5 | CP-03 | P2 | `blocks()` em `build/panel.js`; `builder-length` | O resumo diz «Agora: De 1:30 a 8:00» (a mínima primeiro), mas os deslizadores vêm na ordem inversa: «Curtas: duração máxima» em cima, «Longas: duração mínima» embaixo. Com os dois ligados, «Curtas… até 8:00» nomeia uma faixa que não é curta | No bloco 5, os dois deslizadores seguem a ordem do resumo (mínima, depois máxima)? S/N | baixo / baixo | máxima em cima, resumo começa pela mínima → a mesma ordem nos dois | `mjrp-designing-ui` |
| 25 (novo) | Mistura A e B | CO-05 | P2 | `stepIngredients()` em `build/blend.js`; cenário `fixed` | O passo 3 se chama «Escolha os Seus Ingredientes» e, nessa receita, não há nada para escolher: só a linha «A receita já decide». O passo 4 sem temperos já diz «Esta receita não tem outros temperos para ajustar.»; o passo 3 não diz o equivalente | No passo 3 sem nada para escolher, uma frase diz que não há o que escolher? S/N | baixo / baixo | passo sem ação e sem aviso → o aviso, como no passo 4 | `mjrp-designing-ui` |
| 26 (novo) | Mistura A e B, 320 | AH-11 | P2 | a página a 320 px, os oito cenários | 1 px de transbordo lateral nas duas opções (a Referência tem 0). Na primeira passada era 0 | A 320 px, as duas opções têm 0 px de transbordo lateral? S/N | baixo / baixo | 1 px → 0 | `mjrp-designing-ui` |

Fecharam também, medidos: o 11 (o rótulo da Mistura e o de «Configurar» são o mesmo: «Quantas faixas selecionar?» com a linha da receita embaixo), o 13 («Pula: nenhuma» na linha do que a receita decide), o 14 (`aria-valuetext` nos dois deslizadores, a frase do «pular» em região viva, `aria-controls` só quando aberto), o 15 (a legenda nova saiu dos textos abaixo de 12 px), o 18 (na receita do Zé o passo dos Temperos abre sozinho, sem dobra), o 20 (a regra aparece uma vez por página) e o 21 (seletores com 224 px; nenhum valor cortado).

Sem achado novo de contraste, alvo ou teclado: nenhum alvo abaixo de 44 px nas peças novas a 390 (a dobra mede 104 px); o Tab segue a ordem da tela (deslizador, botões 1 a 10, dobra, «Misturar!»); Enter e Espaço abrem e fecham a dobra e o foco fica nela; contorno de foco presente. O passo a passo de cinco passos cabe a 390 (318 px de largura). REQ-03 segue medido: com o bloco em 5, «5» nasce escolhido na Mistura e no Painel; nenhum «Top» na receita do fim. Herdado, fora da contagem: os deslizadores do construtor sem `aria-valuetext`; dois `h1` no construtor.

### Qual opção da Mistura eu mandaria agora
**A B (o passo dos Temperos dobrado).** Com os Temperos num passo próprio, a diferença ficou só no comprimento e no toque:

- **Celular, receita do topo:** B 718 px (0,85 tela); A 1.619 px (1,92); hoje 1.226 px (1,45). A B é a única mais curta que hoje.
- **O custo que eu apontava sumiu:** com um tempero só (a receita do Zé), o passo abre sozinho.
- **A marca agora diz a verdade** («no padrão da receita» ou «N ajustados»), também depois de trocar de receita.
- **O que a B ainda deve:** a volta ao padrão da receita (achado 19).

### Decisões do MJRP (depois da reconferência)
1. **Qual opção da Mistura:** A ou B. Eu mandaria a B.
2. **A frase «começam em «qualquer»»** na faixa da regra: nas telas, três dos quatro temperos começam no padrão da receita.
3. **O nome «Duração total de cada playlist»** (e a faixa da regra, que ainda diz «a duração total»).
4. **Os textos propostos e os pares de palavras:** a linha da receita sob cada pergunta, «Ajuste os Seus Temperos», «A receita já decide», «Ajustar temperos», «no padrão da receita»; e «menos populares» ou «menos ouvidas» na receita do fim (achado 10).

### Próximos checks (nova passada: só estes)
1. Achado 9: a descrição no `info-arch.md`, com a dispensa da terceira opção.
2. Achados 10, 19 e 24, se entrarem antes da escolha.
