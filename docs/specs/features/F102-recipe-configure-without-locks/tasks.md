# Tasks — Feature F102: Configurar uma receita sem travas, para o super admin · Plan: [[plan]]

## Implementation
- [x] TASK-01 tirar as travas de Configurar (`ingredientBlocked`, `shownFits`, a conferência do documento) exceto `mjrp-balanced-cascade` · implements:: REQ-01
  - Evidência: `test/screens/admin/recipesModel.test.ts` (3 casos «F102 REQ-01»), `test/screens/admin/RecipesPanel.test.tsx` (2 casos «F102 REQ-01» e o de «Configure» atualizado), `test/shared/content/recipes.test.js` (2 casos «F102 REQ-01»). Verdes em 2026-11-30.
- [x] TASK-02 «Quantas pular» nos motores do código · implements:: REQ-02
  - Evidência: `test/algorithms/configureWithoutLocks.test.js` (8 casos «REQ-02»: os três «Top N», o limite, o catálogo, a memória para «gerar de novo»), `test/screens/blend/Blend.configured.test.tsx` (2 casos «REQ-02»: o deslizador na tela e o que vai para a geração). Verdes em 2026-11-30.
- [x] TASK-03 «Quantas por álbum» e «Fonte do ranking» por cima dos blocos · implements:: REQ-03
  - Evidência: `test/algorithms/configureWithoutLocks.test.js` (7 casos «REQ-03»: não mostrado valem os blocos; mostrado vale a escolha; o limite; a receita feita pelo dono; a exceção das Playlists Equilibradas), `test/screens/blend/Blend.configured.test.tsx` (2 casos «REQ-03»). Verdes em 2026-11-30.

## Depois da construção (não feito nesta sessão)
- [ ] TASK-04 conferir num navegador real: Painel › Receitas da Mistura › «Configurar» (nenhuma caixa desligada fora o pular das Playlists Equilibradas) e a tela de Mistura com uma receita de cada tipo configurada · implements:: REQ-01, REQ-02, REQ-03
  - Por que ficou: pede a conta de super admin e o documento publicado; os testes desta sessão não tocam o Firebase de produção.
- [ ] TASK-05 passo retroativo da via rápida: PRD, o texto da tela no inventário de copy e o que mais a cascata de documentação pedir
