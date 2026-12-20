# Tasks — Feature F116 · Plan: [[plan]]
**Approved**: pendente — via rápida, o MJRP julga a tela.

## Pre-Implementation
- [x] TASK-00 ler o passo (`AppleFolderStep.tsx`, `appleFolderChoice.js`) e as provas que o cobrem · implements:: REQ-01, REQ-02

## Implementation
- [x] TASK-01 a ordem das linhas · implements:: REQ-01 · `AppleFolderStep.tsx`, `orderFolders` em `appleFolderChoice.js` · testes: `AppleFolderStep.test.js`, os dois `sameAsBefore`
- [x] TASK-02 a memória das pastas recentes · implements:: REQ-02 · `readRecent`, `rememberRecent` · teste: `AppleFolderStep.test.js`

## Verification
- [x] TASK-03 suíte inteira e `doctor.py` (só o erro I5 de clone na nuvem) · implements:: REQ-01, REQ-02
- [ ] TASK-04 o juiz da via rápida: o MJRP olha a tela · implements:: REQ-01, REQ-02 · waiting:: human — Human track · action:: o MJRP confere no Mac e dá o OK; o merge pede o Touch ID dele

## Documentation
- [x] TASK-05 o passo retroativo: spec, plan e tasks; S-89; `docs/specs/behavior.md` (`^playlists-apple-folder`) · implements:: REQ-01, REQ-02
- [ ] TASK-06 os critérios de aceite da S-89, do estado que o MJRP julgar · implements:: REQ-01, REQ-02 · waiting:: human
