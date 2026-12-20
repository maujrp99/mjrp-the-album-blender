# Tasks — Feature F117 · Plan: [[plan]]
**Approved**: pendente — via rápida, o MJRP julga a tela.

## Pre-Implementation
- [x] TASK-00 a análise dos quatro agrupamentos a partir do código (`TopNAlgorithm._applyGrouping`), rodada com séries de exemplo; os dois exemplos conferidos pelo MJRP · implements:: REQ-01, REQ-02, REQ-03

## Implementation
- [x] TASK-01 o legado e a validação · implements:: REQ-05 · `shared/content/recipeDefinition.js`, `shared/content/recipes.js`
- [x] TASK-02 o motor: `rankGrouping.js`, `rankRounds.js`, `TopNAlgorithm.js`, `BlockRecipeAlgorithm.js`, `PlaylistGenerationService.js` · implements:: REQ-02, REQ-03, REQ-05
- [x] TASK-03 as escolhas e a tela: `recipeIngredients.js`, `RecipeSteps.tsx` (`RankSeasonings`), as frases em pt e en · implements:: REQ-01, REQ-04
- [x] TASK-04 as provas de paridade: cenários, `blendAfterF117.json`, `regenerateAfterF117.json`, as capturas em `reports/evidence/F117/`, o corpus de ouro regravado · implements:: REQ-01, REQ-05

## Verification
- [x] TASK-05 suíte inteira, `tsc` e `eslint` sem erro · implements:: REQ-01, REQ-02, REQ-03, REQ-04, REQ-05
- [x] TASK-06 Chromium: página de teste local com o CSS do site, 1280 e 390, o switch, os blocos e a frase · implements:: REQ-01, REQ-04
- [ ] TASK-07 o juiz da via rápida: o MJRP olha a tela · implements:: REQ-01, REQ-02, REQ-03, REQ-04 · waiting:: human — Human track · action:: o MJRP confere no Mac (WebKit) e dá o OK; o merge pede o Touch ID dele

## Documentation
- [x] TASK-08 spec, plan e tasks; S-88; `docs/specs/behavior.md` (`^blend-rank-seasonings`) e `docs/specs/info-arch.md` (passo 4) · implements:: REQ-01, REQ-02, REQ-03, REQ-04, REQ-05
- [ ] TASK-09 os critérios de aceite da S-88, do estado que o MJRP julgar · implements:: REQ-01, REQ-02, REQ-03, REQ-04, REQ-05 · waiting:: human
