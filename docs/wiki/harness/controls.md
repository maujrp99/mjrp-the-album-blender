---
title: "Controles: o padrão único dos elementos de UI"
aliases: [controls, controles, catálogo de controles, padrão de controles, elementos de UI, ui controls]
summary: o catálogo dos controles de tela que todo agente segue em todo site e app MJRP — linha reordenável, grupo recolhível, links de barra, botão de ícone, campos, checkbox, interruptor, segmentado, chips, abas de pasta, faixa de aviso e botões —, cada um com anatomia, tokens do Mauctus Glass, estados, teclado e a linha do Video Curator de onde veio
tags: [harness, design, ui, controles, kernel]
status: vivo
atualizado: 2026-12-11
---
<!-- kernel do MJRP Harness · versão 2026-12-12 · fonte 5963f9164 · cópia derivada: não edite aqui — edite no harness e rode `new_project.py --refresh-kernel` -->

## Definition

Esta página é o **padrão único de cada controle de tela** nos sites e apps do MJRP. Ela nasce do pedido dele em
2026-12-11, olhando as telas de Configurações do Video Curator e do Planner lado a lado: «precisamos ter um padrao só
para todos os sites de cada elemento aqui ... prefiro o padrao do VCC em todas». Por isso, cada controle vem do
**MAUCTUS Video Curator Center** (o VCC: a aba «Ordem» da Organização e as folhas de Filtros), com a **forma** do
**Mauctus Glass**, o design system de vidro da Mauctus, revisto no mesmo dia: o canto dos controles deixou a pílula e
segue o cartão.

Três fontes, cada uma com o seu papel:

- **O comportamento e a anatomia** vêm do código do VCC (`mjrp-video-ccenter/apps/vccenter/web/src/`, na `main`
  `49e538a`). Cada controle cita o arquivo e a linha.
- **A forma e os tokens** vêm do Mauctus Glass (`mjrp-mauctus-sites/docs/specs/mauctus-glass.md` e
  `docs/specs/design-system.md` § 5, *Border Radius*), com o canto que o MJRP decidiu em 2026-12-11: «prefiro 8px
  para os botoes e 4 px para etiquetas e precisamos aplicar isso across the board, no harness, nos pro site e no
  planner, no vcc». **O canto de controle é 8 px e o da etiqueta, 4 px.** O Mauctus Glass, no repositório dos sites,
  está sendo trocado de 10 para 8 px pelo próprio projeto; o Planner e o VCC também migram, cada um no seu deploy.
  Onde o CSS de um deles ainda tem outro canto num controle (pílula de 999 px, 10, 12 ou 14 px), **vale esta página**.
- **As regras** vêm do [[design-canon]] e ficam citadas, não reescritas: IN-16 (arrastar mostra para onde vai),
  IN-21 (todo arrasto tem a mesma ação por clique), AH-04 (tudo por teclado, foco visível), IN-03 (alvo de 44 px),
  IN-05 (destrutivo com desfazer ou confirmação), AH-01 (contraste), AH-02 (cor nunca sozinha) e CP-06 (convenção de
  plataforma antes de invenção). O CP-10 (os controles vêm desta página) é a linha do cânone que manda segui-la.

**Quem segue.** Todo agente que desenha, constrói ou julga uma tela: a `mjrp-designing-ui` desenha com estes
controles, a `mjrp-implementing-tasks` os constrói e a `mjrp-critiquing-ux-ui` aponta o controle que diverge. Um
projeto com outro design system (não o Mauctus Glass) mantém a anatomia, os estados e o teclado daqui e põe no lugar
os tokens dele, declarados no próprio `docs/specs/design-system.md`; o que não troca é a regra da forma: **nenhum
controle inventa o próprio canto ou a própria forma**.

## A base comum

Valores do Mauctus Glass que todos os controles usam. Um controle abaixo só repete o que muda.

