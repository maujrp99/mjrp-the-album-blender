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
2. **Limites numéricos intocados** (`RECIPE_LIMITS`, pergunta aberta com o MJRP). O que a pessoa pede na tela é **segurado** neles, nunca recusado: pular + pegar até 15. Num «Top 10» o deslizador vai até 5. Numa receita de blocos com Top # ligado, o pular da receita é preservado e o Top # é que cede (pular 8 → pega até 7).
3. **O deslizador nunca vai abaixo do pular da receita** (como no «Deep cuts»: «as 3 + X»). Num «Top N» o mínimo é 0.
4. **Fonte ligada numa receita cuja fonte é «meu ranking» ou uma fonte própria (IA):** a tela só oferece Spotify, BestEverAlbums e Combinado, então a geração usa a que estiver marcada na tela e a fonte do bloco deixa de valer enquanto o ingrediente estiver ligado. É o que «ligado vale por cima do bloco» diz; o dono desliga o ingrediente para voltar à fonte do bloco.
5. **Receita nova:** nasce com o deslizador do pular só se pula do topo (como antes). Uma cópia mantém o que a original mostrava.
6. **«Gerar de novo» de playlists antigas** (feitas antes de a receita ter o pular): o deslizador abre no pular da receita, não em 3.
7. **Receitas do código «Top N» com «Fonte do ranking» ligada:** continua sem efeito (a fonte delas está no nome); a spec só pede o pular para elas. Fica anotado para o MJRP.
8. **Peso:** +65 B no script principal e cerca de +720 B depois da primeira tela (gzip). Os tetos de `scripts/bundle-budget.json` foram medidos de novo e ajustados pela regra do próprio arquivo (medido + 150 B), com a nota `//f102`.

## Risks
- **Sites abertos com a versão antiga** recusam (sozinha, sem derrubar as outras) uma receita de blocos salva com Top # ou fonte ligados, até recarregarem. Publicar o site antes de o dono ligar esses ingredientes.
- **Não conferido em navegador real nesta sessão** (pede a conta de super admin e o documento publicado): TASK-04.

## Test Strategy
Um teste por REQ, pelo serviço que a tela usa (`PlaylistGenerationService`) e pelo catálogo, mais a tela de Mistura com um catálogo entregue (sem ler documento nenhum) e o Painel com o armazém de teste. Nenhum teste abre Apple/Spotify nem toca o Firebase de produção.

| REQ | Teste |
|---|---|
| 01 | `test/shared/content/recipes.test.js`, `test/screens/admin/recipesModel.test.ts`, `test/screens/admin/RecipesPanel.test.tsx` |
| 02 | `test/algorithms/configureWithoutLocks.test.js` («REQ-02»), `test/screens/blend/Blend.configured.test.tsx` |
| 03 | `test/algorithms/configureWithoutLocks.test.js` («REQ-03»), `test/screens/blend/Blend.configured.test.tsx` |
