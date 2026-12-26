# Tasks — Feature F122 · Plan: [[plan]]
**Approved**: via rápida, o MJRP julga a tela.

## Pre-Implementation
- [x] TASK-00 conferir onde o disco se perde (`CatalogAdapter`), como a série guarda os pedidos e como as fontes de notas pedem · implements:: REQ-01, REQ-04

## Implementation
- [x] TASK-01 `models/albumDiscs.js`; `CatalogAdapter._albumOf` com a ordem disco a disco, `discCount` e o pedido de um disco · implements:: REQ-01, REQ-02
- [x] TASK-02 `queryKey`, `keptAlbum`, `indexOfQueryFor`; fontes de notas pelo título do álbum inteiro · implements:: REQ-02, REQ-04
- [x] TASK-03 `SeriesService.splitAlbumByDisc`; a ação nos cartões, na folha do celular e a janela; a edição da série nomeia o disco · implements:: REQ-03

- [x] TASK-08 `AlbumLoadService._withDiscs` + `CatalogAdapter.discsOf` + `AlbumCacheAdapter.saveAlbum`: o álbum guardado sem discos aprende os discos · implements:: REQ-05
- [x] TASK-09 a oferta na base do Criar (`StartController.discOffer`, `splitByDisc`, `Dock.tsx` `DiscStrip`, `StagingArea.replaceAlbum`) · implements:: REQ-06

## Verification
- [x] TASK-04 testes novos (`albumDiscs`, `catalogDiscs`, `SeriesService.splitByDisc`, `splitByDisc.test.tsx`); suíte inteira, `tsc`, `eslint` · implements:: REQ-01, REQ-02, REQ-03, REQ-04
- [x] TASK-05 prova no Chromium do cartão com a tesoura e da janela · implements:: REQ-03
- [x] TASK-06 o juiz da via rápida: o MJRP divide o The Misfits Box Set na tela · implements:: REQ-03 · fechada a pedido do MJRP em 2026-12-26 («Pode por favor atualizar tudo e fechar»), depois do merge na main

- [x] TASK-10 testes novos (`keptAlbumDiscs`, `Start.splitByDisc`, `replaceAlbum`); prova no Chromium do Criar em 1280 e 390 (`reports/evidence/F122/start/`, 12 de 12) · implements:: REQ-05, REQ-06

## Documentation
- [x] TASK-07 spec, plan e tasks; S-95; `docs/specs/behavior.md` (`^album-split-by-disc`, `^album-disc-order`, `^album-card`) · implements:: REQ-01, REQ-03
- [x] TASK-11 `docs/specs/behavior.md` (`^start-split-by-disc`; `^album-split-by-disc` sem o «depois de Refetch») · implements:: REQ-05, REQ-06
