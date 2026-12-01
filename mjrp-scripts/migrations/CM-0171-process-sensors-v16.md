---
id: CM-0171
item: process-sensors
from: 15
to: 16
---
<!-- cópia carimbada do MJRP Harness · versão 2026-11-30 · fonte 49ee0ed03 · não edite aqui — edite no harness e rode `new_project.py --refresh-kernel` -->
# CM-0171 · process-sensors@15 → process-sensors@16

## Por que

O MJRP define as regras e pode mandar quebrá-las, mas as travas recusavam até a ordem dele (2026-11-30: «todas as travas devem ter isso»). A F385 (CC-ADR-0070) dá a toda trava a dispensa dele, provada pelo Touch ID.

## O que muda

- O `taught_by` do `process_sensors.json` ganha `waiver.py` como `none: <motivo>`: não é trava, é a dispensa que toda trava consulta antes de recusar. O check do item **não muda**.
- Chegam ao filho, pelo kernel, `waiver.py`, `waiver_selftest.py`, `_p256.py` e `waiver_gate.py`; as travas do filho perguntam pela dispensa. A chave pública é a do harness.

## O que o filho faz

1. `python3 mjrp-scripts/conformance_check.py . --check-note CM-0171` e acrescenta `CM-0171` a `conformance.applied`. Os arquivos chegam no refresh do kernel.

## Como se confere

`conformance_check.py . --check-note CM-0171` sai 0; `python3 mjrp-scripts/waiver_selftest.py` sai 0.

## Quando não se aplica

Projeto que não é `code-app`.
