# F114 · peso do bundle (contêiner da nuvem, 2026-12-19)

`node scripts/publication-budget.mjs`, mesma máquina, mesmo dia:

| | script principal | depois da 1ª tela |
|---|---|---|
| base do ramo (abcd3418 = main 372cc73 + F110 + F113) | 209,367 B | 288,717 B |
| F114 | 209,713 B | 290,347 B |
| diferença | +346 B | +1,630 B |

A base já mede acima do teto aqui (o contêiner mede a main mais alto que o Mac; ver a nota da F110). O que cresce: os textos em inglês das chaves `ui.filter.*` e `inventory.more`/`inventory.filter.format` (o inglês fica no script principal), os seis ícones novos em `utils/iconShapes.js`, `ui/IconButton.tsx` e `ui/folding.tsx`; depois da 1ª tela, a barra nova e as seções do Acervo nos arquivos das telas.

No Mac (2026-12-19 20:42, mesmo script): F114 209,226 B e 290,782 B; main 208,661 B e 286,445 B. Os tetos de `scripts/bundle-budget.json` foram levados a essa medida mais a margem, como manda a regra do arquivo (entrada `//f114`).
