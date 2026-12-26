# Plan — Feature F117 · Spec: [[spec]]

**Approved**: via rápida; fechada a pedido do MJRP em 2026-12-26 («Pode por favor atualizar tudo e fechar»), depois do merge na main.

## Architecture Approach
Uma regra pura nova no motor (`algorithms/rankGrouping.js`, `orderByRank`) e um modelo puro das rodadas (`models/rankRounds.js`), usados pelo motor e pela tela. O vocabulário do legado mora em `shared/content/recipeDefinition.js` (`LEGACY_GROUPINGS`, `groupingOfNow`), lido pelo motor, pelas escolhas da tela e pela validação do Painel. A tela só ganha o quadro dos temperos no passo 4.

## Technical Design
Ver «Onde cada coisa mora» e «Decisões de construção».

## Dependencies
Nenhuma nova. Ícones que já existem (`GitMerge`, `Layers`).

## Documents Consulted
`docs/specs/behavior.md` § Mistura (`^blend-ingredients-by-recipe`); `docs/specs/info-arch.md` § passo 3/4 da Mistura; `docs/specs/constitution.md` (complexidade 10 por função, casts só no react-bridge).

O passo retroativo, declarado em 2026-12-26:

- `docs/specs/constitution.md`: sem mudança.
- `docs/specs/behavior.md`: atualizado.
- `docs/specs/info-arch.md`: atualizado (em 2026-12-26).
- `docs/specs/arch.md`: sem mudança.
- `docs/specs/data-model.md`: sem mudança.
- `docs/specs/tech-stack.md`: sem mudança.
- `docs/specs/design-system.md`: sem mudança.
- `docs/wiki/` (a wiki do projeto): sem mudança.

## Risks & Considerations
- Dados gravados com os valores antigos (receitas do Painel, partidas, lotes de playlists): tratados por `groupingOfNow` em todos os pontos de leitura; a validação ainda aceita os valores antigos.
- As provas de paridade de tela (Blend, Regenerar) mudam no passo 4: os cenários tocados ficam inteiros em `blendAfterF117.json` e `regenerateAfterF117.json`, e um teste prova que, fora das páginas, só mudou o «artist_rank» entregue à geração (agora «flat_ranked») e os rótulos dos toques novos.
- O corpus de ouro muda só nos casos «artist_rank» e «ranked_interleave» (o sufixo do título e a ordem do legado); «by_album» e «flat_ranked» ficaram iguais byte a byte.

## Onde cada coisa mora

| O quê | Arquivo | Requisito |
|---|---|---|
| A ordem de «By Ranking» com os temperos (`orderByRank`) | `public/js/algorithms/rankGrouping.js` | REQ-02, REQ-03 |
| As rodadas e o tamanho do bloco (`roundsOf`, `blockSizeFor`) | `public/js/models/rankRounds.js` | REQ-02 |
| O motor lê o agrupamento como é agora (`groupingAsked`) e passa os temperos; o artista pelo álbum de origem (`originAlbumId`) | `public/js/algorithms/TopNAlgorithm.js`, `BlockRecipeAlgorithm.js` | REQ-02, REQ-03, REQ-05 |
| O legado (`LEGACY_GROUPINGS`, `groupingOfNow`) e a validação | `shared/content/recipeDefinition.js`, `shared/content/recipes.js` | REQ-05 |
| As escolhas (`spreadArtists`, `blockSize`, `blockSizesOf`), `configOf`, `choicesOf`, `startsOf` | `public/js/models/recipeIngredients.js` | REQ-01, REQ-04, REQ-05 |
| Lembrar os temperos com as playlists | `public/js/services/PlaylistGenerationService.js` | REQ-04 |
| O quadro `RankSeasonings` e a frase das rodadas (`roundsSayOf`) | `public/js/ui/recipe/RecipeSteps.tsx` | REQ-01, REQ-04 |
| As frases `ui.recipe.grouping.spread.*`, `block.*`, a nova descrição de «By Album» | `public/js/i18n/pt/ui.js`, `public/js/i18n/en/ui.js` | REQ-01 |

## Decisões de construção
- **Bloco = faixas seguidas do mesmo álbum dentro da rodada.** O motor já entrega as faixas álbum depois de álbum, da melhor para a pior, com `_rank`; a rodada de uma faixa é `min(rodadas, ⌈rank/N⌉)`, com `rodadas = ⌊Top/N⌋`.
- **Espalhar artistas revezando blocos**, não faixas: com N = 1 é exatamente o Interleave de antes.
- **Os temperos vão só quando mudam algo**, para não mudar a configuração (e as provas) de quem não os usa.
- **Conserto de passagem:** `_getArtistName` procurava `_originAlbumId`, que ninguém grava; o certo é `originAlbumId`. Sem isso o fallback para o artista do álbum nunca funcionava.

## Como se prova
- Motor: `test/algorithms/rankGrouping.test.js` (os dois exemplos do MJRP, N = 1, N = Top, álbum curto, espalhar, legado); `test/models/rankRounds.test.js`.
- Tela: `test/ui/recipe/RankSeasonings.test.tsx`; painel de gerar de novo nos testes de receita e de «base e ajuste».
- Paridade: `Blend.sameAsBefore` e `RegeneratePanel.sameAsBefore` com os arquivos F117 e os testes de «o que mudou de propósito».
- No navegador: Chromium, página de teste local com o CSS do site (capturas no PR). WebKit no Mac.

## Test plan

| REQ | Caso de teste | Critério / estado | Camada | Automatizado? |
|---|---|---|---|---|
| REQ-01 | RankSeasonings «offers By Album, By Ranking and Shuffle» | `behavior#^blend-rank-seasonings` | componente | sim |
| REQ-02 | rankGrouping «example 1», «example 2», «a block of 1», «as big as the top», «fewer tracks»; rankRounds | idem | motor | sim |
| REQ-03 | rankGrouping «Espalhar artistas» (3 casos) | idem | motor | sim |
| REQ-04 | RankSeasonings (switch, blocos, frase); recipeIngredients F117; RegeneratePanel.recipe | idem | componente / modelo | sim |
| REQ-05 | recipeDefinition (legado); rankGrouping legado; recipes.promise legado; RegeneratePanel «abre em By Ranking» | idem | modelo / motor / tela | sim |
