---
type: ux-audit
feature: F103
subject: "F103 · reconferência visual independente: a tela de uma receita em duas abas, «Ingredientes» e «Texto e aparência» (ramo claude/f103-recipe-screen-tabs no commit fcd524b × design/proposals/f103-recipe-screen/option-c-tabs.html)"
date: "2026-11-30 15:29"
moment: delivery
judged: "segunda passada: build local do commit fcd524b (árvore limpa, com a main juntada: F104, F105, 14 cores e 11 ícones; vite build feito pelo juiz, pela fila da máquina) × o protótipo C aberto do arquivo, pt-BR, tema escuro, Chromium e WebKit, 1280 × 900 e 390 × 844, administrador de prova (registro substituto, sem senha), banco substituto em memória; os mesmos estados da primeira passada, mais a grade de cores e ícones da aba «Texto e aparência». Primeira passada: árvore de trabalho sobre 00d397b, 14:59"
who_judged: separate-agent
verdict: pass
p0: 0
p1: 0
p2: 7
human_decisions: 0
duration_s: 660
status: closed
---

# Reconferência visual independente · F103 · a tela de uma receita em duas abas (opção C)

**Veredito da segunda passada (commit fcd524b, 15:29): passa (pass), 0 P0 · 0 P1 · 7 P2.** Os dois P1 da primeira passada fecharam, medidos. Fora da F103, um defeito que veio da `main` apareceu ao usar a tela: o ícone novo «tesoura» não tem nome no dicionário (abaixo, «Defeito fora da F103»).

## Reconferência (segunda passada, 2026-11-30 15:29, commit fcd524b)

O juiz refez o build pela fila (`f103-judge`) e rodou de novo a mesma prova: `reports/evidence/F103/recheck/judge.mjs`, 12 de 12 verificações de uso passam (`judge-run.txt`), fatos em `judge-facts.json` e `judge-proof.txt` (os da primeira passada ficaram em `judge-facts-pass1.json`, `judge-proof-pass1.txt`, `judge-run-pass1.txt`). Os pares em `pair-*.jpg` e `pairs-*-tabs.jpg` agora mostram o produto deste commit. Duração: 660 s (o build e duas rodadas completas), de novo acima do teto de 5 minutos, por ordem de quem lançou.

### Os dois P1 fecharam

| P1 | Antes (produto) | Agora (produto) | Protótipo | Julgamento |
|---|---|---|---|---|
| nº 1 · selo da aba no celular | «1 erro» 40 × 36 px, «falta o nome» 60 × 36 px, em duas linhas (`white-space: normal`) | «1 erro» 54 × 20 px e «falta o nome» 92 × 20 px no Chromium (55 × 20 e 94 × 20 no WebKit), uma linha (`nowrap`), 10,5 px; aba com 48 px nos quatro estados | 54 × 20 e 92 × 20, `nowrap` | **fechado**. Sobra um P2: no construtor em branco o selo «falta o nome» passa 7 px da aba (8 px no WebKit); nos outros três estados sobra 0 |
| nº 2 · «Começa em» no celular | 282 × 38 px, linha de 104 px | 282 × 44 px, linha de 110 px, em todos os estados de «Ingredientes» (Chromium); 170 × 44 a 1280 | 322 × 44, linha de 110 | **fechado** (no WebKit de computador a caixa nativa mede 22 a 23 px dos dois lados, como antes) |

### A grade de cores e ícones (pedido desta passada)

- **7 por linha** nas duas larguras e nos dois navegadores: 14 cores em 2 linhas, 11 ícones em 2 linhas (`display: grid`).
- **Sem transbordo:** a grade sobra 0 px, o painel «Texto e aparência» sobra 0 px, a página rola 0 px para o lado, em «Configurar» e no construtor.
- **Tamanho da célula:** 44 × 44 px a 1280 (vão de 6 px). A 390: **40 × 40 px** em «Configurar» (grade de 304 px, vão de 4 px) e **43 × 43 px** no construtor (grade de 326 px). No protótipo, 44 × 44 (8 cores, que a 390 quebram em 7 + 1).
- Par: `pair-chromium-390-code-txt-look.jpg`, `pair-chromium-1280-code-txt-look.jpg`.

### O resto da varredura

