# Tasks — Feature F122 · Plan: [[plan]]
**Approved**: via rápida, o MJRP julga a tela.

## Pre-Implementation
- [x] TASK-00 conferir onde o disco se perde (`CatalogAdapter`), como a série guarda os pedidos e como as fontes de notas pedem · implements:: REQ-01, REQ-04

## Implementation
- [x] TASK-01 `models/albumDiscs.js`; `CatalogAdapter._albumOf` com a ordem disco a disco, `discCount` e o pedido de um disco · implements:: REQ-01, REQ-02
- [x] TASK-02 `queryKey`, `keptAlbum`, `indexOfQueryFor`; fontes de notas pelo título do álbum inteiro · implements:: REQ-02, REQ-04
- [x] TASK-03 `SeriesService.splitAlbumByDisc`; a ação nos cartões, na folha do celular e a janela; a edição da série nomeia o disco · implements:: REQ-03

## Verification
- [x] TASK-04 testes novos (`albumDiscs`, `catalogDiscs`, `SeriesService.splitByDisc`, `splitByDisc.test.tsx`); suíte inteira, `tsc`, `eslint` · implements:: REQ-01, REQ-02, REQ-03, REQ-04
- [x] TASK-05 prova no Chromium do cartão com a tesoura e da janela · implements:: REQ-03
- [ ] TASK-06 o juiz da via rápida: o MJRP divide o The Misfits Box Set na tela · implements:: REQ-03 · waiting:: human — Human track · action:: o MJRP confere e dá o OK; o merge pede o Touch ID dele

## Documentation
- [x] TASK-07 spec, plan e tasks; S-95; `docs/specs/behavior.md` (`^album-split-by-disc`, `^album-disc-order`, `^album-card`) · implements:: REQ-01, REQ-03
