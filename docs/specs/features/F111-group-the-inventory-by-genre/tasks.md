# Tasks — Feature F111 · Plan: [[plan]]
**Approved**: pendente

## Pre-Implementation
- [ ] TASK-00 protótipo da tela (filtro, vista agrupada, cabeçalho da seção com «Create a series», seção da janela) para o MJRP escolher, antes do código da tela · implements:: REQ-04, REQ-05, REQ-06, REQ-07 · waiting:: human — o MJRP diz se quer o protótipo antes ou se julga no navegador depois

## Implementation
- [ ] TASK-01 conferir nos termos da API do Discogs que gênero e estilo podem ficar guardados; ler `genre` e `style` no parser e `genresOf` na fonte · implements:: REQ-02
- [ ] TASK-02 `genreService` (Discogs → Apple Music) e `POST /api/album-genres`, com o interruptor e as falhas tipadas · implements:: REQ-02
- [ ] TASK-03 campos no item, `setGenres` em lote, escrita da pessoa, e o gênero do Apple Music guardado ao adicionar · implements:: REQ-01, REQ-04
- [ ] TASK-04 `inventoryGenre.js` (qual vale, quem precisa de leitura, limpeza) e `InventoryGenres.js` (a corrida «Read genres» com «Stop» e o aviso) · implements:: REQ-03
- [ ] TASK-05 a seção de gênero na janela do item · implements:: REQ-04
- [ ] TASK-06 o filtro «Genre» no computador e no celular · implements:: REQ-05
- [ ] TASK-07 `inventoryGroups.js` e a vista «Group by genre» na grade, na lista e no celular · implements:: REQ-06
- [ ] TASK-08 «Create a series» por seção, `/genres` e a opção «Genres» do Blend · implements:: REQ-07

## Verification
- [ ] TASK-09 lint, tipos, suíte, orçamento de peso e a prova no navegador (`reports/evidence/F111/`) · implements:: REQ-01, REQ-02, REQ-03, REQ-04, REQ-05, REQ-06, REQ-07

## Documentation
- [ ] TASK-10 `behavior.md` § Inventário, `info-arch.md`, `docs/log.md` e a S-85 com `points_to` · implements:: REQ-01, REQ-02, REQ-03, REQ-04, REQ-05, REQ-06, REQ-07