- Teclado nas abas: igual ao protótipo, passo a passo, nos quatro pares.
- Rolagem lateral: 0 px em todos os estados.
- Alvos abaixo de 44 px no celular: só as células de cor e ícone (acima). A 1280, «Mudar os blocos» com 36 px, igual ao protótipo.
- Também fecharam, dos P2 da primeira passada: a posição da contagem «30 de 24» (146 px antes da ponta, igual ao protótipo a 1280), «Começa em» desligado (opacidade 0,55), o selo da aba (10,5 px, 54 × 20), os campos de texto a 1280 (44 px).
- «Duplicar» e «Tirar a cópia» (F104) agora estão nas linhas da lista: são produto, não fazem parte da referência da F103 e não foram julgados aqui.

### P2 que ficam (7)

1. **Barra do topo no celular:** 219 px (26% da janela) contra 113 px no protótipo. Do casco, antes da F103. Fecha com `.cms[data-section="recipes"] .ak-top h1 small { display: none; }` junto da regra de «Textos».
2. **Margem lateral da página no celular:** 32 px de cada lado (conteúdo de 324 px) contra 12 px (364 px). Do casco. É a causa dos itens 3 e 4.
3. **Novo · «falta o nome» passa da aba:** construtor em branco, 390 px: o selo de 92 px não cabe na aba de 163 px e sai 7 px pela direita (8 px no WebKit); no protótipo a aba tem 183 px e sobra 0. Par: `zoom-390-builder-blank-tabs.jpg`. Fecha com a margem do item 2.
4. **Novo · células de cor e ícone no celular:** 40 × 40 px em «Configurar», 43 × 43 px no construtor; a referência e a primeira passada tinham 44 × 44. O passo entre centros é 44 px (40 + 4), por isso fica como P2; com a margem do item 2 (grade de 344 px) cabem 7 de 44 px com vão de 4.
5. **Construtor sem nome, o cartão:** sem título no produto; «(sem nome)» no protótipo.
6. **Peso do nome da aba:** o CSS pede Syne 600, o site só carrega 400, 700 e 800, e o nome sai em 700 (abas de 134 e 180 px contra 127 e 169). Do Painel inteiro.
7. **Sem nome, os dois idiomas desalinham** enquanto «Dê um nome à receita…» aparece sob o nome em português (escolha declarada nº 6 do plano).

### Defeito fora da F103 (veio da `main`, commit d57cc61)

- **O que acontece:** na aba «Texto e aparência», o 11º ícone (a tesoura) tem como nome a chave crua `admin.recipes.icons.scissors`: é o que o leitor de tela fala (`aria-label`) e o que aparece ao parar o mouse (`title`).
- **Causa:** `shared/content/recipes.js:31` e `public/js/models/recipeLooks.js:33` ganharam `scissors`, mas `public/js/i18n/pt/admin.js` e `public/js/i18n/en/admin.js` não têm a chave `admin.recipes.icons.scissors` (as dez outras têm, linhas 142 a 151 e 143 a 152).
- **O que fecha:** acrescentar a chave nos dois dicionários («Tesoura» / «Scissors»).
- **Gravidade:** P1 para a feature dona do ícone; não conta no veredito da F103. O juiz não consertou nem abriu a issue.

### O que continua com o orquestrador

As issues em `docs/specs/uat.md` (os 7 P2, com `**Aberta por:** agente (juiz da F103)`, e o defeito da tesoura para a feature dona), a entrada no log e o commit deste relatório no ramo, depois do último commit de tela.

---

# Primeira passada (14:59, árvore de trabalho sobre 00d397b) · registro

**Veredito: reprova por dois defeitos no celular (fail), 0 P0 · 2 P1 · 9 P2.** A tela construída é a opção C aprovada: as duas abas, a ordem dos blocos, os textos, as marcas das abas, as cores e o teclado batem com o protótipo nos dois navegadores, e os fluxos funcionam (abrir, trocar de aba, salvar, texto fora do limite, construtor, recusa sem nome). Os dois P1 são no celular (390 px): o selo da aba quebra em duas linhas, e as seis caixas «Começa em» têm 38 px de altura, não 44. Com `p0: 0` o ramo pode seguir; os achados voltam para a F103.

Sobre o tempo: esta passada levou 1285 s contados do primeiro comando sobre o produto, acima do teto de 5 minutos da reconferência. Foi assim por ordem de quem a lançou (o juiz fez o build e esperou a fila da máquina). O veredito vale pelo que foi comparado, listado abaixo.

## O sensor (a prova do juiz)

