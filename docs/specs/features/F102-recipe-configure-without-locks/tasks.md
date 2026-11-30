# Tasks — Feature F102: Configurar uma receita sem travas, para o super admin · Plan: [[plan]]

## Implementation
- [x] TASK-01 tirar as travas de Configurar (`ingredientBlocked`, `shownFits`, a conferência do documento) exceto `mjrp-balanced-cascade` · implements:: REQ-01
  - Evidência: `test/screens/admin/recipesModel.test.ts` (3 casos «F102 REQ-01»), `test/screens/admin/RecipesPanel.test.tsx` (2 casos «F102 REQ-01» e o de «Configure» atualizado), `test/shared/content/recipes.test.js` (2 casos «F102 REQ-01»). Verdes em 2026-11-30.
- [x] TASK-02 «Quantas pular» nos motores do código · implements:: REQ-02
  - Evidência: `test/algorithms/configureWithoutLocks.test.js` (8 casos «REQ-02»: os três «Top N», o limite, o catálogo, a memória para «gerar de novo»), `test/screens/blend/Blend.configured.test.tsx` (2 casos «REQ-02»: o deslizador na tela e o que vai para a geração). Verdes em 2026-11-30.
- [x] TASK-03 «Quantas por álbum» e «Fonte do ranking» por cima dos blocos · implements:: REQ-03
  - Evidência: `test/algorithms/configureWithoutLocks.test.js` (7 casos «REQ-03»: não mostrado valem os blocos; mostrado vale a escolha; o limite; a receita feita pelo dono; a exceção das Playlists Equilibradas), `test/screens/blend/Blend.configured.test.tsx` (2 casos «REQ-03»). Verdes em 2026-11-30.
- [x] TASK-06 o construtor sem tetos: o validador só com os pisos e a regra das durações, os campos de escrever o número, as dicas e os avisos sem os tetos antigos, a tela de Mistura sem a soma de 15 · implements:: REQ-04
  - Evidência: `test/shared/content/recipeDefinition.test.js` (6 casos de «the numbers of a recipe»: o que os tetos recusavam passa; os pisos; a regra das durações; a guarda técnica), `test/shared/content/recipes.test.js` (1 caso «F102 REQ-04» e o da recusa atualizado), `test/screens/admin/RecipesPanel.test.tsx` (4 casos «F102 REQ-04»: salvar pular 11 e pegar 6; escrever o número; as durações em segundos; nenhuma dica cita teto, nos dois idiomas), `test/screens/admin/recipesModel.test.ts`, `test/algorithms/configureWithoutLocks.test.js` (2 casos «F102 REQ-04» e os do pular atualizados), `test/algorithms/blockRecipes.test.js`, `test/screens/blend/Blend.configured.test.tsx` (o deslizador vai a 10 num «Top 10»). Verdes em 2026-11-30; portão da publicação rodado sem publicar (ver `docs/log.md`).

## Depois da construção (não feito nesta sessão)
- [ ] TASK-04 conferir num navegador real: Painel › Receitas da Mistura › «Configurar» (nenhuma caixa desligada fora o pular das Playlists Equilibradas) e a tela de Mistura com uma receita de cada tipo configurada · implements:: REQ-01, REQ-02, REQ-03
  - Por que ficou: pede a conta de super admin e o documento publicado; os testes desta sessão não tocam o Firebase de produção.
- [ ] TASK-05 passo retroativo da via rápida: PRD, o texto da tela no inventário de copy e o que mais a cascata de documentação pedir. Do REQ-04: o `info-arch.md` do construtor (BLD-04 a BLD-06 e o estado «fora dos limites») já foi acertado; faltam o REQ-06 da F92 (cita os tetos) e o PRD · implements:: REQ-01, REQ-04
- [ ] TASK-07 conferir num navegador real o construtor sem tetos (escrever pular 12 e pegar 25, uma duração de 1 hora, a recusa da máxima abaixo da mínima) e, na tela de Mistura, o deslizador de uma receita que pula 12 · implements:: REQ-04
  - Por que ficou: mesma razão da TASK-04 (pede a conta de super admin e o documento publicado).
