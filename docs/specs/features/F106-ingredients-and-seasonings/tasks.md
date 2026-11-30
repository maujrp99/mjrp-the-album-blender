# Tasks — Feature F106 · Plan: [[plan]]

## Pre-Implementation
- [x] a rodada de protótipo (mjrp-designing-ui) com a crítica de UX antes de ir ao MJRP · `design/proposals/f106-ingredients-and-seasonings/compare.html`
- [x] o MJRP aprova uma opção do protótipo · 2026-11-30 16:07, «v2 da tela aprovado! pode implementar pls» (`docs/specs/info-arch.md` § Protótipos aprovados)

## Implementation
- [x] TASK-01 a regra em negrito no cabeçalho · implements:: REQ-01 · `RecipesRule` (`public/js/screens/admin/RecipesPanel.tsx`), `.rcp-rule` (`public/css/admin-skin.css`) · teste: `test/screens/admin/RecipeBaseAndAdjustment.test.tsx` (`^f106-panel-rule`)
- [x] TASK-02 Ingredientes e Temperos nas três telas · implements:: REQ-02 · Mistura: `public/js/ui/recipe/RecipeSteps.tsx`, `public/js/screens/blend/Blend.tsx` (cinco passos) · «Configurar»: `public/js/screens/admin/RecipeQuestions.tsx` · construtor: `public/js/screens/admin/RecipeBuilder.tsx` · testes: `test/screens/blend/Blend.ingredientsAndSeasonings.test.tsx` (`^f106-blend-top`, `-base-fixed`, `-ze`, `-no-seasonings`), `test/screens/admin/RecipeBaseAndAdjustment.test.tsx` (`^f106-panel-config-top`, `-config-ze`, `^f106-builder-bottom`, `-builder-length`)
- [x] TASK-03 os textos seguem a fonte e a prioridade; o início segue o bloco · implements:: REQ-03 · `public/js/models/recipeWords.js`, `baseOf` (`public/js/algorithms/recipeCatalog.js`), `startsOf` (`public/js/models/recipeIngredients.js`) · testes: `Blend.ingredientsAndSeasonings.test.tsx` (`^f106-blend-bottom`, `-skip-top`, `-start-follows-block`), `RecipeBaseAndAdjustment.test.tsx` (`^f106-panel-config-bottom`, o bloco pega 5)

## Verification
- [x] lint, tipos e a suíte inteira (488 arquivos, 6736 testes) · o orçamento de peso medido de novo (`scripts/bundle-budget.json`, nota `//f106`)
- [x] reconferência visual independente (juiz separado) da tela de Mistura e do Painel contra os dois arquivos v2, a 1280 e a 390 · evidência: reports/audits/2026-11-30-mjrpalbumblender-v0-visual-parity-recheck-f106.md (segunda passada em 15cb5f3: pass, p0 0, p1 0, p2 1)
