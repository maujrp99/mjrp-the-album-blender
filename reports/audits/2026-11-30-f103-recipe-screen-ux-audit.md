---
type: ux-audit
subject: "F103 · A tela de uma receita, com os ingredientes separados do texto — três opções (A, B, C), a Referência e o comparador"
feature: F103
project: mjrp-the-album-blender
moment: discovery
judged: "2026-11-30 13:50"
who_judged: separate-agent
verdict: passes
p0: 0
p1: 1
p2: 13
human_decisions: 3
status: open
---

# UX audit — F103 · A tela de uma receita, rodada 1 · 2026-11-30 13:40

> Momento: Discovery · Desenhar (protótipo antes de chegar ao MJRP) · Gênero: fluxo/formulário (painel de edição) · Viewports: 1280 × 900 e 390 × 844 (e 320 para o refluxo)
> Objeto: `design/proposals/f103-recipe-screen/option-a-stacked-sections.html`, `option-b-side-by-side.html`, `option-c-tabs.html`, `reference-today.html` (12 cenários cada) e `compare.html`; fontes em `build/{build.mjs,app.js,app.css}`; descrição em `docs/specs/info-arch.md` § «A tela de uma receita… (F103) · rodada 1 de desenho» · Cânone: `docs/wiki/harness/design-canon.md` · Design system: `docs/specs/design-system.md` § «A tela de uma receita (F103)», «Receitas da mistura (F92)», «O Painel no casco do kit (F100)», «Celular»
> Quem julgou: agente separado (recebeu só a skill e os artefatos; não desenhou nem conversou com quem desenhou). Olhou as telas renderizadas (Chromium sem janela, Playwright) nas duas larguras e mediu por script: campos de cada opção, alvos, tamanhos de texto, contraste, estrutura de títulos e abas, foco depois de cada ação, alturas e deslocamentos.

## Veredito
**Depois da reconferência e de «Duplicar» (2026-11-30 13:50): passa (P0: 0 · P1: 1 · P2: 13) — os 6 P1 da primeira passada fecharam, medidos; «Duplicar» (F104) trouxe 1 P1 novo (achado 22: a cópia não tem como ser desfeita sozinha). Pode ir ao MJRP para a escolha, que é dele; recomendo consertar o 22 antes. Ver § Reconferência e § «Duplicar», no fim.**

Na primeira passada (2026-11-30 13:40): passa (P0: 0 · P1: 6 · P2: 14). Recomendo consertar antes os 6 P1: três valem para a opção C (dois são das três opções, um é só dela), dois são só da B e um só da A.

**A recomendação da C se sustenta**, com ressalva. É a que mais separa os dois grupos (o pedido), é a mais curta nas duas larguras e a única que melhora o celular em relação a hoje (A e B ficam mais compridas que hoje no celular). O custo real dela não é «esquecer a outra aba» (o ponto e o «1 erro» na aba funcionam, medido): é a **receita nova**, em que o único campo obrigatório, o nome, mora na aba que não abre primeiro, e nada avisa antes da recusa (achado 6). A B é a mais fraca: corta o nome no campo a 1280, o total preso fica sob a barra do topo e, no celular, é igual à A.

Esta passada não gravou a entrada no `docs/log.md`, não copiou capturas para `reports/evidence/` e não fez commit: quem pediu a passada restringiu a escrita a este arquivo.

## Achados

### P1

