# Tasks — Feature F94: Transições suaves entre as telas · Plan: [[plan]]
**Approved**: pendente

## Pre-Implementation
- [ ] a F83 chega à produção (a feature só começa depois)
- [x] o MJRP põe a F94 na «Priorizada» · evidência: commit carimbado 79e4135 (2026-11-24)
- [ ] a foto do MJRP da barra laranja do topo, para responder qual é e se sai
- [x] rodada de desenho: protótipo que compara duas ou três maneiras, dentro do design system, respeitando «reduzir movimento», e o comparador (`design/proposals/f94-transitions/prototype-v1.html`, `compare.html`; crítica de UX passa, `reports/audits/2026-11-24-f94-transitions-ux-audit.md`)
- [x] a aprovação do MJRP de uma das maneiras, no comparador · evidência: a maneira C, «2.C» (2026-11-24 20:29); info-arch.md § Protótipos aprovados

## Implementation
- [ ] TASK-01 a escrever depois do desenho aprovado · implements:: REQ-01, REQ-02, REQ-03, REQ-04 · model:: opus

## Verification
- [ ] TASK-02 a prova no navegador (iPhone e 1280 px; com e sem «reduzir movimento»; sem erro no console) · implements:: REQ-01, REQ-02, REQ-03, REQ-04 · model:: sonnet

## Documentation
- [ ] `docs/specs/behavior.md`, `docs/specs/info-arch.md` e `design-system.md`, se mudarem