| O quê | Valor | De onde |
|---|---|---|
| Canto de controle | `--radius-control` 8 px: botão, botão de ícone, campo (input, textarea, select), chip de filtro, segmentado | decisão do MJRP, 2026-12-11 («prefiro 8px para os botoes») |
| Canto concêntrico | dentro de um contêiner com borda, o controle segue o canto dele menos cerca de 6 px, nunca abaixo de 8 px (linha ou cartão de 14 → 8) | Glass § Spacing, com o mínimo da decisão de 2026-12-11 |
| Pílula | `--radius-full` só em avatar e selo de contagem (seguem redondos) | Glass; site § 5; decisão de 2026-12-11 |
| Canto de etiqueta | 4 px | decisão do MJRP, 2026-12-11 («4 px para etiquetas») |
| Exceção: seletor de projeto | 10 px no gatilho do seletor de projeto e no menu que ele abre, no cabeçalho do Control Center 2.0 (o app no Claude, `apps/harness-ccenter/`); os botões e as etiquetas da mesma tela seguem 8 e 4 px. Não é desvio: o juiz não a reprova | decisão do MJRP, 2026-12-12 («prefiro neste caso com 10px, como exceção»), UAT-699 |
| Borda | `--line` (branco a 20%) nos controles neutros; `--line2` (prata a 60%) no botão secundário | Glass § Color Palette |
| Preenchimento | `--panel2` / card (branco a 6%) em campo, chip e linha; ligado de filtro em prata (`--acc`) com texto marinho (`--accInk`, 8,52:1) | Glass § Color Palette; § Regras de interação |
| Selecionado | sem borda, sem anel: fundo branco a 14% (linha, card) ou prata (chip, segmentado) | Glass, «Selecionado sem borda» (MJRP, 2026-12-09 07:14) |
| Aberto | fundo branco a 14% e ícone branco; nunca prata | Glass, «Aberto nunca é prata» (2026-12-09 07:35) |
| Foco | contorno de 2 px só em `:focus-visible`: branco com 2 px de folga no vidro, por dentro (`outline-offset` negativo) onde a borda corta, `wine` no papel; nunca `outline: none` sem substituto | Glass, «Foco só no teclado»; AH-04 (tudo por teclado, foco visível) |
| Alvo | 44 px; 36 px só onde a linha não cabe; ícone pequeno ganha o alvo por fora (`::after` com `inset: -4px` no botão de ícone de 36 px, `-8px` em alvo menor) | Glass § Spacing; IN-03 (alvo de 44 px) |
| Desabilitado | opacidade 0,3 a 0,45 e `cursor: not-allowed`; a razão em `title` ou no texto quando não é óbvia | VCC `styles.css:582`, `:589`, `:671` |
| Em andamento | o botão gira (anel de 14 px, 0,8 s; 2,4 s com reduced-motion), troca o verbo pelo gerúndio e fica desligado | Glass, «Em andamento»; VCC `styles.css:743-750` |
| Movimento | transições de 140 ms; nenhuma com `prefers-reduced-motion` | Glass § Spacing; VCC `OrderTab.tsx:41` |
| Texto | Manrope 600 14 px nos controles, 16 px nos campos (o iPhone não amplia); contagens em JetBrains Mono 600 11 a 12 px | Glass § Typography |

## Os controles

Cada controle traz: **anatomia**, **tokens**, **estados**, **teclado** e **fonte** (o arquivo e a linha no VCC; o
caminho é relativo a `mjrp-video-ccenter/apps/vccenter/web/src/`).

### Linha reordenável

A linha de uma lista que o usuário ordena (a aba «Ordem»).

- **Anatomia**, da esquerda para a direita: alça **⋮⋮** (44 × 44, a única área que arrasta) · **número da posição**
  (JetBrains Mono 600 12 px, `--soft`, 22 px alinhado à direita) · **título** (Manrope 700 14 px) com a **linha de
  meta** embaixo (12 px, `--soft`: «3 playlists») · **↑** · **↓** · **…** (menu «Mover para…»). Setas ↑ ↓, nunca ▲ ▼.
- **Tokens**: a linha é um cartão de `--panel2` com borda `--line` e canto 14 px; 6 px entre linhas; os três botões
  são o botão de ícone (abaixo), canto 8; o menu «…» é um balão (#1F2C44 sólido, canto 14, itens de 44 px com
  canto 8).
- **Estados**: *hover* do botão como o botão de ícone · *levantado* (arrastando): a linha fica a 40% com borda
  tracejada prata, e uma sobreposição com sombra segue o cursor ou o dedo · *destino*: os vizinhos abrem espaço ·
  *na ponta*: ↑ desabilitado na primeira linha, ↓ na última, e o menu desabilita «Para o topo» e «Para o fim» do mesmo
  jeito · *salvando*: a barra diz «Salvando…» com o anel · *salvo*: «✓ Ordem salva às HH:MM» e o aviso com Desfazer ·
  *falhou*: a ordem volta ao que era e um alerta diz o que fazer.