| # | Opção | ID | Sev | Âncora | Evidência | Check de aceite (S/N) | Esforço/Impacto | Antes → Depois | Skill dona |
|---|---|---|---|---|---|---|---|---|---|
| 1 | A, B, C | AH-01 | P1 | `.rcp-igr.locked .rcp-ck small.lock` em `build/app.css` (linhas 148–155); cenário `ze` | O motivo da trava («travado nesta receita: ela não pula faixas»), 12 px peso 400, `#fca5a5` dentro da linha a 60%: **4,24:1** na C (sobre `#101014`) e **4,27:1** na A e na B (sobre `#0a0a0c`), nas duas larguras. O mínimo é 4,5:1. É a única frase que explica por que o controle não responde | O motivo da trava mede 4,5:1 ou mais nas três opções, a 1280 e a 390? S/N | baixo / alto | motivo dentro dos 60% da linha → motivo fora do apagamento (só o nome e a caixa apagam) | `mjrp-defining-design-systems` (a linha «Ingrediente desligado e ingrediente travado» do design system declara «a 60%… o motivo em `#fca5a5`»; fecha quando ela mudar) / esta mede de novo |
| 2 | A, B, C | IN-04 · RC-07 | P1 | `invalidNotice()` e `listPage()` em `build/app.js` (linhas 371–381): o aviso `.ak-notice.err` entra acima da lista | Ao digitar o 25º caractere do selo, o aviso nasce no alto da página e empurra tudo: o campo em que a pessoa está digitando desce **78 px** a 1280 e **147 px** a 390; ao apagar um caractere, volta. Na A e na B o aviso nasce fora da janela (a pessoa só vê o campo pular). No mesmo instante disparam 2 `role="alert"` e a região viva da barra | Ao digitar o 25º caractere do selo, o campo fica no mesmo lugar da tela (0 px de deslocamento), a 1280 e a 390, nas três opções? S/N | médio / alto | o aviso entra e sai da página a cada tecla → o aviso de cima não mexe a página enquanto se digita (o campo já diz o erro na hora; o aviso de cima pode esperar o campo perder o foco ou a tentativa de salvar) | `mjrp-designing-ui` |
| 3 | A | AH-04 · IN-01 | P1 | `.rcp-grp{scroll-margin-top:84px}` em `build/app.css` (linha 133) e a ação `jump` em `build/app.js` (linha 506) | A 390 a barra do topo presa termina em 113 px; o atalho «Nesta receita › Texto e aparência» leva o título do grupo para 95–117 px: **18 dos 22 px do título ficam sob a barra**, e o foco vai para esse título escondido (captura `a-jump-390.png`). A 1280 fica certo (barra 95, título 95) | A 390, depois de tocar um atalho de «Nesta receita», o título do grupo aparece inteiro abaixo da barra do topo? S/N | baixo / médio | título sob a barra no celular → título inteiro à vista nas duas larguras | `mjrp-designing-ui` |
| 4 | B | DE-03 | P1 | `.rcp-open.cols .rcp-two .ak-input` (opção B, cenários `code`, `unsaved`, `ze`, `invalid`, 1280) | Com o grupo pela metade, cada campo de texto tem 216 px úteis: «Top Faixas por Popularidade no Spotify» pede 276 px e aparece cortado («…Popularidade n»); o inglês pede 232; na receita do Zé 252 e 223; no cenário inválido o selo errado pede 273 (o texto a consertar não aparece inteiro). Hoje, a A e a C mostram todos inteiros | A 1280, na opção B, o nome em português e em inglês das seis receitas aparece inteiro no campo? S/N | médio / alto | campo de 216 px corta o nome → o nome inteiro à vista (como hoje) | `mjrp-designing-ui` |
| 5 | B | IN-04 | P1 | `.rcp-pvkeep{position:sticky;top:76px}` em `build/app.css` (linhas 185 e 216); construtor, cenário `builder-edit` | O total preso («A playlist que sai: 8 faixas · 48:55», RCS-16) gruda a 76 px, mas a barra do topo termina em 95 px a 1280: a linha do total fica **cortada ao meio pela barra** (captura `b-builder-scrolled-1280.png`). A 390 gruda a 104 px com a barra em 113 (9 px cobertos) | Rolando o construtor da opção B, o total preso aparece inteiro abaixo da barra do topo, a 1280 e a 390? S/N | baixo / alto | total preso sob a barra → total preso inteiro à vista | `mjrp-designing-ui` |
| 6 | C | IN-09 | P1 | `builderPage()` e `tabs('builder')` em `build/app.js` (linhas 321–327, 438–458); cenário `builder-new` com «Em branco» | Na receita nova, a aba que abre é «Ingredientes · os blocos» e o nome, único campo obrigatório, está na outra. Antes de apertar «Pôr na lista, escondida» nada na aba à vista diz que falta o nome (medido: nenhuma marca na aba, nenhum campo marcado como obrigatório). A pessoa só descobre pela recusa. A recuperação é boa (troca a aba, foco no campo do nome, o campo à vista), mas é conserto, não prevenção | Na receita nova da opção C, antes de apertar o botão, a aba à vista diz que falta o nome e onde ele está? S/N | médio / alto | o obrigatório escondido até a recusa → o que falta dito antes da tentativa | `mjrp-designing-ui` |

### P2

