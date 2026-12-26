# Plan — Feature F119 · Spec: [[spec]]
**Approved**: MJRP, 2026-12-20 01:02 (via rápida)

## Architecture Approach
Via rápida: só o app muda. Uma regra pura nova lê os nomes que a F111 já guarda em cada item e, pelo mapa de gêneros (dado puro, gerado da planilha do MJRP), devolve gênero, família e subgênero; o filtro, a contagem e as seções passam a usá-la.

## Onde cada coisa mora

| O quê | Arquivo | Requisito |
|---|---|---|
| O mapa: Rock, Eletrônica, Hip Hop, Brasil e os outros gêneros, com nomes das fontes e artistas | `shared/content/genreMap.js` (novo, gerado da planilha) | REQ-01, REQ-02 |
| A regra que lê o mapa, e a troca pelo mapa publicado | `public/js/models/genreFamilies.js` (novo) | REQ-01, REQ-02, REQ-05 |
| «Por gênero» no menu do computador | `public/js/shell/SubRow.tsx` | REQ-05 |
| Os textos de gênero em «Textos» do Painel | `public/js/screens/admin/panelCode.ts` | — |
| O gênero único do item; filtro e contagem por ele | `public/js/models/inventoryGenre.js` (`genreOfItem`, `matchesGenre`, `genreChoices`) | REQ-03 |
| As famílias e os subgêneros dos gêneros divididos | `public/js/models/inventoryGroups.js` (`groupByFamily`) | REQ-04 |
| A tela: família como seção que recolhe, subgênero como título | `public/js/screens/inventory/GenreGroups.tsx` | REQ-04 |
| «Outros» e «Sem subgênero», em inglês e português | `public/js/i18n/en/inventoryGenres.js`, `public/js/i18n/pt/inventoryGenres.js` | REQ-04 |

## Technical Design
- **Ordem dos nomes.** Os escritos pela pessoa; senão os estilos, depois os gêneros lidos: o mais específico primeiro.
- **A regra, em quatro passos.** Brasileiro → MPB; o primeiro nome que é um dos 27 subgêneros → Rock, com família e subgênero; o primeiro gênero conhecido (rock sem subgênero: o artista do mapa, senão «Outros do rock»); senão o primeiro nome como veio.
- **Peso.** A tabela entra no pedaço do inventário, junto de `inventoryGenre.js`; o orçamento de `scripts/bundle-budget.json` é medido antes do PR.

## Test plan
- REQ-01: os exemplos do mapa do MJRP (Hendrix, Yes, Genesis, Ramones, Iron Maiden, Nirvana, Slowdive, Toto), o artista sem subgênero lido (Led Zeppelin, CCR) e o desconhecido. `test/models/genreFamilies.test.js`
- REQ-02: Jorge Ben com Latin Jazz e Samba Rock; com MPB e Funk / Soul; Os Mutantes; Latin sem nome brasileiro fica Latin. `test/models/genreFamilies.test.js`
- REQ-03: os gêneros grandes, a ordem pessoa > estilos > gêneros, o filtro e a contagem por gênero único. `test/models/genreFamilies.test.js`, `test/models/inventoryGenre.test.js`
- REQ-05: o link de «Por gênero» no menu; o mapa publicado aceito e o inválido recusado. `test/shell/Menu.test.tsx`, `test/models/genreFamilies.test.js`
- REQ-04: a ordem das famílias, os subgêneros dentro, o valor somado, «Outros do rock»; no navegador, a seção Rock com as famílias. `test/models/genreFamilies.test.js`, `reports/evidence/F119/genre-families-run.txt`

## Risks & Considerations
- Um estilo raro fora da tabela cai no gênero grande (ou em «Outros do rock»); a correção é uma linha na tabela, ou a pessoa escreve o gênero na janela do álbum.

## Dependencies
- A F111 (PR 6) na `main`: os estilos guardados em cada item.

## Documents Consulted
- `docs/specs/features/F111-group-the-inventory-by-genre/` (os campos de gênero e a vista agrupada)
- O mapa do MJRP de 2026-12-20 01:02, nesta thread do projeto

O passo retroativo, declarado em 2026-12-26:

- `docs/specs/constitution.md`: sem mudança.
- `docs/specs/behavior.md`: atualizado.
- `docs/specs/info-arch.md`: atualizado.
- `docs/specs/arch.md`: atualizado.
- `docs/specs/data-model.md`: sem mudança.
- `docs/specs/tech-stack.md`: sem mudança.
- `docs/specs/design-system.md`: sem mudança.
- `docs/wiki/` (a wiki do projeto): sem mudança.
