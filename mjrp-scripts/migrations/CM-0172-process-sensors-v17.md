---
id: CM-0172
item: process-sensors
from: 16
to: 17
---
<!-- cópia carimbada do MJRP Harness · versão 2026-12-12 · fonte 5963f9164 · não edite aqui — edite no harness e rode `new_project.py --refresh-kernel` -->
# CM-0172 · process-sensors@16 → process-sensors@17

## Por que

A REQ-03 da F332 promete que o commit que edita a cópia do kit do admin num projeto é recusado, mas só o doctor recusava, e o registro refeito à mão ou a declaração apagada o calavam (reconferência de 2026-11-30, P1-1). Nasce a trava do pre-commit.

## O que muda

- Chega `admin_kit_copy_check.py` (com o autoteste), no `process_sensors.json` com `runs: [pre-commit]` e `taught_by: mjrp-integrating-branches`: recusa o commit que edita um arquivo da cópia do kit, que refaz o digest do registro (`.mjrp-admin-kit.json`) sem mudar a versão ou que apaga o bloco `admin_kit:` com a cópia ainda lá. Onde o projeto não tem o kit, não faz nada. O check do item **não muda**.
- O hook `pre-commit` do kernel chama a trava e deixa de sair cedo quando o projeto tem o registro do kit.

## O que o filho faz

1. Traz o kernel (`python3 mjrp-scripts/new_project.py <este projeto> --refresh-kernel`): o script e o hook chegam.
2. `python3 mjrp-scripts/conformance_check.py . --check-note CM-0172` e acrescenta `CM-0172` a `conformance.applied`.

## Como se confere

`conformance_check.py . --check-note CM-0172` sai 0; no harness, `python3 mjrp-scripts/admin_kit_copy_check_selftest.py` sai 0.

## Quando não se aplica

Projeto que não é `code-app`; para o projeto sem o kit do admin a trava não faz nada.