| # | Opção | ID | Sev | Âncora | Evidência | Check de aceite (S/N) | Esforço/Impacto | Antes → Depois | Skill dona |
|---|---|---|---|---|---|---|---|---|---|
| 7 | A, B, C | CO-04 | P2 | `unsavedCount()` em `build/app.js` (linha 184) e `.cms-bar-info` | Com os dois grupos marcados «mudou · não salvo» (3 edições na mesma receita), a barra diz «1 mudança não salva»: ela conta receitas, os grupos contam grupos. As marcas novas deixam a diferença à vista | O número da barra diz o que conta (receitas, não mudanças)? S/N | baixo / médio | «1 mudança» com dois grupos mudados → número com a unidade certa | `mjrp-designing-ui` |
| 8 | A, B, C | IN-04 | P2 | `rowHead()` em `build/app.js` (linha 340) | Fechada a receita, a linha da lista não leva marca nenhuma: nem de mudança não salva nem de erro (medido nos cenários `unsaved` e `invalid` com a linha fechada). As marcas novas só existem dentro da receita aberta | Com a receita fechada, a linha dela diz que tem mudança não salva ou erro? S/N | baixo / médio | marca só dentro → marca também na linha fechada | `mjrp-designing-ui` |
| 9 | A, B, C | AH-04 · CP-04 | P2 | `textField()` em `build/app.js` (linhas 219–228); cenário `builder-noname` | Os dois campos do nome apontam `aria-describedby` para `recipe-builder-name-pt-e` / `-en-e`, que não existem na página; a frase «Dê um nome à receita…» fica três campos abaixo (depois do selo), longe do campo que ela explica | No estado sem nome, o `aria-describedby` do campo aponta para uma frase que existe, e ela está junto do campo do nome? S/N | baixo / médio | referência solta e frase longe → frase ligada e junto do campo | `mjrp-designing-ui` / esta mede de novo |
| 10 | A, B, C | AH-11 | P2 | `.ak-notice.err` no cenário `invalid` | A 320 px a página transborda 9 px de lado no estado de texto inválido (nos outros cenários, 0) | A 320 px, o cenário `invalid` tem 0 px de transbordo lateral? S/N | baixo / baixo | 9 px de transbordo → 0 | `mjrp-designing-ui` |
| 11 | A, B, C | design-system § Celular · Medidas mínimas | P2 | `.rcp-cnt` em `build/app.css` (linha 165) | A contagem nova («30 de 24») tem 11 px também no celular; o piso do celular no design system é 12 px. (A linha da F103 no design system declara «mono 11 px» sem dizer o celular) | A 390, a contagem tem 12 px ou mais? S/N | baixo / baixo | 11 px → 12 px no celular | `mjrp-defining-design-systems` |
| 12 | A, C | CO-03 (e a descrição da rodada) | P2 | `textBody()` em `build/app.js` (linha 303); `info-arch.md`, RCS-13 | A descrição diz que o cartão «Como fica na tela de Mistura» vai «em cima, na B e no celular». A 390, na A e na C, ele fica **814 px abaixo** do campo do nome (só a B o põe em cima): no celular, quem digita o nome não vê o cartão mudar, e a descrição não bate com a tela | A 390, o cartão está onde a descrição diz, nas três opções? S/N | baixo / médio | descrição e tela divergem → uma só verdade (a tela ou o texto) | `mjrp-designing-ui` |
| 13 | A, B, C | AH-04 | P2 | `group()`, `tabPanel()` e `ingredientRow()` em `build/app.js` | Estrutura: hoje há 3 `fieldset` com legenda; nas opções, nenhum. Na A e na B os títulos pulam de `h1` para `h3` (o nome da receita é um `<b>`); na C não há título dentro da receita aberta (o painel da aba leva o nome da aba, o que serve). Depois de «Mudar os blocos» o foco cai no `body` | Os seis ingredientes têm um grupo com nome para o leitor de tela, e o foco vai para o título do construtor ao abri-lo? S/N | baixo / baixo | sem grupo nomeado, foco perdido → grupo nomeado, foco no destino | `mjrp-designing-ui` |
| 14 | A | DE-01 (nota: formulário, não tela de monitorar) | P2 | `.rcp-row.open`, opção A, 390 | No celular a A é mais comprida que hoje: 2.582 px (3,06 telas) contra 2.224 (2,64); a B, 2.464 (2,92). Só a C encurta (1.243 e 1.473 por aba). A 1280: A 1.063, hoje 1.051 | A 390, a receita aberta da opção A não passa da altura de hoje? S/N | médio / médio | 3,06 telas → no máximo as 2,64 de hoje | `mjrp-designing-ui` |
| 15 | B | DE-01 · DE-07 | P2 | `.rcp-builder` da opção B, cenário `builder-edit`, 1280 | Medidas: 3.169 px = **3,52 telas** a 1280 (hoje 2,26; A 2,64; C 1,99) e 4.652 px = 5,51 a 390; 37 linhas de faixa renderizadas, 0 na primeira janela (a prévia começa em 1.817 px); profundidade 2. Passa a referência de ~3 telas porque a lista de faixas desce para baixo dos blocos | A 1280, o construtor da opção B cabe em 3 telas com «Ver mais» fechado? S/N | médio / médio | 37 faixas empilhadas sob os blocos → por álbum, as faixas que entram e um «Ver mais» para o resto (DE-07), com o que foi pulado e o que ficou de fora contados no cabeçalho do álbum | `mjrp-designing-ui` |
| 16 | C | HI-05 | P2 | `tabs()`, `marks()`, `invalidNotice()` em `build/app.js`; cenário `invalid` | Um erro só aparece em 7 lugares em vermelho: a barra, o aviso, o selo «1 erro» na aba, outro «1 erro» 50 px abaixo no painel, a contagem, a borda do campo e a frase. O mesmo com a mudança: ponto na aba e «mudou · não salvo» logo abaixo | Com a aba aberta, «1 erro» aparece uma vez só entre a aba e o painel dela? S/N | baixo / baixo | a marca repetida na aba e no painel → uma vez (a aba avisa a que está fora da vista) | `mjrp-designing-ui` |
| 17 | C | IN-04 | P2 | ação `goto-error` em `build/app.js` (linha 522) | «Ir para o campo», a 1280, com a receita fechada: o campo pousa colado no pé da janela (855–900 de 900) e a frase «Passa do limite… tire 6» fica abaixo da dobra (captura `c-goto-error-1280.png`). Na A e na B pousa em 428 px | Depois de «Ir para o campo», o campo e a frase do erro estão inteiros na janela, a 1280 e a 390? S/N | baixo / médio | campo no pé, frase fora → campo e frase à vista | `mjrp-designing-ui` |
| 18 | C | CP-06 | P2 | o `keydown` das abas em `build/app.js` (linha 547) | As setas trocam a aba e o foco (medido); `Home` e `End` não fazem nada | `Home` e `End` levam à primeira e à última aba? S/N | baixo / baixo | só setas → setas, Home e End | `mjrp-designing-ui` |
| 19 | C (e o comparador) | CO-04 | P2 | `info-arch.md` § Medidas; `compare.html`, «a tela mais curta» | As medidas da C (0,55 / 1,47 telas; construtor 1,99 / 3,98) são só da aba «Ingredientes»; a aba «Texto e aparência» mede 0,72 / 1,75 (construtor 0,86 / 1,75). Continua a mais curta, mas o número compara uma aba com a página inteira das outras | A medida da C diz que é por aba e dá as duas? S/N | baixo / baixo | um número por opção → os dois da C, com o rótulo | `mjrp-designing-ui` |
| 20 | comparador | MP-01 | P2 | `.cols{overflow-x:auto}` e `.col{flex:none}` em `compare.html` (linhas 26–27) | A 1280, a visão que abre («A, B e C») mostra a A inteira, a B cortada (termina em 1.315 px) e a **C, a recomendada, começa em 1.333 px, fora da janela**, atrás de uma rolagem de lado sem aviso; a 1440 a C segue fora | A 1280, a visão «A, B e C» mostra as três, ou diz que há mais ao lado? S/N | baixo / médio | a recomendada fora da primeira vista → as três à vista ou o aviso de que continua | `mjrp-designing-ui` |

