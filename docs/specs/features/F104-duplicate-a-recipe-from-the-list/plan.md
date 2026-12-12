# Plan — Feature F104: Duplicar uma receita direto da lista · Spec: [[spec]]
**Approved**: not a gate (via rápida; o MJRP julga)

## Architecture Approach
Via rápida: construído antes, este plano diz o que foi feito. A mudança fica na linha da lista, no modelo e no gancho de estado da seção; o construtor, os limites dos blocos e os textos de dica dele não foram tocados (o ramo `claude/f102-builder-without-limits` mexe neles).

Duplicar é uma operação pura do rascunho da lista (`public/js/screens/admin/recipesModel.ts`), como mover, mostrar e recomendar: a tela só chama. A cópia entra no rascunho e vai ao ar pelo «Salvar» que já existe (a confirmação, o validador do documento e o conflito são os mesmos).

## Technical Design
- `duplicateRecipe(draft, id, mark, codeBlocks)` (modelo): monta a cópia com `copyOf` (o mesmo do construtor), dá a ela um id novo com `addRecipe` (`nextRecipeId`: `blocks-<n>`, um a mais que o maior já usado) e a põe logo abaixo da original. Nasce escondida, «nova · não salva», com a mesma aparência, os mesmos ingredientes mostrados, os mesmos começos e os mesmos blocos.
- Os blocos de uma receita do código: `codeBlocksOf(id)` em `public/js/algorithms/recipeCatalog.js` lê a definição fixa da própria classe da receita (a `static definition` das «Top N», F92 REQ-05) e a passa pelo validador dos blocos. Nada foi derivado de novo. A «Playlists Equilibradas do Zé» não tem definição: devolve `null`, e a linha dela não tem «Duplicar» e diz por quê.
- O Painel recebe essa função como dependência (`RecipesDeps.codeBlocks`, ligada em `adminPanel.ts`): o modelo continua puro.
- O nome: «<nome> (cópia)» e «<name> (copy)», a marca que já existia (`admin.recipes.copyMark`). Se esse nome já está na lista, vira «(cópia 2)», «(cópia 3)»…, o mesmo número nos dois idiomas. Um nome no limite de 80 caracteres é cortado para a marca caber (senão o salvar recusaria).
- «Tirar a cópia» (achado P1 da crítica de UX do protótipo): `removeCopy(draft, id)` tira do rascunho só uma cópia feita nesta visita e ainda não salva (`isNew` e `isCopy`); as outras mudanças ficam. Depois de salva, a cópia é uma receita como as outras (nunca apagada, só escondida). Uma cópia que virou a recomendada fica até outra ser recomendada.
- A lista cheia (40 receitas, o limite do documento): «Duplicar» fica desligado e diz o motivo.
- Um começo no agrupamento «embaralhar» não passa para a cópia: uma receita de blocos não embaralha.
- A linha (`RecipesPanel.tsx`): dois componentes pequenos, `Duplicate` e `RemoveCopy`, ao lado de «Configurar»; a frase lida em voz alta sob a lista diz o que aconteceu.
- Textos novos em `public/js/i18n/{pt,en}/admin.js`: `admin.recipes.duplicate`, `duplicateOf`, `duplicateNo`, `duplicateFull`, `removeCopy`, `removeCopyOf`, `removeCopyHeld`, `said.duplicated`, `said.removed`.
- Testes: `test/screens/admin/recipesDuplicate.test.tsx` (modelo e tela, por requisito).

## Dependencies
F92 (as receitas de blocos, o Painel das receitas, a definição fixa das «Top N»); F102 (Configurar sem travas: a cópia de uma «Top N» mostra o «Top #» e a tela manda na quantidade, como na original).

## Documents Consulted
`docs/specs/features/F104-duplicate-a-recipe-from-the-list/spec.md`; `shared/content/recipes.js`, `shared/content/recipeDefinition.js` (só leitura); `public/js/algorithms/` (as classes das «Top N», `recipeCatalog.js`); a crítica de UX do protótipo (recebida da sessão que orquestra).

A declarar no passo retroativo, um a um («atualizado» ou «sem mudança»): `arch.md`, `data-model.md`, `tech-stack.md`, `constitution.md`, `design-system.md`, `behavior.md`.

## Risks & Considerations
- A cópia da «Top N pelo meu ranking» (`top-n-user`) não se comporta igual à original num álbum que a pessoa não ranqueou: a original cai na ordem do álbum; uma receita de blocos nunca conta faixa sem dado (regra fixa dos blocos, F92). As cópias de «por popularidade» e «por aclamação» se comportam como as originais. Decisão do MJRP: aceitar, ou tirar o «Duplicar» dessa receita.
- A cópia de uma «Top N» nasce com «pegar 3» nos blocos (a definição fixa); como ela mostra o «Top #», a quantidade escolhida na tela de Mistura continua valendo, como na original.
- O ramo `claude/f102-builder-without-limits` mexe em `RecipeBuilder.tsx`, `recipeDefinition.js`, `recipeIngredients.js` e nas dicas de `admin.js`: este ramo não toca nesses trechos; as chaves novas ficam junto de `admin.recipes.close`.
- A prova num navegador real (regra do `AGENTS.md`) não foi feita nesta sessão: o Painel pede a entrada do administrador, e os testes não tocam o Firebase de produção. Fica para o juiz, na prévia.

## Test plan
> Derivado dos REQ e dos `verified_by` do `spec.md`, escrito no conform de 2026-12-12 14:40; só reúne os testes que já existem, nenhum caso novo.

| REQ | Caso de teste | Critério / estado | Camada | Automatizado? |
|---|---|---|---|---|
| REQ-01 | sem teste declarado no `verified_by` do spec (a verificação é a prova no navegador ou a revisão, ver `tasks.md`) | — | — | não |
| REQ-02 | sem teste declarado no `verified_by` do spec (a verificação é a prova no navegador ou a revisão, ver `tasks.md`) | — | — | não |