- Comando: `DIST=<build do ramo> OUT=reports/evidence/F103/recheck node reports/evidence/F103/recheck/judge.mjs`, pela fila (`machine_load.py run --label f103-judge`). Saída 0. O build: `npx vite build --outDir <pasta de rascunho>`, também pela fila.
- O que ele faz: põe o produto em cada estado **usando a tela** (clica «Configurar», troca de aba, digita, salva, abre o construtor, tenta guardar sem nome) e o protótipo pelo cenário; lê dos dois lados os mesmos fatos (abas e marcas, painel, ingredientes, campos de texto, barra, teclas do construtor, rolagem lateral, alvos de toque, teclado nas abas).
- Totais: 12 de 12 verificações de uso passam (`reports/evidence/F103/recheck/judge-run.txt`); os fatos medidos estão em `judge-facts.json` e, resumidos, em `judge-proof.txt`; `node reports/evidence/F103/recheck/diff.mjs` lista cada fato que difere.
- Rede: Apple, Spotify e todo esquema que não é http foram abortados; o Firebase de produção nunca foi chamado (banco substituto em memória); nenhuma senha digitada; nenhum app do Mac aberto; nenhum erro no console.

## O que bate (medido dos dois lados, Chromium e WebKit, 1280 e 390)

| Bloco | Julgamento |
|---|---|
| As abas: `tablist` com o nome «Grupos da receita», duas `tab`, `aria-selected`, `aria-controls` no mesmo `tabpanel`, `aria-labelledby` de volta para a aba escolhida | igual |
| O teclado nas abas: seta direita, seta esquerda, Home, End trocam a aba e levam o foco; só a aba escolhida entra no Tab (`0` e `-1`); Tab sai para dentro do painel, Shift+Tab volta para a aba; anel de foco laranja de 2 px | igual, passo a passo, nos quatro pares |
| A aba: 48 px de altura, Syne 15 px (14 px no celular), cinza `#a0a0a8`; a escolhida em branco com fio laranja de 3 px; o fio de 1 px sob as duas; no celular as duas dividem a largura | igual |
| As marcas da aba: ponto laranja de 8 px (mudança não salva), «1 erro» em vermelho, «falta o nome» em laranja; as mesmas marcas nos mesmos estados | iguais no computador; **no celular o selo quebra → P1 nº 1** |
| O painel: a linha do que o grupo guarda (12,5 px, cinza), «N de 6 à vista», «mudou · não salvo» | igual |
| «Ingredientes»: a guia «Como ler», as seis linhas em duas colunas (uma no celular), linha desligada sem fundo, a frase «Receita do código…» | igual; **altura da caixa «Começa em» no celular → P1 nº 2** |
| A receita do Zé: o aviso tracejado com o cadeado, «Quantas das mais populares pular» travada, com o motivo em `#fca5a5` | igual |
| Receita de blocos: «ligado, … vale por cima do bloco» nas duas linhas, «Os blocos» com o resumo e «Mudar os blocos» | igual |
| «Texto e aparência»: nome, descrição e selo nos dois idiomas, cor (8), ícone (10), o cartão ao lado (em cima dos campos no celular) | igual |
| Texto fora do limite: «30 de 24» em vermelho, o campo com borda vermelha, «Passa do limite de 24 caracteres: tire 6.», «1 erro» na aba, «1 texto fora do limite» na barra, «Salvar» apagado; com a receita fechada, o aviso em cima da lista; «Ir para o campo» abre a receita na aba certa com o foco no campo | igual (a posição da contagem → P2) |
| Construtor: trilha, o nome da receita no título, «Começar de», as duas abas, blocos 1 a 6 e a regra fixa, a prévia ao lado (embaixo no celular), as teclas com 44 px | igual |
| Construtor sem nome: vai para «Texto e aparência» com o foco no nome, campos em vermelho, «1 erro» na aba, «Falta o nome, em «Texto e aparência».» junto do botão e, na outra aba, «Ir para o nome» | igual (a frase «Dê um nome…» mudou de lugar por escolha declarada; o cartão sem título → P2) |
| Rolagem lateral | 0 px em todos os estados, nas duas larguras e nos dois navegadores |

Usado à mão no produto, além de comparar: «Salvar» publica na hora e o documento leva a mudança; digitar o nome e trocar a cor mudam o cartão e a linha na hora; depois de «Guardar os blocos» e de «Pôr na lista, escondida» a lista volta com a receita aberta em «Ingredientes», a aba com o ponto e a barra contando a mudança.

## Achados