Herdado de hoje, fora da contagem (igual na «Referência»): campos, seletores e áreas de texto com 14 px no celular (o design system pede 16 px, para o Safari não dar zoom); selos `.ak-badge` com 10,5 px; a prévia do construtor sem «Ver mais» (lacuna escrita na rodada); no celular, o total da prévia fica ~1.360 px abaixo do bloco que se mexe na A e na C (a peça `.rcp-pvkeep` da B resolve isso e vale para a opção escolhida, consertado o achado 5).

Sem achado de cor por gosto: as três usam só os tokens do Painel (`--ak-*`) e a Syne. O rosa `#fca5a5` do motivo da trava tem papel declarado («o motivo de uma linha que não entrou»). MP-01 passa: um eixo com nome, três opções acabadas, a tela de hoje como âncora, a régua «Mexe / Mantém / Arrisca» no comparador. Sem pesquisa de referências: é ajuste de uma tela que existe.

## Decisões do MJRP
1. **Qual opção:** A, B ou C. A recomendação de quem desenhou (C) se sustenta nesta passada, consertados os achados 1, 2 e 6.
2. **Os nomes e textos novos** (sublinhado tracejado): «Ingredientes», «Texto e aparência», «N de 6 à vista», «mudou · não salvo», a guia «Como ler», o aviso da trava; e em especial **«Ingredientes · os blocos»** no construtor, onde o grupo guarda blocos e não os seis ingredientes (um conceito, dois nomes, IA-02).
3. **O aviso de texto fora do limite é novo** (RCS-11): hoje nada avisa antes de salvar. A rodada pede a palavra dele; o achado 2 é sobre como o aviso entra na página.

