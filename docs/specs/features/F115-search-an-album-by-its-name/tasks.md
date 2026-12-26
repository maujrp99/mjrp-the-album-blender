# Tasks — Feature F115 · Plan: [[plan]]
**Approved**: via rápida; fechada a pedido do MJRP em 2026-12-26 («Pode por favor atualizar tudo e fechar»), depois do merge na main.

## Pre-Implementation
- [x] TASK-00 ler a peça de escolher álbuns, o serviço de busca, o Criar e a edição de série, e as provas que os cobrem · implements:: REQ-01, REQ-02, REQ-03

## Implementation
- [x] TASK-01 o lado Álbum no serviço e na peça · implements:: REQ-01 · `scanState.js`, `MusicKitCatalog.js`, `AlbumSearchService.js`, `pickerController.ts` · testes: `AlbumSearchService.albumTitle.test.js`, `pickerController.kind.test.ts`
- [x] TASK-02 o seletor no Criar · implements:: REQ-02 · `KindSwitch.tsx`, `Stage.tsx`, `Results.tsx`, `StartController.ts`, `searchKindMemory.js`, `home.css`, frases · testes: `Start.searchKind.test.js`, `Start.sameAsBefore.test.tsx`
- [x] TASK-03 o seletor na edição de série · implements:: REQ-03 · `AlbumPickerPanel.tsx`, `PickerParts.tsx`, frases · testes: `AlbumPickerPanel.kind.test.tsx`, `AlbumWindows.sameAsBefore.test.tsx`

## Verification
- [x] TASK-04 suíte inteira (502 arquivos, 6.919 testes), `tsc` e `eslint` sem erro; `doctor.py` com o único erro I5 de clone (`branch.main.mergeoptions`, configuração do clone na nuvem); o teto de peso medido na nuvem com a main ao lado (+261 B no script principal, +1.693 B depois da primeira tela), a confirmar no Mac · implements:: REQ-01, REQ-02, REQ-03
- [x] TASK-05 a prova no navegador no site construído (Chromium, 1280 e 390, 22 de 22), capturas e `search-by-album-run.txt` em `reports/evidence/F115/`; WebKit fica para o Mac · implements:: REQ-01, REQ-02, REQ-03
- [x] TASK-06 o MJRP olha a tela e dá o OK · implements:: REQ-01, REQ-02, REQ-03 · fechada a pedido do MJRP em 2026-12-26 («Pode por favor atualizar tudo e fechar»), depois do merge na main

## Documentation
- [x] TASK-07 spec, plan e tasks; S-88; `behavior.md` e `info-arch.md`; o protótipo e os wireframes · implements:: REQ-01, REQ-02, REQ-03
- [x] TASK-08 os critérios de aceite da S-88, do estado que o MJRP julgar · implements:: REQ-01, REQ-02, REQ-03 · escritos em 2026-12-26 do estado que está na main