- **Teclado**: Tab passa pela alça, ↑, ↓ e …; na alça, Espaço pega, as setas movem, Espaço solta e Esc desfaz; o menu
  é `role="menu"` com `aria-haspopup`. O mouse só arrasta depois de 4 px; o toque, depois de segurar 150 ms na alça,
  sem rolar a página. Cada mudança salva na hora, com Desfazer no aviso (IN-05, destrutivo com desfazer).
- **Regras**: IN-16 (arrastar mostra para onde vai) e IN-21 (a mesma ação por clique: ↑ ↓ e «…»).
- **Outras ações do item** (renomear, excluir, compartilhar) não entram como mais ícones na linha de ordem: ficam no
  «…» do item na lista onde ele se edita (VCC `Organization.tsx:373-385`, `.cl .more` em `styles.css:940`).
  **Exceção, lista de edição curta** (decisão do MJRP em 2026-12-11 20:13, «2. sua recomendação», sobre as
  Configurações › Temas do Planner): quando a lista existe para editar o item e ele tem até 3 ações, elas ficam como
  botões de ícone na linha, antes de ↑ ↓ e separadas delas por um fio, Excluir por último; Compartilhado fica ligado
  em prata com o número de pessoas no selo. Com mais de 3 ações, voltam ao «…».
- **Fonte**: `OrderTab.tsx:64-123` (a linha), `:143-147` (os sensores do arrasto), `:270-282` (a sobreposição no
  `body`); `styles.css:572-589`, `:619-626`. Glass, «Arrastar com alternativa» e «Arrastar para ordenar».

### Grupo aninhado e recolhível

Um grupo (uma classificação) que abre e recolhe, com a sua lista dentro.

- **Anatomia**: seta **▸ / ▾** (botão de 44 px, prata) · título do grupo (Lora 700 16 px) · linha de contagem embaixo
  («12 playlists · 340 vídeos»; recolhido, «3 de 12 marcadas» quando há seleção) · «⋯» das ações do grupo, à direita.
  Na lista reordenável, a linha do grupo é a própria linha reordenável e os filhos entram recuados 28 px.
- **Tokens**: o grupo é um cartão (`--card`, borda `--edge`, canto 14); a seta é prata (`--silver`) com canto 8; a
  seta gira 90° em 140 ms.
- **Estados**: aberto · recolhido · com busca ativa, todo grupo abre · o aberto fica na sessão (`sessionStorage`), não
  no endereço.
- **Teclado**: a seta é um `button` com `aria-expanded` e `aria-label` «Abrir ‹nome›» / «Recolher ‹nome›»; Enter e
  Espaço alternam. A seta é separada do checkbox do título, quando há um.
- **Regras**: DE-09 (os níveis de uma estrutura aninhada: no máximo 2 de divulgação sem declaração).
- **Fonte**: `Organization.tsx:354-370`, `styles.css:933-942`; na ordem, `OrderTab.tsx:88-95`, `:204-224` e
  `styles.css:575`. Glass, «Abrir e recolher por grupo».

### Links da barra da lista

A linha logo acima da lista: o estado à esquerda e as ações da lista inteira à direita.

- **Anatomia**: o status («Salvando…», «✓ Ordem salva às 20:41 · vale para a Biblioteca e a faceta») ocupa o espaço
  livre; à direita, links de texto: **Abrir todas · Recolher todas · Voltar à ordem padrão…**. As reticências dizem
  que abre uma confirmação.
- **Tokens**: botão sem caixa, Manrope 700 13 px, sublinhado, alvo de 44 px de altura, 6 px de padding; 10 px entre
  eles.
- **Estados**: um só link alterna quando a lista é curta («Recolher todas» quando tudo está aberto, `Organization.tsx:344`);
  na ordem, os três ficam sempre. «Voltar à ordem padrão…» abre o diálogo de confirmação (título em pergunta, o
  efeito em uma ou duas frases, Cancelar com o foco e o verbo).
- **Teclado**: `button`, na ordem do Tab; o status é `role="status"` com `aria-live="polite"`.
- **Fonte**: `OrderTab.tsx:235-254` (a barra), `:284-310` (o diálogo); `styles.css:506`, `:584-585`.

### Botão de ícone

