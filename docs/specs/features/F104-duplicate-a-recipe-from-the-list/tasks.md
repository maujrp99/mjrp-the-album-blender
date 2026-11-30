# Tasks — Feature F104: Duplicar uma receita direto da lista · Plan: [[plan]]
**Approved**: not a gate (via rápida; o MJRP julga)

## Implementation
- [x] TASK-01 «Duplicar» na linha, a cópia logo abaixo, escondida · evidência: `duplicateRecipe` em `public/js/screens/admin/recipesModel.ts` (id novo por `nextRecipeId`, logo abaixo da original, escondida, «nova · não salva», «(cópia)» / «(copy)», mesma aparência, ingredientes, começos e blocos; nome no limite cortado para a marca caber); `duplicate` em `public/js/screens/admin/useRecipes.ts`; o botão `Duplicate` em `public/js/screens/admin/RecipesPanel.tsx`; vai ao ar só com o «Salvar» que já existe; `test/screens/admin/recipesDuplicate.test.tsx` («REQ-01», modelo e tela) · implements:: REQ-01
- [x] TASK-02 as «Top N» duplicam em blocos; a do Zé sem «Duplicar», com o porquê · evidência: `codeBlocksOf` em `public/js/algorithms/recipeCatalog.js` (a definição fixa da classe, sem derivar de novo), ligada em `public/js/screens/admin/adminPanel.ts`; `blocksToCopy` no modelo; a linha da `mjrp-balanced-cascade` sem botão e com «Não dá para duplicar: esta receita não é feita de blocos.»; `test/screens/admin/recipesDuplicate.test.tsx` («REQ-02», modelo e tela) · implements:: REQ-02
- [x] TASK-03 (crítica de UX do protótipo, P1) «Tirar a cópia» numa cópia ainda não salva, sem descartar as outras mudanças · evidência: `removeCopy` e `isUnsavedCopy` no modelo; `removeCopy` no gancho; o botão `RemoveCopy` na linha (some depois de salvar; desligado enquanto a cópia é a recomendada); o mesmo arquivo de teste («the names of the copies and taking an unsaved copy off», «Remove the copy») · implements:: REQ-01
- [x] TASK-04 (crítica de UX do protótipo, P2) duplicar a mesma receita duas vezes numera o nome: «(cópia 2)», «(cópia 3)» · evidência: `copyNames` no modelo (o mesmo número nos dois idiomas; cabe no limite do nome); o mesmo arquivo de teste · implements:: REQ-01

## Verification
- [x] os testes da feature e a suíte inteira, o lint e os tipos, e o orçamento de peso medido no molde da publicação (números na entrada do `docs/log.md`)
- [ ] a tela num navegador real (a prévia; o Painel pede a entrada do administrador) — do juiz
- [ ] passo retroativo: os documentos (`design-system.md`, `behavior.md`) e o protótipo da F103, depois do OK do MJRP
