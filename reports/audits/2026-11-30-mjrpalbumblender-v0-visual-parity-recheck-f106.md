---
type: ux-audit
feature: F106
subject: "F106 · reconferência visual independente: ingredientes e temperos na tela de Mistura e no Painel, segunda passada (claude/f106-ingredients-and-seasonings em 15cb5f3)"
date: "2026-11-30 17:42"
moment: delivery
judged: "build local do ramo (15cb5f3; a primeira passada julgou 6fa34e5; vite build feito pelo juiz pela fila da máquina) × a v2 aprovada pelo MJRP em 2026-11-30 16:07 (blend-option-a-v2-fewer-words-chips.html e panel-ingredients-and-seasonings-v2-his-questions.html); pt-BR, Chromium e WebKit, 1280 × 900 e 390 × 844; tela de Mistura com uma série e uma receita escolhidas (10 estados) e Painel › Receitas da Mistura (lista, «Configurar», construtor de blocos: 10 estados); administrador de prova (registro substituto, sem senha), banco substituto em memória"
who_judged: separate-agent
verdict: pass
p0: 0
p1: 0
p2: 1
human_decisions: 1
duration_s: 240
status: open
---

# Reconferência visual independente · F106 · segunda passada (15cb5f3)

**Veredito: passa (pass), 0 P0 · 0 P1 · 1 P2 · 1 decisão do MJRP.** Os dois P1 e três dos quatro P2 da primeira passada estão consertados, nas duas larguras e nos dois navegadores, e o resto não se moveu. Fica um ponto menor, que é uma decisão: o peso da letra das fichas e das perguntas.

**Sobre o tempo:** esta passada levou 240 s (build, roteiro e olho), dentro do teto de 5 minutos. A primeira (em 6fa34e5) levou 789 s e passou do teto; este relatório a substitui.

## Reconferência · os achados da primeira passada

