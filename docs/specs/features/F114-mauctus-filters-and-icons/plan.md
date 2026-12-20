# Plan — Feature F114 · Spec: [[spec]]

**Approved**: MJRP, 2026-12-19 19:02, com o protótipo v3.

## Architecture Approach
Só a camada de tela (React) e os ícones (dados). A barra recebe os mesmos `filterGroups`; desde o REQ-10 o valor de um grupo pode ser uma lista: a barra passa um valor como texto (como antes) e dois ou mais como lista, e os modelos de filtro (`models/seriesFilter.js`, `models/inventoryFilter.js`, `services/SavedPlaylistsFilterService.js`) aceitam os dois. Em Album Series, duas ou mais séries vão à página de todas com `filters.series`.

## Technical Design
- `ui/FilterToolbar.tsx` reescrita: etiquetas, contagem, busca recolhida, `FilterPanel` (popover no computador; o mesmo conteúdo na folha do celular), botões de ícone (`IconButton`), e um espaço `extra` para os botões de cada tela.
- `utils/iconShapes.js`: os ícones novos copiados da Lucide (funil, chevrons de recolher, reticências, lápis, lixeira 2).
- Playlists: `SeriesGroup.tsx` ganha a seta; o estado de recolhido em `SavedPlaylists.tsx` (o mesmo `Folding` da F113, extraído para `ui/folding.ts`).
- Album Series: `FoldAll` sai de cima dos grupos e entra como ícone no `extra` da barra.
- Acervo: `Header.tsx` (segmentado), `Filters.tsx` passa a usar a barra comum, `Grid` em seções por situação, `CollectionActions` dividido em «Montar série» e «Mais ações».

## Dependencies
Nenhuma nova. Parte de PR 5 (F110) e PR 7 (F113) mesclados no ramo.

## Documents Consulted
Protótipo v3; `mauctus-personal-finance/apps/web/src/elevar/engine.ts` (`fbar`) e `docs/wiki/harness/controls.md` § Ícones e Chip de filtro, no Mac do MJRP.

## Risks & Considerations
- As provas de paridade com as telas antigas (`*.sameAsBefore`) dirigem os seletores velhos: os cenários passam a dirigir a barra nova por um ajudante, e a barra sai das duas páginas antes de comparar (a diferença decidida), como a F113 fez.
- Peso do script: a barra nova substitui a velha; o teto roda no merge.

## Test plan
| Requisito | O que prova | Onde |
|---|---|---|
| REQ-01 | A busca num ícone que abre o campo no lugar e o mesmo elemento enquanto a tela vive; o funil com a contagem abre o painel; Esc e o clique fora fecham | `test/ui/FilterToolbar.test.tsx`; `reports/evidence/F114/mauctus-bar-run.txt` |
| REQ-02 | Até 8 valores, botões com `aria-pressed`; acima, «Buscar …» e a lista A–Z com o marcado no topo | `test/ui/FilterToolbar.test.tsx` |
| REQ-03 | As etiquetas com ✕ e «Limpar tudo»; a folha do celular | `test/ui/FilterToolbar.test.tsx` |
| REQ-04 | Os botões de ícone de 36 px com nome e dica | `test/ui/FilterToolbar.test.tsx`; `reports/evidence/F114/mauctus-bar-run.txt` |
| REQ-05 | Playlists: a seta da série, «Recolher tudo», a lixeira neutra | `test/screens/saved-playlists/SavedPlaylists.fold.test.tsx` |
| REQ-06 | Album Series: o recolher no ícone, editar e excluir como ícones neutros | `test/screens/albums/Albums.toolbar.test.tsx`; `test/screens/albums/SeriesGroups.fold.test.tsx` |
| REQ-07 | Acervo: o segmentado com a contagem, as seções por situação, «Recolher tudo», «Mais ações» | `test/screens/inventory/Inventory.mauctusBar.test.tsx`; `reports/evidence/F114/mauctus-bar-run.txt` |
| REQ-08 | «Recolher todas» e a seta de cada série (da F113) | `test/screens/albums/SeriesGroups.fold.test.tsx`; `test/screens/albums/Albums.toolbar.test.tsx` |
| REQ-09 | A lista de séries do filtro em ordem alfabética (da F113) | `test/screens/albums/Albums.toolbar.test.tsx` |
| REQ-10 | Vários valores por grupo: marcar, desmarcar, uma etiqueta por valor; os modelos aceitam lista; duas séries em Album Series | `test/ui/FilterToolbar.many.test.tsx`; `test/models/filtersMany.test.js`; `test/screens/albums/Albums.toolbar.test.tsx`; `reports/evidence/F114/mauctus-bar-run.txt` |
| REQ-11 | A página de uma série, pelo endereço e pelo filtro, com o nome, editar e excluir no cabeçalho | `test/screens/albums/Albums.toolbar.test.tsx`; `reports/evidence/F114/mauctus-bar-run.txt` |
| Paridade | Tudo o que não mudou desenha como antes | `test/screens/*/…sameAsBefore.test.tsx` |
