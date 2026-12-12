---
id: CM-0177
item: process-sensors
from: 19
to: 20
---
<!-- cópia carimbada do MJRP Harness · versão 2026-12-12 · fonte 075fe0cbc · não edite aqui — edite no harness e rode `new_project.py --refresh-kernel` -->
# CM-0177 · process-sensors@19 → process-sensors@20

## Por que

A regra fundamental do board (MJRP, 2026-12-12; F397, S-268): só o orquestrador grava o tracking, na `main` do checkout principal. A trava que a cobra, `tracking_writer_check.py`, entra no pre-commit do harness, desligada pela chave `tracking_writer` do contrato.

## O que muda

- Chega ao `process_sensors.json` o `tracking_writer_check.py`, em `harness_only` (o filho o recebe no passo dos filhos, depois que o MJRP parar os outros projetos) e em `taught_by` com `mjrp-integrating-branches`. O check do item **não muda**.

## O que o filho faz

1. Traz o kernel (`python3 mjrp-scripts/new_project.py <este projeto> --refresh-kernel`): o manifesto chega; a trava é só do harness por ora.
2. `python3 mjrp-scripts/conformance_check.py . --check-note CM-0177` e acrescenta `CM-0177` a `conformance.applied`.

## Como se confere

`conformance_check.py . --check-note CM-0177` sai 0; no harness, `python3 mjrp-scripts/new_project_selftest.py` e `python3 mjrp-scripts/tracking_writer_check_selftest.py` saem 0.

## Quando não se aplica

Projeto que não é `code-app`.
