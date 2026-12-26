# Plan — Feature F134: a barra e a seta das séries do Álbuns no iPhone · Spec: [[spec]]
**Approved**: via rápida; fechada a pedido do MJRP em 2026-12-26 («Pode por favor atualizar tudo e fechar»), depois do merge na main.

Escrito em 2026-12-26, no fecho da via rápida, do código que está na main (e78f0bfa, f19c827e).

## Architecture Approach
Só tela e CSS. A barra da F114 fica como está; saem as regras do celular que valiam sobre ela.

## Technical Design
- `public/css/mobile/albums.css`, `public/css/mobile/playlists.css`: a barra e a cabeça da série no celular · REQ-01
- `public/js/screens/albums/SeriesGroups.tsx` (`SeriesStack`, `yearSpan`, `SeriesShelf`), `public/css/series-shelf.css`: a linha com capas e a estante · REQ-02

## Dependencies
F114 (a barra) e F132 (o liquidificador na cabeça da série).

## Documents Consulted
- `docs/specs/info-arch.md`: atualizado (Albums).
- `docs/specs/behavior.md`: atualizado (`^library-series-shelf`, em 2026-12-26).
- `docs/specs/arch.md` e `docs/specs/data-model.md`: sem mudança.

O passo retroativo, declarado em 2026-12-26:

- `docs/specs/constitution.md`: sem mudança.
- `docs/specs/tech-stack.md`: sem mudança.
- `docs/specs/design-system.md`: sem mudança.
- `docs/wiki/` (a wiki do projeto): sem mudança.

## Risks & Considerations
- O MJRP disse que talvez mude a versão do computador depois (2026-12-20 14:53).

## Test plan
| REQ | O que prova | Onde |
|---|---|---|
| REQ-01 | No celular, a busca é uma caixa só, o funil e «Recolher tudo» têm 44 px e o ícone inteiro, e a seta fica na linha do nome da série | `reports/evidence/F134/albums-phone-run.txt` |
| REQ-02 | Na página de todas as séries, cada série é uma linha com três capas empilhadas, o nome, a contagem, os anos e as ações | `test/screens/albums/Albums.sameAsBefore.test.tsx`, `reports/evidence/F134/albums-phone-run.txt` |