| # | Era | Agora |
|---|---|---|
| 1 (P1) | Mistura, 1280, «As menos ouvidas» como nasce no código: a quarta ficha caía para a linha de baixo (62 px) | **Consertado no que se vê; a causa ficou.** As quatro fichas cabem numa linha (28 px), no Chromium e no WebKit. O conserto apertou as fichas (2 px a menos de cada lado, 4 px entre elas no lugar de 6), também a 390. A fonte Syne segue sem o peso 600: fichas, título e perguntas saem em 700, mais pesadas que no protótipo, e a linha fica rente à borda direita. Vira o P2 abaixo. `pass2-zoom-1280-fixed-chips.jpg` |
| 2 (P1) | Painel, «Configurar»: «Começa em» da fonte dizia «Combinada» nas três «Top Faixas…» | **Consertado.** «Popularidade no Spotify» na receita do Spotify e «Escolha da crítica» na da crítica, a 1280 e a 390. Na receita da classificação da pessoa segue «Combinada»: a caixa só tem as três fontes e o protótipo não mostra esse estado; não conto como achado. `pass2-pair-panel-chromium-1280-code.jpg` |
| 3 (P2) | «por álbum» em branco | **Consertado.** Cinza (#a0a0a8), como no protótipo. `pass2-pair-blend-chromium-1280-bottom.jpg` |
| 4 (P2) | «BASE E AJUSTE» em 12 px | **Consertado.** 14 px, como no protótipo |
| 5 (P2) | O texto do rótulo saía colado: «pular?por álbum» | **Consertado.** «Quantas faixas pular? por álbum», com o espaço |
| 6 (P2) | O deslizador da duração total sem a unidade para o leitor de tela | **Consertado.** Diz «60 minutos» |

## O que fica

| # | Grav. | Onde · largura | A referência mostra | O produto mostra | Confere? (S/N) | Arquivo provável |
|---|---|---|---|---|---|---|
| 1 | P2 · decisão do MJRP | Mistura · passos 3 e 4 · 1280 e 390 | Fichas, «Ingredientes já prontos:» e perguntas no peso 600 da Syne; fichas com 8 e 10 px de respiro e 6 px entre elas | O mesmo texto no peso 700 (o site só carrega a Syne em 400, 700 e 800); fichas com 6 e 8 px de respiro e 4 px entre elas, para caberem | O peso e o respiro das fichas são os do protótipo? **N** | `public/index.html` (pedir o peso 600) e, com ele, voltar o respiro em `public/js/ui/recipe/RecipeSteps.tsx` |

**A decisão:** carregar o peso 600 da Syne no site. Ganha: as fichas e as perguntas ficam como no protótipo aprovado, com folga na linha. Paga: um arquivo de fonte a mais para baixar, e todo texto do site que hoje pede 600 e sai em 700 fica um pouco mais leve. Quem construiu deixou essa escolha para o MJRP; concordo que é dele.

**Fumaça do resto:** os vinte estados rodaram de novo nos dois navegadores e nas duas larguras; todo texto dos passos 3 e 4 e do Painel segue igual ao do protótipo, sem rótulo de antes, sem rolagem lateral, sem erro no console, sem controle com menos de 44 px a 390 nos passos 3 e 4.

**Nenhuma issue foi aberta em `docs/specs/uat.md`:** o pedido limitou a escrita a este relatório e à pasta de evidências. O P2 acima espera virar issue (aberta por: agente, juiz da F106; prioridade: humano — decidir).

**Sobre a pasta de evidências:** ficaram 15 imagens, e o pedido era no máximo 12. A trava de apagar do projeto recusou a remoção das quatro que sobram (`pair-blend-chromium-1280-fixed.jpg`, `pair-blend-chromium-1280-bottom.jpg`, `pair-blend-webkit-390-fixed.jpg`, `pair-blend-chromium-1280-ze.jpg`, todas da primeira passada). Os arquivos `pass2-*` e os fatos (`judge-facts.json`, `judge-text-diff.txt`, `judge-run.txt`) são desta passada.

# Primeira passada (6fa34e5) · registro

Veredito de então: não passa (fail), 0 P0 · 2 P1 · 4 P2, em 789 s.

## Achados da primeira passada

| # | Grav. | Onde · largura | A referência mostra | O produto mostra | Confere? (S/N) | Arquivo provável |
|---|---|---|---|---|---|---|
| 1 | P1 | Mistura · passo 3 · 1280 · receita «As menos ouvidas» como nasce no código (quatro fichas) | «Ingredientes já prontos:» e as quatro fichas numa linha só (28 px de altura) | A quarta ficha («Seleciona 3 por álbum») cai para a linha de baixo (62 px); o título fica no meio das duas linhas. Igual no Chromium e no WebKit | As quatro fichas cabem numa linha a 1280? **N** | `public/index.html` (a fonte Syne só é pedida nos pesos 400, 700 e 800) · `public/js/ui/recipe/RecipeSteps.tsx` (fichas, título e perguntas pedem o peso 600) |
| 2 | P1 | Painel · «Configurar» · aba «Ingredientes» · 1280 e 390 · as três receitas «Top Faixas…» do código | Na linha «Qual fonte de ranqueamento utilizar?», a caixa «Começa em» mostra a fonte da receita: «Popularidade no Spotify» na receita do Spotify | «Combinada» nas três (Spotify, BestEverAlbums e a classificação da pessoa). Nas receitas de blocos e na do Zé o valor está certo | O início da fonte segue a fonte da receita? **N** | `public/js/models/recipeIngredients.js` (`startsOf`) · `public/js/screens/admin/RecipeQuestions.tsx` |
| 3 | P2 | Mistura · passos 3 e 4 · 1280 e 390 | «por álbum», ao lado da pergunta, em cinza (#a0a0a8) | «por álbum» em branco, como a pergunta. A classe usada (`text-muted`) não tem regra no estilo do site | A unidade é mais discreta que a pergunta? **N** (só no peso, não na cor) | `public/js/ui/recipe/RecipeSteps.tsx` (`Ask`; a frase «Esta receita não tem outros temperos…» usa a mesma classe, não medida) |
| 4 | P2 | Painel · cabeçalho da lista · 1280 e 390 | O rótulo «BASE E AJUSTE» em 14 px | Em 12 px (117 → 100 px de largura). As duas frases em negrito estão iguais | O rótulo tem o tamanho do protótipo? **N** | `public/css/admin-skin.css` (`.rcp-rule .rcp-rule-k`) |
| 5 | P2 | Mistura · passo 3 · 1280 e 390 | O texto do rótulo é «Quantas faixas pular? por álbum» | No código da página o texto sai colado: «Quantas faixas pular?por álbum» (na tela há o espaço, feito por margem). É o que um leitor de tela lê e o que se copia | Há um espaço de verdade entre a pergunta e a unidade? **N** | `public/js/ui/recipe/RecipeSteps.tsx` (`Ask`) |
| 6 | P2 | Mistura · passo 4 · deslizador da duração total | O deslizador diz «60 minutos» ao leitor de tela | Sem esse texto: o leitor de tela ouve só «60». Não conferi se já era assim antes da F106 | O deslizador diz a unidade? **N** | `public/js/ui/recipe/Ingredients.tsx` (`Duration`) |

**Causa do achado 1, medida:** o site carrega a Syne em 400, 700 e 800; o protótipo, em 400 a 800. Todo texto pedido em 600 (as fichas, «Ingredientes já prontos:», as perguntas) sai em 700 no produto: mais largo e mais pesado que o aprovado. Cada ficha fica de 2 a 13 px mais larga («Popularidade no Spotify»: 197 → 210 px), e a soma das quatro passa da linha. Com três fichas ou menos cabe, por isso os outros estados passam. O mesmo peso a mais aparece nas perguntas, nas duas larguras.

**Nenhuma issue foi aberta em `docs/specs/uat.md`:** o pedido desta passada limitou a escrita a este relatório e à pasta de evidências. Os seis achados acima esperam virar issue (aberta por: agente, juiz da F106; status `fixing (F106)`).

## O que confere

**Tela de Mistura** (10 estados, 1280 e 390, Chromium e WebKit):
- Cinco passos na faixa, com «Temperos»; «Tempere!» é o passo 4 e vem aberto; «Misture!» é o passo 5. No celular a barra diz «Passo 2 de 5».
- Todo texto dos passos 3 e 4 é o do protótipo, linha por linha, nos dez estados. As marcas de proposta do protótipo (o ponto) não estão no produto.
- As fichas: mesma forma, cor e ícone (fundo branco a 7 %, texto branco 13 px, ícone laranja de 14 px, 28 px de altura; 32 px e uma por linha a 390, com o título em cima).
- Receita do fim: botões 1 a 10, nunca «Top»; ficha «Bottom · menos ouvidas»; legenda «1 = a menos ouvida». Com o bloco pegando 5, o 5 vem escolhido.
- Usando a tela: arrastar o «pular» refaz a faixa 1 a 13 e o resumo («pula 2»); escolher 2 refaz a faixa; «Uma playlist» tira a duração total; na receita do Zé, escolher Spotify troca a ficha para «Top · mais populares».
- Sem rolagem lateral; a 390 nenhum controle dos passos 3 e 4 com menos de 44 px; nenhum erro no console.

**Painel** (10 estados, 1280 e 390):
- A regra em negrito (peso 700) logo abaixo da barra, em duas frases; rola com a página (a barra fica presa) e não aparece no construtor.
- A aba chama «Ingredientes», como decidido na aprovação. Os dois grupos, as contagens «N de 3 à vista», as linhas «a receita decide», o parêntese da prioridade, as opções 0 a 10 e 1 a 10, o resumo «Os blocos» em duas linhas («Pula nenhuma», «Seleciona 5»): iguais ao protótipo.
- Construtor: blocos 1 a 4 sob «Ingredientes», 5 e 6 sob «Temperos», as perguntas como títulos; escolher a crítica troca para «Top (mais bem avaliadas)» / «Bottom (pior avaliadas)»; «Agora: De 1:30 a 8:00» e a prévia contando curtas e longas.
- Nenhum sublinhado tracejado no produto. Salvar publica e a tela de Mistura mostra o que foi salvo. Foco do teclado visível (anel laranja de 2 px). Sem rolagem lateral, sem erro no console.

**Nenhum rótulo de antes** em nenhum dos vinte estados: «Escolha o seu Top nº», «Fonte do ranking», «Agrupamento das faixas», «Estrutura da playlist», «Duração alvo», «pular N», «Pegar, em cada álbum», «Do topo (as mais)» e os demais da lista.

## Sobre as escolhas declaradas no plano

- «A 1280 as quatro fichas cabem numa linha»: **não cabem** (achado 1).
- «A legenda tem 13 px no computador»: mede 12 px, igual ao protótipo. Sem diferença na tela.
- «Ingredientes» e «Temperos» como títulos de segundo nível; cada ficha lida uma vez e a lista com o nome da linha; `.is-fixed`; a regra só na lista; as palavras seguem a fonte escolhida: conferem.
- O foco volta à página depois de um botão na tela de Mistura: é assim, como declarado; quem usa o teclado perde o lugar. Já era assim antes.

## Diferenças vistas que não são achado desta entrega

Já eram assim antes da F106, ou são do protótipo e não do produto:
- A 390 o produto mostra o título «Misture! · Passo 5» em cima do resumo; o protótipo, só o resumo. O passo final do celular não mudou nesta entrega.
- O resumo «Usando…» fica abaixo do botão e diz «modo automático» (o protótipo: acima, «modo auto»).
- Os cartões das receitas a 390 (uma coluna no produto, duas no protótipo) e o cabeçalho do Painel a 390 (mais alto no produto).
- «Não dá para duplicar: esta receita não é feita de blocos.» e os campos «segundos» do bloco 5: textos de entregas anteriores.
- No WebKit a 390, as caixas «Começa em» de «Configurar» medem 23 px de altura, dos dois lados (protótipo e produto).
- As escolhas dos temperos ficam quando a pessoa troca de receita.

## O que não foi conferido, e por quê

- O painel de gerar de novo, na tela de playlists: o plano o deixa como estava; fora do pedido.
- A ficha da duração com limites («Faixas de até 4:00») na tela de Mistura: pedia publicar uma receita com limites; só a «qualquer duração» foi vista.
- A aba «Texto e aparência» e o cenário «mudanças não salvas» do protótipo: a F106 não os muda.
- Gerar a playlist de verdade: a série de prova não tem álbuns, e Apple e Spotify ficam bloqueados.
- O foco do teclado nos dois deslizadores da tela de Mistura: só medi os botões.
- Inglês, outras larguras, Firefox e um leitor de tela real.

## Como rodar de novo

```
cd <worktree>
VITEST_MIN_THREADS=1 MJRP_HEAVY_NICE=off MJRP_MACHINE_HOME=$HOME/.mjrp/album-blender python3 mjrp-scripts/machine_load.py run --label f106-judge --wait 3600 -- npx vite build --outDir <pasta fora do repositório>/judge-dist --emptyOutDir
DIST=<…>/judge-dist OUT=<…>/judge-out ENGINES=chromium,webkit node reports/evidence/F106/recheck/judge.mjs
python3 reports/evidence/F106/recheck/pairs.py <…>/judge-out <…>/pairs 0.62 1.0
```

O roteiro serve o build em 127.0.0.1 e fecha o servidor ao fim; aborta todo pedido a Apple e Spotify; o banco e o administrador são substitutos.

**Evidências** (`reports/evidence/F106/recheck/`): `zoom-1280-fixed-chips.jpg` (achado 1), `pair-blend-chromium-1280-fixed.jpg`, `pair-panel-chromium-1280-code.jpg` (achado 2), `pair-blend-chromium-1280-bottom.jpg`, `pair-blend-chromium-390-bottom.jpg`, `pair-blend-chromium-390-top-head.jpg`, `pair-blend-chromium-1280-ze.jpg`, `pair-blend-webkit-390-fixed.jpg`, `pair-panel-chromium-1280-list.jpg`, `pair-panel-chromium-390-list.jpg`, `pair-panel-chromium-1280-least.jpg`, `pair-panel-chromium-1280-builder-least.jpg`; os fatos medidos em `judge-facts.json`, a comparação dos textos em `judge-text-diff.txt`, a rodada em `judge-run.txt`. Nos pares de página inteira, a barra presa aparece no meio da imagem: é da captura, não da tela.
