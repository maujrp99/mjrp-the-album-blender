# Tasks — Feature F113 · Plan: [[plan]]
**Approved**: pendente — via rápida, o MJRP julga a tela (PR 7).

## Pre-Implementation
- [x] TASK-00 ler a tela (`Albums.tsx`, `SeriesGroups.tsx`, `FilterToolbar.tsx`) e as provas que a cobrem · implements:: REQ-01, REQ-02

## Implementation
- [x] TASK-01 recolher e expandir as séries · implements:: REQ-01 · `Albums.tsx` (`useFolding`, `FoldAll`), `SeriesGroups.tsx` (`FoldButton`, grupo recolhido), as quatro frases em pt e en · testes: `SeriesGroups.fold.test.tsx`, `Albums.toolbar.test.tsx`
- [x] TASK-02 o filtro de séries em ordem alfabética · implements:: REQ-02 · `Albums.tsx` (`byLabel`) · teste: `Albums.toolbar.test.tsx`

## Verification
- [x] TASK-03 suíte inteira (499 arquivos, 6.902 testes), `tsc` e `eslint` sem erro; `doctor.py` com o único erro I5 de clone (`branch.main.mergeoptions`, configuração do clone na nuvem) · implements:: REQ-01, REQ-02
- [ ] TASK-04 o juiz da via rápida: o MJRP olha a tela · implements:: REQ-01, REQ-02 · waiting:: human — Human track · action:: o MJRP confere no Mac (WebKit) e dá o OK; o merge pede o Touch ID dele

## Documentation
- [x] TASK-05 o passo retroativo: spec, plan e tasks no molde; S-86; `docs/specs/behavior.md` (`^library-fold-series`, `^library-series-filter-alpha`) e `docs/specs/info-arch.md` (/albums) · implements:: REQ-01, REQ-02
- [ ] TASK-06 os critérios de aceite da S-86, do estado que o MJRP julgar · implements:: REQ-01, REQ-02 · waiting:: human
