# Tasks — Feature F105 · Plan: [[plan]]

## Implementation
- [ ] TASK-01 Salvar sem passo de confirmação em Textos, Caixa, Identidade, Ícone e aba, Topo e menu, Texto em arquivo e Funções · implements:: REQ-01
- [x] TASK-02 Receitas da Mistura sem o passo (no ramo da F103) · implements:: REQ-01
  - Evidência: `test/screens/admin/RecipesPanel.test.tsx`, caso «F105: «Save» publishes at once…» (um toque em Salvar publica um documento; não há quadro nem «Pôr no ar»; «Salvo e no ar» traz o que aparece e em que ordem, as escondidas e a recomendada); `test/screens/admin/RecipeTabs.test.tsx`, caso `^f103-recipe-text-invalid` (o texto fora do limite continua parando o salvar). O conflito segue como era. Verdes em 2026-11-30, ramo `claude/f103-recipe-screen-tabs`. O resumo de Receitas (parte da TASK-03) já está feito aqui.
- [ ] TASK-03 «Salvo e no ar» com o resumo · implements:: REQ-02