O botão quadrado de um só ícone: ↑ ↓ «…», Compartilhar, Renomear, Excluir, Fechar, e os ícones da tela (Buscar,
Ordenar, Filtros, Selecionar).

- **Ícone**: da família Lucide, traço 1,75, 16 px, na cor do texto; o nome de cada ação está no mapa do
  `mjrp-mauctus-sites/docs/specs/design-system.md` § 7, *Ícones de ação* (aprovado pelo MJRP em 2026-12-11 20:13,
  «1. sim, 1,75»). Nunca emoji ou caractere de texto (✎ ▲ ▼ 🗑 ✕ × ⋯ ＋ ▸): os símbolos das linhas acima são o nome
  da ação, não o desenho.
- **Anatomia**: caixa de 36 × 36 com o ícone no centro e alvo de toque de 44 por fora (`::after`); sempre com
  `aria-label` que diz a ação e o objeto («Subir Agent Building») e a dica com o mesmo texto (400 ms de mouse
  parado, na hora com o foco do teclado, nunca no toque). Selo de contagem opcional no canto (−5 / −5 px).
- **Tokens**: borda `--line2`, fundo transparente, canto `--radius-control` 8 (também dentro de uma linha de 14). Os
  ícones da tela, no cabeçalho (caixa de 44 e ícone de 20): borda branca a 40%, fundo marinho a 40%; ligado em prata com o ícone marinho; o selo é
  `--warn` com o número marinho, em pílula (selo de contagem).
- **Estados**: hover borda branca · ligado prata · aberto fundo branco a 14% · desabilitado 0,3 · na ponta (↑ na
  primeira linha, ↓ na última) desabilitado · em andamento o anel no lugar do ícone.
- **Teclado**: `button`; Enter e Espaço; foco branco de 2 px.
- **Nota**: o Glass ainda chama o do cabeçalho de «Ícone redondo com selo»; desde 2026-12-11 17:23 todo botão de
  ícone com borda segue `--radius-control`, e o código do VCC (`.ib`, 50%) migra no próximo deploy.
- **Fonte**: `OrderTab.tsx:97-110`, `styles.css:581-583` (o da linha); `styles.css:774-780` (o da tela);
  protótipo `mjrp-mauctus-sites/design/prototypes/mauctus-icons-v1.html`.

### Campo de texto

- **Anatomia**: rótulo visível em cima (Manrope 700 13 px), o campo, e a ajuda ou o erro embaixo (12 px). O
  placeholder só dá exemplo, nunca substitui o rótulo.
- **Tokens**: fundo `--panel2` (branco a 6%; 8% no campo de busca), borda `--line`, canto `--radius-control` 8,
  altura mínima 44, padding 10 / 12, Manrope 16 px. No papel: fundo branco, texto `navy`, borda `navy` a 30%.
- **Estados**: vazio com placeholder em `--soft` · foco com o contorno branco · erro: `aria-invalid`, a mensagem
  embaixo em #F2A7A7 com o que fazer, nunca só a cor (AH-02, cor nunca sozinha) · desabilitado.
- **Teclado**: Enter envia o formulário de um campo («Novo tema» + Adicionar); Esc cancela a edição em linha.
- **Fonte**: `OrgEdit.tsx:86-89`, `styles.css:375-384`, `:395` (no papel), `.in` em `styles.css` (a busca,
  `Organization.tsx:255-263`).

### Área de texto

- **Anatomia**: como o campo de texto, com `rows` declarado (3 a 4) e a ajuda embaixo dizendo o que escrever.
- **Tokens**: os do campo de texto; a altura cresce com `rows`, o canto continua 8.
- **Estados e teclado**: os do campo; Enter quebra a linha, não envia.
- **Fonte**: `OrgEdit.tsx:90-94`, `VideoAdmin.tsx:54`; `styles.css:377-379`.

### Seletor (select)

- **Anatomia**: rótulo em cima e o seletor nativo do sistema, com a caixa no estilo do campo; a lista que abre é a do
  sistema (CP-06, convenção de plataforma). Como filtro numa barra, o seletor usa a caixa do chip de filtro.
- **Tokens**: os do campo de texto; as opções da lista em texto escuro (`option { color: #111 }`), porque a lista do
  sistema é clara.
- **Estados**: os do campo; `required` quando não tem vazio.
- **Teclado**: o do sistema (setas, digitar a inicial, Enter).
- **Fonte**: `OrgEdit.tsx:95-100`, `styles.css:377-381`; como filtro, `styles.css:463`, `:526`.

