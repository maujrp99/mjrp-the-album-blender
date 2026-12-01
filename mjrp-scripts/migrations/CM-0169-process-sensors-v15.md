---
id: CM-0169
item: process-sensors
from: 14
to: 15
---
<!-- cópia carimbada do MJRP Harness · versão 2026-11-30 · fonte 49ee0ed03 · não edite aqui — edite no harness e rode `new_project.py --refresh-kernel` -->
# CM-0169 · process-sensors@14 → process-sensors@15

## Por que

O board pelo estado gravado falhou num dia em cenários que ninguém tinha mapeado (UAT-605, UAT-606, UAT-608). A F301 mapeou cada evento que muda um card e escreveu um teste por cenário contra o board servido; o juiz que cobra o mapa entra no manifesto dos sensores do processo.

## O que muda

- Chega `board_scenarios_check.py` (com o autoteste), em `harness_only` no `process_sensors.json`: ele cobra o mapa `docs/wiki/board-update-scenarios.md` e os testes do board servido do Control Center, que são do harness. O check do item **não muda**, e nada vai ao filho.

## O que o filho faz

1. `python3 mjrp-scripts/conformance_check.py . --check-note CM-0169` e acrescenta `CM-0169` a `conformance.applied`. Não há arquivo a trazer.

## Como se confere

`conformance_check.py . --check-note CM-0169` sai 0; no harness, `python3 mjrp-scripts/board_scenarios_check_selftest.py` sai 0.

## Quando não se aplica

Projeto que não é `code-app`.
