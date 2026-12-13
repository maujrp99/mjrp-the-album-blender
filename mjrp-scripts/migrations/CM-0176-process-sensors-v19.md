---
id: CM-0176
item: process-sensors
from: 18
to: 19
---
<!-- cópia carimbada do MJRP Harness · versão 2026-12-13 · fonte 191db6fac · não edite aqui — edite no harness e rode `new_project.py --refresh-kernel` -->
# CM-0176 · process-sensors@18 → process-sensors@19

## Por que

A `mjrp-designing-ui` passou a rodar `python3 mjrp-scripts/canon_check.py` em toda rodada de tela (2026-12-07): a leitura do cânone de design inteiro e o checklist que recusa mostrar a tela com um «Não». O script não estava no manifesto nem no kernel, então não chegava ao filho e o autoteste do kernel ficou vermelho.

## O que muda

- Chega `canon_check.py`, no `process_sensors.json` com `runs: [skill]` e `skill: mjrp-designing-ui`: a skill o roda à mão, nenhum hook o chama. Ele acha o cânone na cópia carimbada do filho (`docs/wiki/harness/design-canon.md`). O check do item **não muda**.

## O que o filho faz

1. Traz o kernel (`python3 mjrp-scripts/new_project.py <este projeto> --refresh-kernel`): o script chega.
2. `python3 mjrp-scripts/conformance_check.py . --check-note CM-0176` e acrescenta `CM-0176` a `conformance.applied`.

## Como se confere

`conformance_check.py . --check-note CM-0176` sai 0; no harness, `python3 mjrp-scripts/new_project_selftest.py` sai 0.

## Quando não se aplica

Projeto que não é `code-app`.
