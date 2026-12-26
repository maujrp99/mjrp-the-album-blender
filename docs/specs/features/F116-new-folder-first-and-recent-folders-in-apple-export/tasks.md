# Tasks — Feature F116 · Plan: [[plan]]
**Approved**: via rápida; fechada a pedido do MJRP em 2026-12-26 («Pode por favor atualizar tudo e fechar»), depois do merge na main.

## Pre-Implementation
- [x] TASK-00 ler o passo (`AppleFolderStep.tsx`, `appleFolderChoice.js`) e as provas que o cobrem · implements:: REQ-01, REQ-02

## Implementation
- [x] TASK-01 a ordem das linhas · implements:: REQ-01 · `AppleFolderStep.tsx`, `orderFolders` em `appleFolderChoice.js` · testes: `AppleFolderStep.test.js`, os dois `sameAsBefore`
- [x] TASK-02 a memória das pastas recentes · implements:: REQ-02 · `readRecent`, `rememberRecent` · teste: `AppleFolderStep.test.js`

## Verification
- [x] TASK-03 suíte inteira e `doctor.py` (só o erro I5 de clone na nuvem) · implements:: REQ-01, REQ-02
- [x] TASK-04 o juiz da via rápida: o MJRP olha a tela · implements:: REQ-01, REQ-02 · fechada a pedido do MJRP em 2026-12-26 («Pode por favor atualizar tudo e fechar»), depois do merge na main

## Documentation
- [x] TASK-05 o passo retroativo: spec, plan e tasks; S-89; `docs/specs/behavior.md` (`^playlists-apple-folder`) · implements:: REQ-01, REQ-02
- [x] TASK-06 os critérios de aceite da S-89, do estado que o MJRP julgar · implements:: REQ-01, REQ-02 · escritos em 2026-12-26 do estado que está na main
