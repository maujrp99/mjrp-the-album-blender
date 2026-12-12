# Plan — Feature F102: Configurar uma receita sem travas, para o super admin · Spec: [[spec]]
**Approved**: via rápida (o MJRP pediu a construção em 2026-11-30; o plano foi escrito junto com ela)

## Architecture Approach
Nada de novo na arquitetura: o **um motor só** da F92 (`TopNAlgorithm` + `selectByBlocks`) e o **um validador nos dois lugares** (`shared/content/recipes.js`, que o Painel usa ao salvar e o site ao ler) continuam. A F102 muda três coisas neles.

- **A trava virou uma lista de exceções, num lugar só.** `shared/content/recipes.js` ganha `LOCKED_INGREDIENTS` (hoje: `mjrp-balanced-cascade` → `skip`) e `ingredientFits` / `shownFits(shown, id)`. O Painel (`recipesModel.ts` `ingredientBlocked`) e a conferência do documento (`shownProblem`) leem a mesma lista. Não há conferência no servidor nem nas regras do Firestore para `shown` (as regras só olham a moldura do documento): nada a mudar lá.
- **O motor só obedece o que a receita mostra.** A tela de Mistura guarda as escolhas da pessoa para todas as receitas ao mesmo tempo; por isso «a pessoa escolheu» não basta. O catálogo (`recipeCatalog.js` `runOf`) diz à geração o que vale por cima dos blocos: `adjustableSkip` (já existia), `adjustableTake` e `adjustableSource` (novos, só quando a receita mostra «Quantas por álbum» / «Fonte do ranking»). Receita que não mostra roda como os blocos mandam.
- **Cada ingrediente começa no valor da própria receita.** `startsOf` (`models/recipeIngredients.js`): ao escolher a receita, o pular começa no pular dela (0 num «Top N»), o Top # no «pegar» do bloco e a fonte na fonte do bloco, a não ser que o dono tenha dito outro começo em «Configurar». Sem isso, ligar o ingrediente mudaria o resultado sem ninguém mexer (o pular herdaria o 3 do «Deep cuts»; a fonte, o «combinado»).

## Technical Design
| Módulo | O que muda | REQ |
|---|---|---|
| `shared/content/recipes.js` | `LOCKED_INGREDIENTS`, `ingredientFits`, `shownFits(shown, id)`; `shownProblem` confere pela receita (id), não mais pelos blocos | 01 |
| `public/js/screens/admin/recipesModel.ts`, `useRecipes.ts`, `RecipesPanel.tsx` | `ingredientBlocked(ingredient, id)` só trava o que a lista trava; `skipsFromTheTop` separa «nasce com o deslizador» de «pode mostrar»; texto da trava: «esta receita não pula faixas» | 01 |
| `public/js/algorithms/TopNAlgorithm.js` | `blocksFor` lê o pular pedido (0 quando não vem, não é inteiro ou a receita não mostra); rótulo e subtítulo dizem as posições quando pula | 02 |
| `public/js/algorithms/BlockRecipeAlgorithm.js` | `takeOf`, `sourceOf` e `skipOf(pedido, pegar)`; a fonte escolhida ordena as faixas com a estratégia dela | 03 |
| `public/js/models/recipeSources.js` | `resolveRankingId`: receita de blocos que mostra a fonte gera com a escolhida (e espera as fontes de enriquecimento dela) | 03 |
| `public/js/algorithms/recipeCatalog.js` | `runOf` com as duas marcas novas; faixa do pular para qualquer receita que o mostra (`plain`: palavras neutras quando não é «as mais tocadas no Spotify») | 02, 03 |
| `public/js/models/recipeIngredients.js` | `skipRangeOf`, `skipRangeFor`, `takeFor`, `skipFor`, `startsOf` | 02, 03 |
| `public/js/ui/recipe/Ingredients.tsx`, `screens/blend/Blend.tsx`, `screens/playlists/RegeneratePanel.tsx` | o deslizador segue o Top # escolhido; começos da receita; três frases neutras em `ui.recipe.skip.*Plain` (pt e en) | 02, 03 |
| `public/js/services/PlaylistGenerationService.js` | entrega ao motor o ranking da geração | 03 |