### P1 nº 1 · no celular, o selo da aba quebra em duas linhas
- **Onde:** `public/css/admin-skin.css`, regra `.rcp-tab .ak-badge`; 390 px, Chromium e WebKit; estados: texto fora do limite («1 erro» em «Texto e aparência»), construtor em branco («falta o nome»), construtor sem nome («1 erro»), construtor com a duração cruzada («1 erro» em «Ingredientes · os blocos»).
- **Medido:** protótipo: selo de 54 × 20 px («1 erro») e 92 × 20 px («falta o nome»), `white-space: nowrap`, aba de 172 px (183 no construtor). Produto: selo de 40 × 36 px («1» em cima, «erro» embaixo) e 60 × 36 px («falta o» / «nome»), `white-space: normal`, aba de 152 px (163 no construtor); «Ingredientes · os blocos» também quebra em duas linhas no produto e cabe em uma no protótipo.
- **Causa:** o `.ak-badge` do kit (`public/js/ui/admin-kit/kit.css:66`) não tem `nowrap` (o do protótipo tem); e a aba é 20 px mais estreita porque a página tem 32 px de margem de cada lado no celular (`.cms` 16 px + `main.ak-pad` 16 px), contra 12 px no protótipo.
- **Par:** `reports/evidence/F103/recheck/pairs-chromium-390-tabs.jpg` e `pairs-webkit-390-tabs.jpg`.
- **O que fecha:** em `admin-skin.css`, `.rcp-tab .ak-badge { white-space: nowrap; flex: none; }`; e devolver a largura à aba no celular (até 860 px): a margem lateral da seção como no protótipo (12 px no lugar de 32) ou, se a margem ficar, `.rcp-tab { gap: 6px; padding: 0 4px; }`. Conferir depois, a 390, nos quatro estados: selo com 20 px de altura ou menos, aba com 48 px, e `scrollWidth - clientWidth` da aba igual a 0 («falta o nome» é o caso mais largo: só o `nowrap`, na aba de 163 px, não cabe).

### P1 nº 2 · no celular, as seis caixas «Começa em» têm 38 px de altura
- **Onde:** `public/js/screens/admin/RecipeGroups.tsx` (`IngredientRow`, o `select.ak-input`) e `admin-skin.css` (`.rcp-igr`); 390 px, Chromium; todos os estados da aba «Ingredientes» (receita do código, mudanças não salvas, salvo, texto inválido, Zé, blocos).
- **Medido:** protótipo: `select` de 322 × 44 px, linha de 110 px. Produto: `select` de 282 × 38 px, linha de 104 px. O `.ak-input` do protótipo tem `min-height: 44px`; o do kit tem 38 px (`kit.css:71`). Os campos de texto da outra aba medem 44 px no celular nos dois lados; só as caixas de escolher ficaram abaixo. (No WebKit de computador a caixa nativa mede 22 a 23 px nos dois lados, então esse navegador não separa um do outro.)
- **Par:** `reports/evidence/F103/recheck/pair-chromium-390-code-ing.jpg`, `pair-chromium-390-ze.jpg`.
- **O que fecha:** em `admin-skin.css`, `.rcp-igr select.ak-input { min-height: 44px; }` (no bloco até 860 px; pode valer em toda largura, como no protótipo: a linha continua com 58 px no computador).

### P2 (uma linha cada)
1. **Barra do topo no celular:** presa, 219 px (26% da janela) no produto, com o parágrafo sob o título à vista; 113 px (13%) no protótipo, que esconde o parágrafo. Vem do casco, antes da F103 (a F101 escondeu só em «Textos», `admin-skin.css:711`). Fecha com `.cms[data-section="recipes"] .ak-top h1 small { display: none; }` no mesmo bloco.
2. **Margem lateral da página no celular:** 32 px de cada lado no produto (conteúdo de 324 px) contra 12 px no protótipo (364 px). Também do casco, antes da F103; é a outra metade da causa do P1 nº 1.
3. **Posição da contagem «30 de 24»:** no produto fica na ponta direita da linha do rótulo (`.rcp-cnt { margin-left: auto }`); no protótipo fica logo depois do rótulo (146 px antes da ponta a 1280, 163 px a 390). Fecha trocando por `margin-left: 8px`. Par: `pair-chromium-1280-invalid-txt.jpg`.
4. **«Começa em» desligado quase não apaga:** opacidade 0,7 no produto (kit) contra 0,55 no protótipo; «Top 3» de um ingrediente desmarcado parece ligado. Fecha com `.rcp-igr select.ak-input:disabled { opacity: .55; }`. Par: `pair-chromium-1280-blocks.jpg`.
5. **Construtor sem nome, o cartão:** o protótipo mostra «(sem nome)» como título do cartão; o produto mostra o cartão sem título (196 px contra 171 px de altura). Fecha passando o nome de `shownName` ao cartão quando o nome está vazio. Par: `pair-chromium-1280-builder-noname-after-keep.jpg`.
6. **Peso do nome da aba:** o CSS pede Syne 600 nos dois lados, mas o site só carrega Syne 400, 700 e 800, então o nome sai em 700 (abas de 134 e 180 px contra 127 e 169). É do Painel inteiro, não só desta tela.
7. **Selo da aba:** 10 px / 17 px no produto (kit) contra 10,5 px / 18 px no protótipo (52 × 19 contra 54 × 20). Diferença de meio ponto, do kit.
8. **Campos de texto no computador:** 38 px de altura (kit) contra 44 px no protótipo; a coluna dos textos mede 431 contra 446 px. Do kit; no celular medem 44 nos dois lados.
9. **Sem nome, os dois idiomas desalinham:** com «Dê um nome à receita…» logo abaixo do nome em português (escolha declarada nº 6 do plano), a «Descrição em português» desce 41 px e deixa de ficar na linha da «Descrição em inglês» enquanto o erro aparece. Consequência da escolha, pequena.

