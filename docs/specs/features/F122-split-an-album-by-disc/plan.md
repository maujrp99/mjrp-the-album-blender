# Plan — Feature F122 · Spec: [[spec]]

**Approved**: via rápida, o MJRP julga a tela.

## Architecture Approach
Um modelo só para os discos, `public/js/models/albumDiscs.js`: a ordem (`discOrder`), as faixas de um disco, o título «<álbum> Disc N», o disco de um pedido e de um álbum, o título que os catálogos conhecem (`catalogTitleOf`), quem pode ser dividido e os pedidos que tomam o lugar do álbum (`discQueriesOf`).

## Technical Design
- `CatalogAdapter._albumOf`: guarda `discNumber` em cada faixa (depois do `toCanonical`, que não muda: o corpus de ouro fica igual), ordena por `discOrder`, põe `metadata.discCount` quando ≥ 2 e, num pedido de disco, filtra as faixas e põe `metadata.disc`.
- `queryKey`: a chave de um pedido de disco leva « · disc N» (registro de cache e entrada de carga próprios).
- `keptAlbum` lê o título do álbum inteiro; `indexOfQueryFor` só compara pedidos do mesmo disco.
- `AcclaimEnricher` e `SpotifyPopularitySource` pedem por `catalogTitleOf(album)`.
- `SeriesService.splitAlbumByDisc`: acha o pedido como o «tirar» acha (`indexOfAlbumIn`) e troca por `discQueriesOf`.
- Tela: ação `split-by-disc` nos cartões (`AlbumCard.tsx`) e na folha do celular (`PhoneSheets.tsx`), com a janela e os avisos em `albumActions.ts`; a edição da série nomeia o disco (`titleOfQuery`).

## Dependencies
Nenhuma. A Apple já manda `discNumber` (`MusicKitCatalog.getAlbumDetails`).

## Documents Consulted
`docs/specs/behavior.md` (`^album-card`, `^album-remove-confirm`, `^album-refetch-feedback`); F55 (regra de identidade); F74 (regra das faixas).

O passo retroativo, declarado em 2026-12-26:

- `docs/specs/constitution.md`: sem mudança.
- `docs/specs/behavior.md`: atualizado.
- `docs/specs/info-arch.md`: atualizado (em 2026-12-26).
- `docs/specs/arch.md`: sem mudança.
- `docs/specs/data-model.md`: atualizado.
- `docs/specs/tech-stack.md`: sem mudança.
- `docs/specs/design-system.md`: sem mudança.
- `docs/wiki/` (a wiki do projeto): sem mudança.

## Risks & Considerations
- Um álbum guardado antes (7 dias no navegador) não tem `discCount` até o «Refetch».
- O casamento das notas por número de faixa (tier fraco da F74) usa a posição dentro do disco; o título manda antes.