### Checkbox

Estilizado, nunca com a cara nativa do sistema.

- **Anatomia**: caixa de 18 px ao lado do rótulo, no topo da primeira linha; a linha inteira é o alvo de 44 px.
- **Tokens**: `appearance: none`; canto 6 px; borda 1,5 px prata a 75%; vazio branco a 6%; marcado com degradê
  branco → prata e o ✓ marinho; parcial com um traço marinho; nunca `wine`.
- **Estados**: hover borda branca e fundo a 12% · marcado · parcial (`indeterminate`) · foco branco de 2 px · desabilitado a 35%.
- **Teclado**: `input type="checkbox"`; Espaço marca.
- **Fonte**: `styles.css:654-672`. Glass, «Checkbox de vidro» (v27, aprovado em 2026-12-07 21:53).

### Interruptor (toggle)

Liga e desliga uma opção que vale na hora, sem «Aplicar».

- **Anatomia**: linha de 52 px com o nome à esquerda (e a explicação curta embaixo, 12 px, `--soft`) e o interruptor
  à direita.
- **Tokens**: trilho de 50 × 30, branco a 22% desligado e `--ok` ligado; o botão branco de 24 px corre 20 px em 140 ms.
  O trilho é pílula por convenção de plataforma (CP-06): é a terceira exceção ao `--radius-full`, ao lado de avatar e
  selo (decidido pelo agente, revisável pelo MJRP).
- **Estados**: desligado · ligado · foco branco de 2 px · desabilitado a 0,55.
- **Teclado**: `button` com `role="switch"` e `aria-checked`; Espaço e Enter alternam. O `.tog` do VCC usa
  `aria-pressed`, que o leitor anuncia como botão alternável: o certo é o do kit do admin
  (`admin-kit/ui/components/bits.tsx:18`), e o `.tog` migra junto com o canto.
- **Fonte**: `Facets.tsx:172-180`, `styles.css:869-874`. Glass, «Folha que sobe do rodapé» (interruptores).

### Segmentado

Escolhe uma entre 2 a 4 opções que recortam a mesma lista («Professional · Personal»).

- **Anatomia**: um trilho com os botões lado a lado; um ligado por vez; contagem opcional ao lado do rótulo.
- **Tokens**: trilho `--card` com borda `--edge`, padding 3 px, canto `--radius-control` 8; botões de 38 px, Manrope
  600 14 px, canto 8 (o mínimo concêntrico); ligado prata com texto marinho (8,52:1); desligado branco a 80%.
- **Estados**: ligado · desligado · hover texto branco · foco branco de 2 px · rola na horizontal com a ponta esmaecida
  quando não cabe.
- **Teclado**: `role="group"` com `aria-label`; cada opção é `button` com `aria-pressed`; Tab passa por elas.
- **Fonte**: `Facets.tsx:146-154`, `styles.css:866-868`; Planner `web/src/ui/planner/planner.css:139-141` (o
  trilho e o botão de dentro, antes da troca para 8). Glass, «Segmentado».

### Chip de filtro

Liga e desliga um valor de filtro; vários podem ficar ligados.

- **Anatomia**: rótulo e a contagem do valor (JetBrains Mono 11 px, a 75%), 5 px depois; na linha «Filtrando», cada
  chip ligado com ✕, e «Limpar tudo» com dois ou mais.
- **Tokens**: 36 px (44 no iPhone), padding 0 14, borda `--edge`, fundo `--card`, Manrope 600 14 px, canto
  `--radius-control` 8; ligado em prata com texto marinho.
- **Estados**: desligado · ligado · com zero e desligado, desabilitado (0,4): o chip não some, diz que não há o que
  filtrar · foco branco.
- **Teclado**: `button` com `aria-pressed`; o chip da linha «Filtrando» tem `aria-label` «Tirar o filtro ‹valor›».
- **Nota**: o código do VCC liga o chip em branco (`styles.css:830`); o Glass diz prata e vale o Glass.
- **Fonte**: `Facets.tsx:125-140`, `:246-260`; `styles.css:829-832`. Glass, «Aba é navegação, filtro é chip» e «Linha
  Filtrando».

### Chip de etiqueta

Mostra um atributo, não filtra («✓ transcrito», «◷ na fila»).

