# Tasks — Feature F85: «Start» no menu, e o logotipo leva à página de entrada · Plan: [[plan]]
**Approved**: pendente

## Pre-Implementation
- [x] o MJRP pôs a F85 na «Priorizada»; o ramo `claude/f85-start-in-the-menu`

## Implementation
- [x] TASK-01 «Start» no menu e na aba do celular; a rota `/start`, (`/home` levava a ela; revisto no TASK-05) · implements:: REQ-01 · model:: sonnet
- [x] TASK-02 o logotipo leva à página de entrada, no computador e no celular · implements:: REQ-02 · model:: sonnet
- [x] TASK-03 a decisão da raiz e os botões da página de entrada apontam para `/start` · implements:: REQ-03 · model:: sonnet

- [x] TASK-05 `/home` é a página de entrada para todos: Firebase, plugin, gate, rota que sai para o navegador sem laço, logotipo em `/home` (UAT-238) · implements:: REQ-01, REQ-02 · model:: sonnet

## Verification
- [x] TASK-04 no navegador, a 1280 e a 393 px, com e sem conta: o rótulo, o logotipo, a raiz, os links antigos (provado no servidor de desenvolvimento, `reports/evidence/F85/2026-11-21-f85-browser-proof.md`; falta o build de produção sob `vite preview`) · implements:: REQ-01, REQ-02, REQ-03 · model:: sonnet · waiting:: resource — a fila de trabalhos pesados da máquina · action:: o integrador roda o build, a bateria completa e o doctor no trem de merge e confere a raiz em produção · evidência (2026-11-25): o trem de merge levou o ramo à `main` (`6909689`), a reconferência visual independente passou (`0a4d3a0`) e a raiz foi conferida em produção (`docs/log.md` de 2026-11-21 12:17 e 19:41: `/`, `/home` e `/start` respondem 200)

- [ ] TASK-06 o que a trava do passo retroativo ainda cobra antes do `Done` (`python3 mjrp-scripts/retro_step_check.py . --staged` com a feature em `Done`, conferido em 2026-11-25): a S-67 sem `delivered_by:`, sem `points_to:` e sem critérios de aceite (Dado, Quando, Então); nenhum commit da feature toca `design/wireframes/*` (ou `**Prototype**: none — <quem disse>` no `spec.md`, se o MJRP disser que não precisa); o `plan.md` § Documents Consulted sem declarar `constitution.md`, `arch.md`, `data-model.md`, `tech-stack.md`, `design-system.md`, `behavior.md` e `wiki` como «atualizado» ou «sem mudança»; as TASK-01 a TASK-05 fechadas sem `rounds::`. É trabalho de agente (a `mjrp-syncing-docs`, a `mjrp-writing-reqs` e a `mjrp-designing-ui`) · implements:: REQ-01 · model:: sonnet
  - 2026-12-01: feitas as declarações do `plan.md`. Falta: os wireframes, ou `**Prototype**: none — <quem disse>` na spec (só o MJRP pode dispensar); a S-67 (`delivered_by:`, `points_to:`, critérios de aceite, pela `mjrp-writing-reqs`); o `rounds::` das TASK-01 a TASK-05, que os commits não dizem com certeza (a TASK-05 teve três consertos: `34b51bc`, `320e460`, `da3bf1c`). Segue aberta.

## Documentation
- [x] `behavior.md`, o manual, `info-arch.md`, a evidência em `reports/evidence/F85/`