## Diferenças conhecidas e decididas (não contam como achado)

- «Duplicar» nas linhas da lista (RCS-18, RCS-19, cenário `duplicated`): é da F104, em outro ramo; as linhas ficaram como estavam.
- O quadro «As receitas vão ao ar agora…» (cenário `confirm`): saiu por ordem do dono (F105); «Salvar» publica na hora e «Salvo e no ar» leva o resumo (o que aparece, as escondidas, a recomendada). Conferido no produto: o resumo aparece.
- «Fora dos limites» no construtor: o caso do produto é a duração máxima não acima da mínima (F102): bloco 5 em vermelho, «1 erro» na aba, botão apagado, prévia em espera. Conferido.
- O sublinhado tracejado do protótipo marca texto proposto; o produto não tem.
- A faixa «Cenário» do protótipo não é produto.
- Os números do construtor seguem a F102 (campo digitável, segundos ao lado de cada deslizador), mais novos que o desenho.
- Os nomes das receitas diferem onde o protótipo usa os nomes publicados pelo dono («Deep cuts Spotify», «As Melhores (Meu Ranking)»).
- Título do construtor com 24 px no celular (22 px no protótipo): decisão anterior (UAT-318).
- «Salvar» aceso com nada publicado ainda: é dado (banco de prova vazio; UAT-321), não forma.

## O que fica aberto

- **Issues:** os dois P1 e os nove P2 ainda **não** foram escritos em `docs/specs/uat.md`: quem lançou esta passada pediu só o julgamento e o relatório, sem mexer em outros arquivos. Ficam para o orquestrador abrir, com `**Aberta por:** agente (juiz da F103)` e `fixing (F103)`; os P2 nº 1, 2, 6, 7 e 8 são do casco e do kit, e podem ir para a feature dona deles.
- **Entrada no log e commit deste relatório:** também ficam com o orquestrador (o juiz não commitou). O portão do merge só lê o relatório depois de commitado no ramo, após o último commit de tela.
- **Não comparado:** os cenários `duplicated` e `confirm` (decididos acima); o conflito com outro aparelho e a falha de salvar (da F92, sem mudança); a tela em inglês; o resto do Painel (só a lista de receitas entrou como amostra: sem rolagem lateral).

## Como rodar de novo

```
VITEST_MIN_THREADS=1 MJRP_HEAVY_NICE=off MJRP_MACHINE_HOME=$HOME/.mjrp/album-blender python3 mjrp-scripts/machine_load.py run --label f103-judge --wait 3600 -- npx vite build --outDir <pasta> --emptyOutDir
VITEST_MIN_THREADS=1 MJRP_HEAVY_NICE=off MJRP_MACHINE_HOME=$HOME/.mjrp/album-blender python3 mjrp-scripts/machine_load.py run --label f103-judge --wait 3600 -- env DIST=<pasta> OUT=reports/evidence/F103/recheck node reports/evidence/F103/recheck/judge.mjs
node reports/evidence/F103/recheck/diff.mjs 390        # cada fato que difere
cd reports/evidence/F103/recheck && python3 pairs.py   # monta os pares lado a lado
```

Evidência em `reports/evidence/F103/recheck/`: `judge.mjs`, `diff.mjs`, `pairs.py`, `judge-facts.json`, `judge-proof.txt`, `judge-run.txt`, os pares `pair-chromium-<largura>-<estado>.jpg` (protótipo à esquerda, produto à direita) e as abas de perto em `pairs-<navegador>-<largura>-tabs.jpg`.