## Escolhas feitas (o código não respondia)
1. **«Playlists Equilibradas» fica exatamente como era:** a única trava dela era o pular (o motor dela não é o dos rankings). Top #, fonte e os demais já podiam ser ligados e continuam podendo. A conferência do documento passou a recusar `skip` nessa receita também (antes só o Painel filtrava): mesma regra nos dois lugares.
2. ~~Limites numéricos intocados (`RECIPE_LIMITS`, pergunta aberta com o MJRP).~~ **Respondida em 2026-11-30 («1. tira»): os tetos saíram, ver «REQ-04» abaixo.** O que valia até então: o pedido da tela era segurado em pular + pegar até 15 (num «Top 10» o deslizador ia até 5; pular 8 → pegava até 7).
3. **O deslizador nunca vai abaixo do pular da receita** (como no «Deep cuts»: «as 3 + X»). Num «Top N» o mínimo é 0.
4. **Fonte ligada numa receita cuja fonte é «meu ranking» ou uma fonte própria (IA):** a tela só oferece Spotify, BestEverAlbums e Combinado, então a geração usa a que estiver marcada na tela e a fonte do bloco deixa de valer enquanto o ingrediente estiver ligado. É o que «ligado vale por cima do bloco» diz; o dono desliga o ingrediente para voltar à fonte do bloco.
5. **Receita nova:** nasce com o deslizador do pular só se pula do topo (como antes). Uma cópia mantém o que a original mostrava.
6. **«Gerar de novo» de playlists antigas** (feitas antes de a receita ter o pular): o deslizador abre no pular da receita, não em 3.
7. **Receitas do código «Top N» com «Fonte do ranking» ligada:** continua sem efeito (a fonte delas está no nome); a spec só pede o pular para elas. Fica anotado para o MJRP.
8. **Peso:** +65 B no script principal e cerca de +720 B depois da primeira tela (gzip). Os tetos de `scripts/bundle-budget.json` foram medidos de novo e ajustados pela regra do próprio arquivo (medido + 150 B), com a nota `//f102`.

## REQ-04 — o construtor sem tetos (2026-11-30, «1. tira»)
**O que saiu.** `RECIPE_LIMITS` (pular 0–10, pegar 1–10, pular + pegar até 15, curtas 0–300 s, longas 0–1800 s) e `maxSkipFor` deixaram de existir em `shared/content/recipeDefinition.js`. No lugar, só os pisos: `RECIPE_MINIMUMS` (pular 0, pegar 1, durações 0). A regra única entre blocos continua no mesmo validador: com as duas exclusões ligadas, `maxSeconds > minSeconds`, senão a definição é recusada inteira. Servidor (`server/`) e regras do Firestore não conferem esses números (conferido de novo com `git grep`): nada mudou lá.

| Módulo | O que muda |
|---|---|
| `shared/content/recipeDefinition.js` | pisos no lugar dos limites; a regra das durações; a guarda técnica |
| `public/js/screens/admin/RecipeBuilder.tsx`, `public/css/admin-skin.css` | pular e pegar: «− número +», o número é um campo de escrever, o «+» nunca desliga; cada duração: o deslizador de sempre e, ao lado, um campo em segundos; saem o medidor «pular + pegar: N de no máximo 15» e o aviso de «passa do limite» |
| `public/js/i18n/{pt,en}/admin.js` | as dicas perdem os tetos («0 a 10», «1 a 10», «0 a 5 minutos…»); saem `builder.meter` e `builder.over`; entram `builder.seconds` e `builder.inSeconds` |
| `public/js/models/recipeIngredients.js`, `BlockRecipeAlgorithm.js`, `TopNAlgorithm.js`, `RecipesPanel.tsx` | `skipTopOf` no lugar de `maxSkipFor`; `takeFor` e `skipFor` sem a soma de 15 |