## O que está bom, manter
- **Os mesmos campos nas três:** medido nos cenários `code`, `ze`, `blocks` e `builder-new`, nas duas larguras: 36, 36, 37 e 45 controles, iguais aos de hoje, nada falta e nada sobra (na C, somadas as duas abas).
- **A separação responde ao pedido:** dois grupos com nome nas duas telas («Configurar» e o construtor), «aparência junto com texto», o bloco 7 dissolvido no grupo certo.
- **As abas da C têm a estrutura certa:** `tablist` com nome, `aria-selected`, `aria-controls` e `aria-labelledby` que existem, uma aba só na ordem do Tab, as setas trocam aba e foco, o Tab seguinte cai no primeiro controle do painel; a edição feita numa aba continua lá ao voltar; o ponto traz o texto «mudou, não salvo» para o leitor de tela; a aba escolhida difere por cor, peso do fio e posição (não só cor).
- **O foco depois de cada ação:** marcar um ingrediente mantém o foco na caixa (e a barra de espaço funciona), digitar mantém o cursor, «Pôr na lista, escondida» sem nome leva ao campo do nome nas três (na C, trocando a aba), «Ir para o nome» e «Ir para o campo» pousam no campo. Anel de foco laranja de 2 px em todo controle novo.
- **Contraste das peças novas, menos o achado 1:** aba não escolhida 7,3:1; «N de 6 à vista» 6,5:1; «mudou · não salvo» 14,8:1; «1 erro» 6,1:1; contagem 6,9:1; nome de ingrediente desligado 7,3:1; aviso da trava 10:1; a frase do limite 6,9:1.
- **Alvos:** todo alvo novo com 44 px ou mais no celular (abas 172 × 48, atalhos 44, a linha do ingrediente 44 a 77); nenhum transbordo lateral a 1280 e a 390.
- **Desligado não é travado:** o ingrediente desligado mantém o nome legível e só apaga «Começa em»; o travado tem borda tracejada, cadeado e motivo, com o aviso acima das linhas (CO-03).
- **A contagem entra só perto do limite** (a partir de 20 de 24, medido) e o campo diz quanto tirar.
- **A profundidade fica na referência:** linha que abre e abas são dois níveis de divulgação (DE-09), sem um terceiro.

## Próximos checks (a nova passada roda só estes)
1. Achado 1: o contraste do motivo da trava, medido nas três opções e nas duas larguras.
2. Achado 2: o deslocamento do campo ao cruzar o limite (0 px).
3. Achados 3, 4 e 5 só se a A ou a B seguirem; achado 6 se a C seguir.
4. Na opção escolhida: os P2 dela, a captura com os IDs do inventário (`design/wireframes/`, hoje sem nenhuma da F103) e o estado «lendo» e «a leitura falhou» conferidos contra a F92.

## Fora do cânone (candidatos)
Nada julgado fora do cânone.

## O que não foi visto
Safari, um celular de verdade e o toque; o leitor de tela falando (só a estrutura foi medida); o teclado de composição ao digitar (a página é redesenhada a cada tecla no protótipo); o comparador publicado. As capturas desta passada ficaram fora do repositório, em `/private/tmp/claude-501/-Users-maujrp-mjrp-projects-mjrp-the-album-blender/9eab664e-fcb6-4526-b01c-c280b2bcc4a3/scratchpad/f103-critique/out/` (com `probe.log` e `probe2.log`, as medidas).

## Reconferência · 2026-11-30 13:45

