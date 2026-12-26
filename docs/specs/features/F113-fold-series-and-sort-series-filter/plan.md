# Plan — Feature F113 · Spec: [[spec]]

**Approved**: via rápida; fechada a pedido do MJRP em 2026-12-26 («Pode por favor atualizar tudo e fechar»), depois do merge na main.

Via rápida, mudança pequena, só na tela de séries de álbuns.

## Architecture Approach
Só a camada de tela (React); nenhum modelo, store, serviço ou dado muda. O controlador da sessão (`SeriesController.js`) não é tocado.

## Technical Design
Ver «Onde cada coisa mora» e «Decisões de construção» abaixo.

## Dependencies
Nenhuma nova. Ícones que já existem (`ChevronDown`, `ChevronRight`, `UpChevron`).

## Documents Consulted
`docs/specs/behavior.md` § Biblioteca de séries; `docs/specs/info-arch.md` § /albums; `docs/specs/constitution.md` (complexidade 10 por função: o estado foi para `useFolding`).

O passo retroativo, declarado em 2026-12-26:

- `docs/specs/constitution.md`: sem mudança.
- `docs/specs/behavior.md`: atualizado.
- `docs/specs/info-arch.md`: atualizado.
- `docs/specs/arch.md`: sem mudança.
- `docs/specs/data-model.md`: sem mudança.
- `docs/specs/tech-stack.md`: sem mudança.
- `docs/specs/design-system.md`: sem mudança.
- `docs/wiki/` (a wiki do projeto): sem mudança.

## Risks & Considerations
- A prova de paridade com a tela antiga (`Albums.sameAsBefore`) mudaria em todo cenário: a diferença é decidida e posta numa forma canônica, com o resto comparado à letra.
- Peso: alguns centos de bytes no script da tela de álbuns; o teto de peso roda no merge.

## Onde cada coisa mora

| O quê | Arquivo | Requisito |
|---|---|---|
| O estado de recolhido (`Folding`: todas, com exceções), `useFolding`, o botão `FoldAll` e a ordem alfabética das séries do filtro (`byLabel`) | `public/js/screens/albums/Albums.tsx` | REQ-01, REQ-02 |
| A seta do cabeçalho (`FoldButton`) e o grupo recolhido (só o cabeçalho), na grade e na lista | `public/js/screens/albums/SeriesGroups.tsx` | REQ-01 |
| As frases `albums.series.collapse`, `expand`, `collapseAll`, `expandAll` | `public/js/i18n/pt/albums.js`, `public/js/i18n/en/albums.js` | REQ-01 |

## Decisões de construção
- **O estado mora na tela, não nos grupos.** A lista de grupos é redesenhada a cada aviso do controlador (nova `key`), então o recolhido fica em `Albums` e passa a `SeriesGroups` por `isFolded`; não vai para o controlador nem para o navegador.
- **Todas com exceções.** «Recolher todas» liga `all` e zera as exceções; a seta de uma série a põe ou tira das exceções. O botão diz «Expandir todas» quando todas as séries da página estão recolhidas.
- **Série que falhou inteira** não ganha a seta (não há álbuns a esconder).
- **A ordem do filtro é só da lista**, não muda a ordem dos grupos na tela (essa continua a do seletor «Sort»).

## Como se prova
- `test/screens/albums/SeriesGroups.fold.test.tsx`: a seta em cada cabeçalho, o pedido à tela, o grupo recolhido na grade e na lista.
- `test/screens/albums/Albums.toolbar.test.tsx`: a ordem alfabética do filtro; recolher todas, abrir uma, expandir todas; sem botão na página de uma série.
- `test/screens/albums/Albums.sameAsBefore.test.tsx`: a diferença decidida (`canonFold`) tira os controles novos e ordena o filtro nas duas páginas; o resto comparado à letra.
- No navegador: Chromium, página de teste local com o CSS do site (capturas no PR 7). WebKit no Mac.

## Test plan

| REQ | Caso de teste | Critério / estado | Camada | Automatizado? |
|---|---|---|---|---|
| REQ-01 | SeriesGroups.fold (4 casos), Albums.toolbar «folds and opens all the series…», «has no Collapse all on the page of one series» | `behavior#^library-fold-series` | componente / tela (jsdom) | sim |
| REQ-02 | Albums.toolbar «lists the series in alphabetical order…» | `behavior#^library-series-filter-alpha` | tela (jsdom) | sim |
