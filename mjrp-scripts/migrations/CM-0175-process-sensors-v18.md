---
id: CM-0175
item: process-sensors
from: 17
to: 18
---
<!-- cópia carimbada do MJRP Harness · versão 2026-12-13 · fonte 191db6fac · não edite aqui — edite no harness e rode `new_project.py --refresh-kernel` -->
# CM-0175 · process-sensors@17 → process-sensors@18

## Por que

Nasce o item `test-coverage` (CM-0174, F387): cada projeto gera o próprio arquivo de cobertura de testes de uma rodada medida e declara o orçamento da suíte no contrato. O juiz dele é um sensor do processo, e o manifesto o lista.

## O que muda

- Chega `test_coverage_check.py` (com o autoteste), no `process_sensors.json` com `runs: [catalog]`: é a cláusula `script` do item `test-coverage`. Chega junto o gerador `test_coverage.py`, que o juiz importa. O check do item **não muda**.

## O que o filho faz

1. Traz o kernel (`python3 mjrp-scripts/new_project.py <este projeto> --refresh-kernel`): os dois scripts chegam.
2. `python3 mjrp-scripts/conformance_check.py . --check-note CM-0175` e acrescenta `CM-0175` a `conformance.applied`. O arquivo de cobertura em si é a nota CM-0174.

## Como se confere

`conformance_check.py . --check-note CM-0175` sai 0; no harness, `python3 mjrp-scripts/test_coverage_check_selftest.py` sai 0.

## Quando não se aplica

Projeto que não é `code-app`.