- **Anatomia**: texto curto com o ícone de estado na frente, nunca só a cor.
- **Tokens**: Manrope 600 12 px, padding 3 / 8, fundo `--panel2`, borda `--line`; cor de estado (`--ok`, `--warn`) no
  texto. **Canto 4 px**, decisão do MJRP de 2026-12-11 («4 px para etiquetas»).
- **Estados**: só leitura; não tem hover nem foco.
- **Fonte**: `Study.tsx:645`, `styles.css:191-194`.

### Abas de pasta com contagem

Trocam o que a tela mostra (navegação). Filtro nunca é aba.

- **Anatomia**: fila de abas sobre o painel; a ativa e o painel são um contorno só; cada aba com o rótulo e o selo de
  contagem; dentro da pasta, um 2º nível sublinhado.
- **Tokens**: ativa 44 px, branco 700, canto de cima 14 com curva côncava de 14 no filete; atrás 40 px, branco a 6%
  que some para baixo, texto a 80% (600); 4 px entre abas; selo de 20 px em pílula, branco a 14% (10% atrás),
  JetBrains Mono 600 11 px. Pasta da tela: 52 px, Lora 600 16 px. 2º nível: Manrope 600 15 px, a escolhida branca com
  sublinhado de 3 px.
- **Estados**: ativa · atrás · hover branco a 10% · fila que transborda esmaece a ponta e rola · no iPhone, rótulo curto
  com o nome inteiro no `aria-label`.
- **Teclado**: `role="tablist"`; ← → trocam e ativam, dando a volta; Home e End; uma só parada de Tab; a aba vai no
  endereço.
- **Fonte**: `FolderTabs.tsx:40-56` (o teclado), `:221-248` (a fila e o selo); `styles.css:685-706`, `:801-806`
  (a pasta da tela), `:808-815` (o 2º nível); `UnderTabs.tsx:33-58`. Glass, «Aba de pasta» (v29), «Pasta da tela»
  (v31), «Selo de contador», «2º nível sublinhado».

### Faixa de aviso

Diz algo que espera ação e leva até ela; a faixa inteira é o botão.

- **Anatomia**: ◷ e o fato em negrito `--warn` («3 mudanças esperando o YouTube»), o detalhe em uma frase, e a ação
  curta à direita («Ver»).
- **Tokens**: altura mínima 48, padding 8 / 8 / 8 / 14, borda `--warn`, fundo amarelo a 12%, texto branco; a faixa é um
  botão e leva `--radius-control` 8; a ação «Ver» dentro dela, em `--warn` com texto marinho e 36 px, também 8.
- **Estados**: aparece só quando há o que fazer e some quando o filtro que ela liga já está ligado · foco branco de 2 px.
- **Teclado**: um `button`; Enter liga o filtro que mostra os itens.
- **Fonte**: `Organization.tsx:209-230`, `App.tsx:525`; `styles.css:796-800`. Glass, «Faixa de aviso clicável».

### Botão principal e secundário

- **Anatomia**: verbo com o resultado («Adicionar», «Voltar à ordem padrão», «Gerar 8»); um só principal por área.
- **Tokens**: altura mínima 40 (44 no toque e nos diálogos), padding 9 / 16, Manrope 600 14 px, canto
  `--radius-control` 8. **Principal**: fundo prata, texto marinho, borda prata. **Secundário**: transparente, borda
  `--line2`. **Fantasma**: sem borda, borda `--line2` no hover. **Perigo**: borda e texto #F2A7A7; no diálogo, fundo
  #F2A7A7 e texto vinho escuro.
- **Estados**: hover · foco branco de 2 px · desabilitado 0,45 · em andamento (anel, gerúndio, desligado).
- **Teclado**: `button`; num diálogo, Cancelar recebe o foco e Esc fecha.
- **Fonte**: `styles.css:62-68`, `:183`, `:385`, `:390-391`, `:485-486`; `OrderTab.tsx:292-306`.

## Ícones