> Quem julgou: o mesmo agente separado da primeira passada. Rodou **só os checks** dos 6 P1 e dos P2 mexidos, nos quatro arquivos reconstruídos, a 1280 × 900 e a 390 × 844, mais uma varredura de regressão (transbordo, alvos, campos cortados, campos de cada opção) nos 12 cenários das três opções.

**Veredito: passa (P0: 0 · P1: 0 · P2: 8).** Os seis P1 fecharam. A recomendação da C segue de pé, agora sem ressalva de P1. Ficam as 3 decisões do MJRP (por isso `status: open`).

### Os 6 P1

| # | Opção | Check | Resultado | Medido |
|---|---|---|---|---|
| 1 | A, B, C | O motivo da trava mede 4,5:1 ou mais, a 1280 e a 390? | **S** | 10,42:1 na A e na B, 10,0:1 na C, nas duas larguras (era 4,24 e 4,27). A linha travada não apaga mais inteira (opacidade 1); o nome fica em `#a0a0a8` (7,3 a 7,6:1); a caixa e «Começa em» seguem desligados; borda tracejada, cadeado e motivo continuam (não é só cor) |
| 2 | A, B, C | Ao digitar o 25º caractere, o campo fica no mesmo lugar (0 px)? | **S** | 0 px no 25º, no 26º e ao apagar, nas três opções e nas duas larguras (era 78 e 147 px). Com a receita aberta nenhum aviso entra acima da lista e nenhum `role="alert"` dispara; o campo diz «Passa do limite… tire 1.» (`aria-live="polite"`), a barra diz «1 texto fora do limite», «Salvar» apaga. Fechada a receita, o aviso de cima aparece com «Ir para o campo», que pousa no campo |
| 3 | A | A 390, o título do grupo aparece inteiro abaixo da barra? | **S** | título em 137–159 px, barra até 113 px (era 95–117). A 1280: título em 95, barra até 95. No construtor da A, igual |
| 4 | B | A 1280, o nome em português e em inglês das seis receitas aparece inteiro? | **S** | os 24 campos de nome e selo das seis receitas: 446 px pedidos em 446 px úteis (era 276 em 216); no construtor 460 em 460; o selo inválido também inteiro |
| 5 | B | O total preso aparece inteiro abaixo da barra, a 1280 e a 390? | **S** | gruda a 104 px com a barra até 95 (1280) e a 122 px com a barra até 113 (390); era 76 e 104 |
| 6 | C | Na receita nova, antes de apertar o botão, a aba à vista diz que falta o nome e onde? | **S** | o selo «falta o nome» está na aba «Texto e aparência», à vista nas duas larguras, antes de qualquer tentativa (7,2:1); some ao digitar o nome; não aparece na receita com nome nem em «Mudar os blocos». Na A, o mesmo selo no atalho «Nesta receita» (à vista) e no cabeçalho do grupo |

### Os P2 mexidos

| # | Resultado | Medido |
|---|---|---|
| 9 | **parcial, segue P2** | o `aria-describedby` agora aponta para `builder-no-name`, que existe (nenhuma referência solta); mas a frase «Dê um nome à receita…» continua longe do campo: 194 px abaixo do nome na A e na C a 1280, 453 px na B e no celular (CP-04) |
| 11 | S | a contagem tem 12 px a 390 (11 px a 1280, como declarado) |
| 12 | S | a 390 o cartão fica acima dos campos nas três (313 px acima do nome); a 1280, ao lado na A e na C |
| 16 | S | na C, «1 erro» aparece uma vez só (na aba) |
| 17 | S (fechou junto com o 2) | na C a 1280, «Ir para o campo» pousa o campo em 647–691 px e a frase termina em 714 px, de 900 |
| 18 | S | `End` vai à última aba, `Home` à primeira, com a seleção; as setas seguem |
| 19 | S, com nota | `info-arch.md` § Medidas dá as duas abas da C em «Configurar» (0,55 / 1,47 e 0,72 / 1,75); no construtor ainda dá só a aba dos blocos (1,99 / 3,98; a outra mede 0,86 / 1,75) |
| 20 | S | a 1280 as três colunas cabem lado a lado (16–420, 438–842, 860–1.264 px); a 1440 também; a 390, uma embaixo da outra |

### P2 que seguem abertos (não mexidos)
7 (a barra conta receitas, os grupos contam grupos), 8 (a linha fechada sem marca: medido de novo, sem marca), 9 (a parte da distância), 10 (9 px de transbordo a 320 px no cenário `invalid`: medido de novo, 9 px), 13 (grupo com nome para os seis ingredientes; foco depois de «Mudar os blocos»), 14 (a A mais comprida que hoje no celular: 3,06 telas), 15 (o construtor da B com 3,52 telas a 1280).

