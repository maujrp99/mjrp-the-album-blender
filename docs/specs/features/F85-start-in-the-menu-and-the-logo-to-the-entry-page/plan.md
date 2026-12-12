# Plan — Feature F85: «Start» no menu, e o logotipo leva à página de entrada · Spec: [[spec]]
**Approved**: pendente

## Architecture Approach
Via rápida. Rótulo e rota em `public/js/components/navigation/phoneTabs.js`, no menu do computador e no roteador (`/start`, com `/home` redirecionando); o destino do logotipo; a decisão da raiz e os botões da página de entrada (`scripts/entryPage.mjs`, `public/splash.html`, `signInFromLink.js`). Teste primeiro.

## Technical Design
- **Rota.** `public/js/components/navigation/startRoute.js` guarda `START_PATH = '/start'`, `ENTRY_PATH = '/?entry'` e `oldHomeTarget(search)`. `app.js` registra `/start` (a `HomeView`) e `/home`, que sai para o navegador (`leaveToHome`, uma vez; a guarda no `sessionStorage` evita laço se um servidor responder `/home` com o app). Revisto em 2026-11-21 (UAT-238): `/home` é a página de entrada, servida fora do app (`firebase.json`: `/home` → `/index.html` antes do `**`; plugin `entryPage` no dev e no `vite preview`; `gate.js` mostra a página em `/home`); `ENTRY_PATH`/`oldHomeTarget` viraram `HOME_PATH`/`leaveToHome`. O id de uso `home` da medição não muda (decidido pelo agente — revisável).
- **Rótulo.** `phoneTabs.js` (aba e nome na barra do topo), `TopNav.js` (barra e gaveta), `Footer.js`, `Breadcrumb.js`, os botões «Go to Start» das telas vazias.
- **Logotipo.** Link `/home` (era `/?entry`) com `data-full-page` no `TopNav.js` (computador) e no `PhoneShell.js` (celular, `a.phone-topbar__logo-link`); o roteador deixa ao navegador o link com `data-full-page` (carga inteira, saída aceita do app).
- **Raiz.** `public/splash/gate.js` (`APP_PATH = '/start'`, que o plugin `entryPage` escreve no `<head>`) e os botões de `public/splash.html` (`/start`, `/start?signin`).

## Dependencies
F79 e F80, entregues.

## Documents Consulted
`docs/specs/behavior.md` (a raiz do site e a página de entrada), `docs/specs/arch.md` (a raiz: duas páginas no build).

Declarações do passo retroativo (conferidas nos commits que citam a F85, em 2026-12-01):
- `docs/specs/constitution.md` — sem mudança (nenhum commit que cita a F85 toca o arquivo)
- `docs/specs/arch.md` — atualizado: a raiz e `/home` (commits `4ee65d9`, `34b51bc`, `320e460`)
- `docs/specs/data-model.md` — sem mudança (nenhum dado)
- `docs/specs/tech-stack.md` — sem mudança (nenhuma dependência)
- `docs/specs/design-system.md` — sem mudança (o rótulo e o destino do logotipo mudam; nenhum token nem peça)
- `docs/specs/behavior.md` — atualizado: a raiz do site e a página de entrada (commits `4ee65d9`, `34b51bc`, `320e460`)
- `wiki` — sem mudança (nenhum commit que cita a F85 toca uma página da wiki do projeto)

## Risks & Considerations
Um link salvo para `/home` abrir a página de entrada em vez do app (decidido pelo MJRP); um piscar da página de entrada para quem tem conta.

## Test plan
> Derivado dos REQ e dos `verified_by` do `spec.md`, escrito no conform de 2026-12-12 14:40; só reúne os testes que já existem, nenhum caso novo.

| REQ | Caso de teste | Critério / estado | Camada | Automatizado? |
|---|---|---|---|---|
| REQ-01 | sem teste declarado no `verified_by` do spec (a verificação é a prova no navegador ou a revisão, ver `tasks.md`) | — | — | não |
| REQ-02 | sem teste declarado no `verified_by` do spec (a verificação é a prova no navegador ou a revisão, ver `tasks.md`) | — | — | não |
| REQ-03 | sem teste declarado no `verified_by` do spec (a verificação é a prova no navegador ou a revisão, ver `tasks.md`) | — | — | não |
