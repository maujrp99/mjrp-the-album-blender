# Tasks — Feature F94: Transições suaves entre as telas · Plan: [[plan]]
**Approved**: pendente

## Pre-Implementation
- [x] a F83 chega à produção (a feature só começa depois) · evidência: o site inteiro em React em produção da `main` `b36d2f1` (`docs/log.md` de 2026-11-23 01:40)
- [x] o MJRP põe a F94 na «Priorizada» · evidência: commit carimbado 79e4135 (2026-11-24)
- [x] a foto do MJRP da barra laranja do topo, para responder qual é e se sai · respondido sem a foto: a barra é a linha de carregamento (`GlobalProgress`) e sai, nas palavras do MJRP («1. Creio que sim»; `docs/log.md` de 2026-11-22 13:38, commit `bf012cf`); saiu na TASK-01 1c
- [x] rodada de desenho: protótipo que compara duas ou três maneiras, dentro do design system, respeitando «reduzir movimento», e o comparador (`design/proposals/f94-transitions/prototype-v1.html`, `compare.html`; crítica de UX passa, `reports/audits/2026-11-24-f94-transitions-ux-audit.md`)
- [x] a aprovação do MJRP de uma das maneiras, no comparador · evidência: a maneira C, «2.C» (2026-11-24 20:29); info-arch.md § Protótipos aprovados

## Implementation
- [x] TASK-01 a maneira C de verdade, por um mecanismo só no roteador · implements:: REQ-01, REQ-02, REQ-03, REQ-04 · model:: opus · rounds:: 2
  - [x] 1a. a família de movimento num lugar só (`public/js/utils/motion.js`): as durações e as curvas da C (`M.c` e `SPEC.c` do protótipo) e da reserva A, a espera de 150 ms, o esqueleto por pelo menos 300 ms e a troca dele em 150 ms; «reduzir movimento» lido a cada passagem
  - [x] 1b. a passagem entre as telas (`public/js/utils/screenPassage.js`), dada ao roteador por `app.js`: a tela de agora fica (uma cópia inerte) até a nova chegar; com as transições de vista do navegador, a de agora sai em 90 ms e a nova entra em 210 ms crescendo de 98 % a 100 %; sem elas, a A (sai em 100 ms, entra em 200 ms, só esmaecendo); com «reduzir movimento», na hora; testes primeiro (`test/utils/screenPassage.test.js`)
  - [x] 1c. a espera: a linha laranja sai (`shell/GlobalProgress.tsx`, `stores/progress.js` e o `start` do roteador); depois de 150 ms, o esqueleto da tela (o título de verdade, «Carregando…», blocos cinza parados), e as barras do trecho aceso se mexem; quando a tela chega, toma o lugar dele em 150 ms, só esmaecendo
  - [x] 1d. a falha: o painel «Sem conexão» de hoje entra como uma tela e as barras baixam; a versão nova, o aviso de hoje, com as barras se mexendo; um toque novo ou uma falha encerram na hora a animação em curso (REQ-04); o roteador, os guardas de saída e a medição de uso sem mudança (os testes do roteador de hoje passam sem mudar)
  - [x] 1e. o fogo da barra do menu corre da parada de agora até a nova em 280 ms (`cubic-bezier(.3,0,0,1)`), no computador e no celular, e a parada tocada acende na hora (`stores/screenPassage.js`, `shell/BarMenu.tsx`)
  - [x] 1f. o foco vai para o título da tela nova e o leitor de tela ouve o nome dela («Carregando <tela>» no esqueleto)
  - [x] 1g. a janela do álbum nasce da capa tocada (280 ms) e volta para ela ao fechar (220 ms); as folhas do celular sobem em 280 ms e descem em 200 ms, com a mesma curva (REQ-02)
  - [x] 1h. «reduzir movimento»: tudo troca na hora, o esqueleto e «Carregando…» continuam, as barras paradas (REQ-03)
  - [x] 1i. o orçamento de peso, os testes de arquitetura (o que escreve o DOM fora do React, nada morto) e o typecheck, o eslint e a suíte inteira verdes

## Verification
- [x] TASK-02 a prova no navegador (iPhone e 1280 px; com e sem «reduzir movimento»; sem erro no console) · implements:: REQ-01, REQ-02, REQ-03, REQ-04 · model:: sonnet · rounds:: 4 · evidência: `reports/evidence/F94/proof.md` (268 de 268, Chromium e WebKit)

## Documentation
- [x] `docs/specs/behavior.md` (^app-screen-passage, ^phone-sheet-motion), `docs/specs/info-arch.md` (§ As transições entre as telas: Construído) e `design-system.md` (§ Movimento entre as telas: a C aprovada; § Folha)