### O que os consertos trouxeram

| # | Opção | ID | Sev | Âncora | Evidência | Check de aceite (S/N) | Esforço/Impacto | Antes → Depois | Skill dona |
|---|---|---|---|---|---|---|---|---|---|
| 21 | B | DE-01 (nota: formulário) | P2 | `.rcp-row.open`, opção B, 1280 | Com os idiomas um sobre o outro (o conserto do 4), a receita aberta da B passou de 1.002 para **1.261 px a 1280 (1,40 tela)**: mais comprida que hoje (1.051) e que a A (1.063). A descrição já diz («B 1,40»). A B perde a vantagem que tinha no computador | A 1280, a receita aberta da B não passa da altura de hoje? S/N | médio / médio | 1,40 tela → no máximo a 1,17 de hoje | `mjrp-designing-ui` |

Nada mais quebrou: 0 px de transbordo a 1280 e a 390 nos 12 cenários das três opções (e nas duas abas da C), nenhum alvo abaixo de 44 px no celular, nenhum campo cortado, os mesmos campos de hoje nas três (`code`, `ze`, `blocks`, `builder-new`), nenhum erro de página.

**Julgado depois, na seção seguinte** (quando esta parte foi escrita ainda não tinha sido): entre as duas passadas entrou **«Duplicar» (F104)** nas três opções (RCS-18, RCS-19: o botão em cada linha, a frase «Sem «Duplicar»…» na receita do Zé, o cenário «a cópia acabou de entrar»). Não estava na primeira passada nem no pedido de reconferência; pede a sua própria passada antes de ir ao MJRP como parte desta rodada. Uma coisa vista de passagem, sem julgar: com o botão a mais, o nome «Top Faixas Aclamadas no BestEverAlbums» passou a quebrar em duas linhas na lista a 1280.

Capturas e medidas desta reconferência: `/private/tmp/claude-501/-Users-maujrp-mjrp-projects-mjrp-the-album-blender/9eab664e-fcb6-4526-b01c-c280b2bcc4a3/scratchpad/f103-critique/out-recheck/` (`recheck.log`). Como antes: sem entrada no `docs/log.md`, sem commit.

## «Duplicar» na lista (F104) · julgado na mesma reconferência · 2026-11-30 13:50

> Objeto: o cenário `duplicated` das três opções (a lista é a mesma nas três; medido nas três), o botão apertado com mouse e com teclado a partir do cenário `list`, a 1280 × 900 e a 390 × 844 (e 320 para o refluxo); `info-arch.md` RCS-18, RCS-19, estado ^f103-list-duplicated; `design-system.md`, linha «Duplicar na linha de uma receita (F104)». A «Referência» não tem «Duplicar» (conferido). Quem julgou: o mesmo agente separado.

**Veredito desta parte: passa (P0: 0), com 1 P1 e 5 P2.** Somado ao resto: **P0: 0 · P1: 1 · P2: 13.**