O padrão de ícone de todo site e app MJRP (MJRP, 2026-12-11: «Aplique o seguinte para o harness para a iconizacao»;
protótipo aprovado «Ícones Mauctus v1», <https://claude.ai/artifact/LMcCEVrkYVWVV1GdBczSWB>). O botão que carrega o
ícone está em *Botão de ícone*, acima; aqui estão a família, os tamanhos, o nome de cada ação e o que não se faz.

### Regras

- **Família única: Lucide** (licença ISC), a fonte única do nome e do desenho. Traço **1,75** na grade de 24, pontas e
  cantos redondos, sem preenchimento, na cor do texto; **1,5** a partir de 24 px.
- **Tamanhos**: **16** (botão de linha, ícone dentro do texto) · **18** (cabeçalho, o ⓘ) · **20** (navegação) · **24**
  (estado vazio, destaque).
- **Botão de ícone**: caixa de 36 px, canto de 8 px, alvo de toque de 44 px por fora (`::after` com `inset: -4px`).
  `aria-label` com verbo e objeto («Excluir o tema Saúde», nunca só «Excluir»); a dica com o mesmo texto, depois de
  400 ms de mouse parado, na hora com o foco do teclado, nunca no toque.
- **O estado vem do botão, não do ícone**: ligado = fundo prata com o ícone marinho · aberto = branco a 14% ·
  desabilitado = 30% de opacidade. Excluir fica neutro na linha; o vermelho só aparece na confirmação. Carregando = o
  `loader-circle` girando no lugar do ícone, com «Salvando…» para o leitor de tela (sem giro com
  `prefers-reduced-motion`).
- **Ícone sozinho só para ação do mapa abaixo**; a ação principal ou rara leva ícone e palavra.
- **Entrega**: app com npm usa `lucide-react` ou `lucide`; site estático ou de Apps Script usa um sprite SVG local
  gerado do mesmo mapa. O ícone ilustrado de conteúdo (as seções e estágios do Jardim) fica como está: é desenho de
  conteúdo, não ação.

### Mapa das ações

Nome na Lucide · nome em português · exemplo de `aria-label`.

| Grupo | Lucide | Ação | `aria-label` de exemplo |
|---|---|---|---|
| Ações do item | `share-2` | Compartilhar | Compartilhar o tema Saúde |
| | `trash-2` | Excluir | Excluir o tema Saúde |
| | `pencil` | Editar, Renomear | Renomear Saúde |
| | `copy` | Copiar | Copiar o link |
| | `link` | Link | Copiar o link do tema |
| | `star` | Destacar | Destacar na Home |
| | `users` | Pessoas com acesso | Ver quem tem acesso |
| | `download` | Baixar | Baixar o CSV |
| | `upload` | Enviar | Enviar arquivo |
| | `external-link` | Abrir fora | Abrir no YouTube |
| Ordem e estrutura | `arrow-up` | Subir | Subir Saúde |
| | `arrow-down` | Descer | Descer Saúde |
| | `grip-vertical` | Alça de arrastar | Arrastar Saúde |
| | `ellipsis` | Mais ações | Mais ações de Saúde |
| | `chevron-right` | Abrir grupo | Abrir Agent Building |
| | `chevron-down` | Recolher grupo | Recolher Agent Building |
| | `chevron-left` | Voltar | Voltar para Temas |
| | `menu` | Menu | Abrir o menu |
| Tela e lista | `plus` | Adicionar | Adicionar tema |
| | `search` | Buscar | Buscar vídeos |
| | `sliders-horizontal` | Filtros | Filtros, 2 ligados |
| | `arrow-up-down` | Ordenar | Ordenar a lista |
| | `square-check` | Selecionar | Selecionar vários |
| | `settings` | Configurações | Abrir Configurações |
| | `refresh-cw` | Atualizar | Atualizar a lista |
| | `eye` | Mostrar | Mostrar senha |
| | `eye-off` | Ocultar | Ocultar da lista |
| Diálogo e estado | `x` | Fechar, Cancelar | Fechar Configurações |
| | `check` | Confirmar, Salvar | Salvar o nome |
| | `undo-2` | Desfazer | Desfazer a exclusão |
| | `info` | Informação | Sobre esta tela |
| | `lock` | Bloqueado | Só o dono edita |
| | `circle-check` | Sucesso | Ordem salva |
| | `triangle-alert` | Aviso | Pendente |
| | `circle-alert` | Erro | Não salvou |
| | `loader-circle` | Carregando | Salvando… |

### Faça e não faça

- **Faça**: o mesmo ícone para a mesma ação em todas as telas; a cor do texto; o estado no botão; ícone e palavra na
  ação principal ou rara; verbo e objeto no `aria-label`.
- **Não faça**: emoji ou caractere de texto como ação (✎ ▲ ▼ 🗑 ✕ × › ✓ → ▾ 🔒 ⋯ ＋); dois ícones diferentes para a mesma
  ação em telas diferentes; ícone sem `aria-label`, ou com o `title` como única dica; excluir em vermelho na linha;
  **texto gerado por IA que escreve ícone ou emoji** (regra que já vale no Jardim).
- **Quem cobra**: a `mjrp-critiquing-ux-ui` na verificação de controles (CP-10, os controles vêm desta página) e a
  `mjrp-designing-ui` ao desenhar. Controle que usa ícone fora do mapa é *candidato* (com a fonte), não forma nova.

## Onde o Planner difere, e o que vale

| Ponto | Planner (`mjrp-mauctus-planner/web/src/ui/planner/settings-sheet.ts`) | Vale (o VCC) |
|---|---|---|
| Mover | ▲ ▼ (`:44-45`), sem arrastar | ⋮⋮ que arrasta + ↑ ↓ + «…» (IN-16, IN-21) |
| Editar e excluir | ✎ e 🗑 na própria linha (`:42-43`) | no «…» do item, na lista onde ele se edita |
| Renomear | o título vira campo na linha, ✓ e ✕ (`:21-28`) | o diálogo de edição (`OrgEdit.tsx`) |
| Compartilhar | chip `aria-pressed` dentro da linha (`:41`) | ação no «…»; o estado na linha de meta |
| Novo item | campo «Novo tema» + Adicionar embaixo da lista (`:58-59`) | igual: campo com rótulo visível e o botão principal ao lado, Enter envia |
| Canto | `--radius-control` 10 px | 8 px, decisão do MJRP de 2026-12-11; o Planner migra |

## History

- **2026-12-12 07:39** · *A base comum* ganha a exceção do seletor de projeto: 10 px no gatilho e no menu do Control Center 2.0, pedida pelo MJRP olhando o seletor novo («prefiro neste caso com 10px, como exceção»; UAT-699). Os demais controles seguem 8 px e as etiquetas 4 px.
- **2026-12-11 20:15** · Nasce a seção *Ícones*: família Lucide, traço 1,75, tamanhos 16 · 18 · 20 · 24, botão de 36 com alvo de 44 e canto de 8, dica depois de 400 ms, o mapa das ações e o faça e não faça. O MJRP aprovou o protótipo «Ícones Mauctus v1» (<https://claude.ai/artifact/LMcCEVrkYVWVV1GdBczSWB>) e mandou aplicar no harness: «Aplique o seguinte para o harness para a iconizacao». O *Botão de ícone* passa da caixa de 44 para 36 com alvo de 44 por fora.
- **2026-12-11 20:13** · *Botão de ícone* ganha a família (Lucide, traço 1,75, 16 px), a caixa de 36 com alvo de 44
  e a dica; a linha reordenável ganha a exceção da lista de edição curta. Pedido do MJRP olhando as Configurações do
  Planner («o compartilhar deveria ser um icone, assim com a lixeira»); traço e opção aprovados às 20:13.
- **2026-12-11 17:51** · Criada a pedido do MJRP, que olhou as telas de Configurações do Video Curator e do Planner e
  disse «precisamos ter um padrao só para todos os sites de cada elemento aqui ... prefiro o padrao do VCC em todas»;
  perguntado o que faltava ao harness para os agentes seguirem os elementos de UI do VCC, «pode fazer». Fontes: o
  código do VCC (`main` `49e538a`) e o Mauctus Glass revisto às 17:23. No mesmo dia o MJRP fixou o canto: «prefiro 8px
  para os botoes e 4 px para etiquetas e precisamos aplicar isso across the board, no harness, nos pro site e no
  planner, no vcc» — controle 8 px, etiqueta 4 px, avatar e selo de contagem redondos; o Glass, nos sites, está sendo
  trocado de 10 para 8 px pelo próprio projeto. Decidido pelo agente, revisável por ele: o trilho do interruptor em
  pílula. O cânone ganha o CP-10 (os controles vêm desta página) e a página
  entra no kernel, porque o CP-10 a cita e página citada que não chega ao filho é ponteiro quebrado.

## Related

[[design-canon]] · visual-foundations · [[design-round]] · [[palette-library]] · `mjrp-designing-ui` ·
`mjrp-critiquing-ux-ui` · `mjrp-implementing-tasks` · `mjrp-defining-design-systems`