**Escolhas feitas (o pedido não respondia).**
1. **Guarda técnica mantida, uma só:** o número precisa ser um inteiro que o JavaScript guarda exato (`Number.isSafeInteger`: recusa fração, infinito e o que passa de 2^53, cerca de 9 quatrilhões). Não é limite de produto: acima disso o número já não é o que foi escrito. Nada mais quebra com número grande: o motor corta a lista de faixas do álbum (`slice`), não faz laço pelo número.
2. **Como escrever um número maior:** o número entre o «−» e o «+» virou campo. O que não é inteiro a partir do piso (vazio, «2,5», letras, pegar 0) fica marcado em vermelho e não é usado; ao sair do campo volta o número em uso. O campo das durações é em segundos; o deslizador continua indo até 5 e 30 minutos e estica até o número escrito quando ele passa disso.
3. **«A prévia volta quando…» continua existindo**, com outro texto: agora só acontece quando a duração máxima não passa da mínima («A prévia volta quando a duração máxima passar da mínima»).
4. **Tela de Mistura, o que a pessoa ajusta: as faixas dela ficam.** Top # continua 1 a 10. O deslizador de pular continua indo até 10, mas **não encolhe mais com o Top #** (encolhia por causa do teto de 15 que saiu: num «Top 10» parava em 5; agora vai a 10). Efeito para quem usa: «Top 10 pulando 9» passa a dar da 10ª à 19ª faixa (antes era segurado em pular 5). Álbum com menos faixas entrega menos, como a tela já avisa.
5. **Receita construída além de 10:** o deslizador não conhece os álbuns antes de gerar, então segue a receita: vai do pular da receita até 10 ou, quando o pular da receita passa de 5, até 5 a mais que ele (receita que pula 12: de 12 a 17). Assim ele nunca nasce travado. O motor segura o pedido nessa mesma faixa (`skipFor`), nunca recusa. A mesma faixa aparece em «Configurar» › «começa em».
6. **Receita de blocos com Top # ligado e «pegar» acima de 10:** a tela de Mistura continua oferecendo 1 a 10. Sem ninguém mexer, roda o «pegar» do bloco (nenhum botão marcado); ao tocar num botão, vale o botão.
7. **A faixa de posições do deslizador (1 a 13) não mudou:** com pular + pegar acima de 13 ela mostra só as 13 primeiras (já era assim num «Top 10»). A frase acima dela diz as posições certas.
8. **F92 REQ-06** (os limites 0–10, 1–10, 15, 300) fica superado nos tetos por este REQ-04; o texto da F92 e o PRD entram no passo retroativo (TASK-05).

## Risks
- **REQ-04, sites abertos com a versão antiga** recusam (sozinha) uma receita salva acima dos tetos antigos, até recarregarem. Publicar o site antes de o dono salvar uma receita assim.
- **Sites abertos com a versão antiga** recusam (sozinha, sem derrubar as outras) uma receita de blocos salva com Top # ou fonte ligados, até recarregarem. Publicar o site antes de o dono ligar esses ingredientes.
- **Não conferido em navegador real nesta sessão** (pede a conta de super admin e o documento publicado): TASK-04.

## Test Strategy
Um teste por REQ, pelo serviço que a tela usa (`PlaylistGenerationService`) e pelo catálogo, mais a tela de Mistura com um catálogo entregue (sem ler documento nenhum) e o Painel com o armazém de teste. Nenhum teste abre Apple/Spotify nem toca o Firebase de produção.

| REQ | Teste |
|---|---|
| 01 | `test/shared/content/recipes.test.js`, `test/screens/admin/recipesModel.test.ts`, `test/screens/admin/RecipesPanel.test.tsx` |
| 02 | `test/algorithms/configureWithoutLocks.test.js` («REQ-02»), `test/screens/blend/Blend.configured.test.tsx` |
| 03 | `test/algorithms/configureWithoutLocks.test.js` («REQ-03»), `test/screens/blend/Blend.configured.test.tsx` |
| 04 | `test/shared/content/recipeDefinition.test.js` (o validador: sem teto, os pisos, a regra das durações, a guarda técnica), `test/screens/admin/RecipesPanel.test.tsx` (4 casos «F102 REQ-04»: o construtor), `test/algorithms/configureWithoutLocks.test.js` (2 casos «F102 REQ-04» e os de pular atualizados), `test/algorithms/blockRecipes.test.js` |

## Test plan
> Derivado dos REQ e dos `verified_by` do `spec.md`, escrito no conform de 2026-12-12 14:40; só reúne os testes que já existem, nenhum caso novo.

| REQ | Caso de teste | Critério / estado | Camada | Automatizado? |
|---|---|---|---|---|
| REQ-01 | sem teste declarado no `verified_by` do spec (a verificação é a prova no navegador ou a revisão, ver `tasks.md`) | — | — | não |
| REQ-02 | sem teste declarado no `verified_by` do spec (a verificação é a prova no navegador ou a revisão, ver `tasks.md`) | — | — | não |
| REQ-03 | sem teste declarado no `verified_by` do spec (a verificação é a prova no navegador ou a revisão, ver `tasks.md`) | — | — | não |
| REQ-04 | sem teste declarado no `verified_by` do spec (a verificação é a prova no navegador ou a revisão, ver `tasks.md`) | — | — | não |
