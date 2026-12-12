# Plan — Feature F87: Um ambiente separado para validar o site antes da produção · Spec: [[spec]]
**Approved**: pendente

## Architecture Approach
Fatia A (escolhida pelo MJRP em 2026-11-21): `scripts/deploy-preview.sh`, com as mesmas verificações de `deploy-site.sh` (lint, testes, build, conferência do build), termina com `firebase hosting:channel:deploy <canal> --expires 7d` e mostra o endereço. Fatia B (não escolhida): um segundo projeto Firebase, seu Firestore, seu Cloud Run, segredos e endereços de retorno; pediria um ADR.

## Technical Design
Esboço. As funções de preparar, construir e conferir saem de `deploy-site.sh` para `scripts/lib/site-build.sh`, usado pelos dois scripts. O script da prévia não tem passo de produção. `--branch <ramo local>` (padrão `main`) faz o script exportar esse ramo em vez da `main`: o que está num ramo (a base em React, a nova home) é validado antes de chegar à `main`. A checagem de «limpo» vale para a pasta onde o ramo está; o `.env` continua o do checkout principal. `deploy-site.sh` (produção) não ganha a opção: só publica a `main`.

## Dependencies
A versão em React (F83) e a nova home são o que se quer validar.

## Documents Consulted
`docs/specs/arch.md` § Delivery strategy, `scripts/deploy-site.sh`, `firebase.json`.

## Risks & Considerations
A prévia usa os dados e o login reais: uma escrita errada nela é escrita na produção (REQ-04).

## Test plan
> Derivado dos REQ e dos `verified_by` do `spec.md`, escrito no conform de 2026-12-12 14:40; só reúne os testes que já existem, nenhum caso novo.

| REQ | Caso de teste | Critério / estado | Camada | Automatizado? |
|---|---|---|---|---|
| REQ-01 | sem teste declarado no `verified_by` do spec (a verificação é a prova no navegador ou a revisão, ver `tasks.md`) | — | — | não |
| REQ-02 | sem teste declarado no `verified_by` do spec (a verificação é a prova no navegador ou a revisão, ver `tasks.md`) | — | — | não |
| REQ-03 | sem teste declarado no `verified_by` do spec (a verificação é a prova no navegador ou a revisão, ver `tasks.md`) | — | — | não |
| REQ-04 | sem teste declarado no `verified_by` do spec (a verificação é a prova no navegador ou a revisão, ver `tasks.md`) | — | — | não |
| REQ-05 | sem teste declarado no `verified_by` do spec (a verificação é a prova no navegador ou a revisão, ver `tasks.md`) | — | — | não |
