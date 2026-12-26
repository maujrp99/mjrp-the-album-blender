# Plan — Feature F115 · Spec: [[spec]]

**Approved**: via rápida; fechada a pedido do MJRP em 2026-12-26 («Pode por favor atualizar tudo e fechar»), depois do merge na main.

## Architecture Approach
A peça única de escolher álbuns (F57) ganha um segundo lado. O estado da busca (`models/scanState.js`) guarda o lado de cada busca (`kind`), para que o desenho siga o que foi buscado; o lado da próxima busca mora no controlador da peça (`pickerController.ts`, `kind`) e é lembrado no navegador (`utils/searchKindMemory.js`). O serviço de busca ganha `scanAlbumTitle`, sobre a busca do catálogo da Apple que a lista colada já usava. Nenhuma rota do servidor, nenhuma rota paga.

## Technical Design
Ver «Onde cada coisa mora».

## Dependencies
Nenhuma nova. Ícones que já existem (`User`, `Disc`).

## Documents Consulted
`docs/specs/behavior.md` § Home (busca); `docs/specs/info-arch.md` § /start; `docs/specs/constitution.md` (complexidade por função).

O passo retroativo, declarado em 2026-12-26:

- `docs/specs/constitution.md`: sem mudança.
- `docs/specs/behavior.md`: atualizado.
- `docs/specs/info-arch.md`: atualizado.
- `docs/specs/arch.md`: sem mudança.
- `docs/specs/data-model.md`: atualizado.
- `docs/specs/tech-stack.md`: sem mudança.
- `docs/specs/design-system.md`: sem mudança.
- `docs/wiki/` (a wiki do projeto): sem mudança.

## Risks & Considerations
- As provas de paridade com as telas antigas (`Start.sameAsBefore`, `AlbumWindows.sameAsBefore`) mudariam em toda página com o campo: a diferença decidida sai numa forma canônica (`withoutF115`) e o resto é comparado à letra; um teste novo prova que a página tem o seletor.
- O catálogo devolve no máximo 25 álbuns por busca; um nome muito comum pode deixar de fora o álbum procurado (dá para digitar o artista junto: «blue joni»).
- Peso: alguns centos de bytes no script do Criar e da edição; o teto de peso roda no merge.

## Onde cada coisa mora

| O quê | Arquivo | Requisito |
|---|---|---|
| `SearchKind` e o lado de cada busca (`scan.kind`) | `public/js/models/scanState.js` | REQ-01 |
| `searchAlbumsByTitle` e `_toCatalogAlbum` (a forma de um álbum do catálogo, agora uma só) | `public/js/services/musickit/MusicKitCatalog.js`, `public/js/services/MusicKitService.js` | REQ-01 |
| `scanAlbumTitle` | `public/js/services/album-search/AlbumSearchService.js` | REQ-01 |
| `search`, `setKind`, `visible`, `retry` no lado da busca | `public/js/ui/albumPicker/pickerController.ts` | REQ-01, REQ-02 |
| O lado lembrado | `public/js/utils/searchKindMemory.js` | REQ-02 |
| O seletor (grupo de rádio, setas) | `public/js/ui/albumPicker/KindSwitch.tsx` | REQ-02, REQ-03 |
| O seletor no campo, o texto de ajuda | `public/js/screens/start/Stage.tsx`, `StartController.ts` (`searchKind`, `setSearchKind`) | REQ-02 |
| «Albums named …», o artista na capa, sem fichas, nada achado | `public/js/screens/start/Results.tsx`, `public/css/views/home.css` | REQ-01, REQ-02 |
| O seletor na edição de série | `public/js/ui/albumPicker/AlbumPickerPanel.tsx`, `PickerParts.tsx` | REQ-03 |
| As frases | `public/js/i18n/{pt,en}/start.js`, `public/js/i18n/{pt,en}/ui.js` | REQ-02, REQ-03 |

## Decisões de construção
- **O lado é de cada busca.** Trocar o lado no meio de uma busca não muda o que ela desenha; a busca seguinte usa o lado novo. «Tentar de novo» repete o lado da busca que falhou.
- **`searchArtist` continua** buscando artista (a prova no navegador do Criar o chama por esse nome); a tela chama `search`, que segue o lado.
- **Sem a lista da IA no lado Álbum.** Os álbuns são de muitos artistas; o tipo de cada um sai do classificador sem a lista, só para os selos.

## Como se prova
- Testes de unidade do serviço e da peça; testes de tela do Criar e da peça da edição; as duas provas de paridade com a forma canônica.
- No navegador: Chromium, o site construído com o catálogo trocado por um dublê (capturas no PR). WebKit no Mac.

## Test plan

| REQ | Caso de teste | Critério / estado | Camada | Automatizado? |
|---|---|---|---|---|
| REQ-01 | AlbumSearchService.albumTitle (4), pickerController.kind (7) | `behavior#^home-search-by-album` | unidade | sim |
| REQ-02 | Start.searchKind (9), Start.sameAsBefore (F115) | `behavior#^home-search-kind`, `^home-search-by-album-empty` | tela (jsdom) | sim |
| REQ-03 | AlbumPickerPanel.kind (2), AlbumWindows.sameAsBefore (F115) | `behavior#^series-edit-search-kind` | componente (jsdom) | sim |