| # | Opção | ID | Sev | Âncora | Evidência | Check de aceite (S/N) | Esforço/Impacto | Antes → Depois | Skill dona |
|---|---|---|---|---|---|---|---|---|---|
| 22 | A, B, C | IN-05 · IN-09 | **P1** | a ação `duplicate` e `rowHead()` em `build/app.js` (linhas 102–107, 370, 526) | Um toque cria uma receita, e a tela não tem como tirar só ela: nenhum «desfazer» na frase, na linha ou na barra (medido: nenhum controle). A única volta é «Descartar», que leva junto todas as outras mudanças não salvas (com uma edição pendente em outra receita: «3 mudanças não salvas», e «Descartar» volta tudo a 6 receitas). Depois de «Pôr no ar» a cópia fica para sempre, porque «Receita não se apaga: só se esconde». E o botão fica a 6 px de «Configurar», o mais usado da linha | Depois de «Duplicar», e antes de salvar, dá para tirar só a cópia, sem descartar as outras mudanças? S/N | médio / alto | o toque errado custa todas as mudanças ou uma receita para sempre → a cópia recém-nascida pode ser desfeita sozinha enquanto não foi salva | `mjrp-designing-ui` |
| 23 | A, B, C | CO-04 | P2 | `unsavedCount()` em `build/app.js` | Um «Duplicar» faz a barra dizer «**2** mudanças não salvas» (conta a receita nova e a ordem); a segunda cópia, 3; a terceira, 4. Soma-se ao achado 7 | Depois de um «Duplicar», a barra conta 1? S/N | baixo / médio | 1 ação = 2 mudanças → 1 ação = 1 | `mjrp-designing-ui` |
| 24 | A, B, C | IA-02 | P2 | `copyOf()` em `build/app.js` (linha 98) | Duplicar duas vezes a mesma receita dá duas linhas com o mesmo nome, «… (cópia)», os mesmos selos e o mesmo rótulo para o leitor de tela; só a posição as separa. A cópia de uma cópia vira «… (cópia) (cópia)» | Duas cópias da mesma receita nascem com nomes diferentes? S/N | baixo / médio | duas «(cópia)» iguais → cada cópia com o seu nome | `mjrp-designing-ui` |
| 25 | A, B, C | DE-02 | P2 | `.rcp-row-h` e `.rcp-acts`, lista a 1280 | Com o quarto botão, o nome de três receitas quebra em duas linhas a 1280 (hoje cabem em uma): a linha vai de 81 para 102 px e a lista de 525 para 588 px (+12%). A linha do Zé cresce para 103 px (244 no celular, era 204) por causa da frase fixa «Sem «Duplicar»…» | A 1280, os nomes das seis receitas cabem numa linha, como hoje? S/N | médio / médio | nome quebrado para caber um botão de uso raro → o nome inteiro numa linha | `mjrp-designing-ui` |
| 26 | A, B, C | IN-04 · IN-08 | P2 | `.rcp-said` em `listPage()` (linha 401) | A frase que diz onde a cópia nasceu e o passo seguinte («Ligue-a e salve…») fica embaixo da lista: a 390 nasce fora da janela (em 1.526 px numa janela de 844); a 1280 fica no pé (858 de 900). No celular quem enxerga só tem a linha marcada | A 390, a frase do passo seguinte aparece na janela depois de «Duplicar»? S/N | baixo / médio | o passo seguinte fora da vista → junto da linha que nasceu | `mjrp-designing-ui` |
| 27 | A, B, C | CO-05 | P2 | a frase de `duplicate()` (linha 105) e a linha da cópia | A cópia de uma receita «do código» nasce «de blocos» (outro motor: Popularidade no Spotify, do topo, pular 0, pegar 3). A tela só diz isso nas duas palavras «de blocos» da linha; a frase não diz que a cópia mudou de tipo nem que agora os blocos mandam | A frase (ou a linha) diz que a cópia de uma receita do código é uma receita de blocos? S/N | baixo / médio | a mudança de tipo calada → dita em palavras | `mjrp-designing-ui` |

### O que está bom, manter («Duplicar»)
- **A cópia se vê e se acha:** a linha nova nasce logo abaixo da original, marcada (fundo laranja suave, borda tracejada, «Escondida», selos «escondida» e «nova · não salva»: não é só cor), e a confirmação de salvar a lista em «Escondidas».
- **O foco:** vai ao «Configurar» da cópia, à vista e livre da barra do topo nas duas larguras (398 px a 1280, 655 px a 390), com o anel no teclado; um segundo Enter abre a cópia em vez de duplicar de novo. A frase está numa região `aria-live="polite"`.
- **Alvos e contraste:** «Duplicar» com 102 × 44 px no celular (102 × 36 a 1280), rótulo «Duplicar <nome>» para o leitor de tela; a frase do Zé 7,3:1 (12 px), o nome da cópia sobre o fundo marcado 6,1:1, «nova · não salva» 5,4:1, a frase de onde nasceu 7,6:1. Nenhum transbordo a 1280, 390 e 320.
- **A receita do Zé** não tem o botão e diz por quê, em vez de um botão apagado sem motivo.
- **O design system** tem a linha do padrão, e a tela a segue (contorno, ícone de cópia, antes de «Configurar», a marca da linha mexida).

### Decisões do MJRP (acréscimo à decisão 2)
Os textos novos de «Duplicar»: «Duplicar», «<nome> (cópia)», a frase «…nasceu escondida, logo abaixo da original, no Nº lugar. Ligue-a e salve…» e «Sem «Duplicar»: esta receita não cabe em blocos.».

Medidas e capturas: `/private/tmp/claude-501/-Users-maujrp-mjrp-projects-mjrp-the-album-blender/9eab664e-fcb6-4526-b01c-c280b2bcc4a3/scratchpad/f103-critique/out-dup/` (`dup.log`).
