---
id: CM-0192
item: visual-sensor
from: 13
to: 14
---
<!-- cópia carimbada do MJRP Harness · versão 2026-12-13 · fonte 37ba7f7eb · não edite aqui — edite no harness e rode `new_project.py --refresh-kernel` -->
# CM-0192 · visual-sensor@13 → visual-sensor@14

## Por que

A UAT-729 (a trava visual não via a via rápida): com a chave `tracking_writer` ligada, o ramo de uma feature nunca muda a `spec.md`, e a trava só decidia a via rápida pelas specs que o ramo mudou. A via rápida (que pede o Touch ID do MJRP no lugar de um relatório de reconferência) nunca era vista.

## O que muda

- Quando o ramo não muda nenhuma spec de feature, o portão tira os ids de feature do nome do ramo pela convenção (`feat/fNN-`, `fix/fNN-`, `claude/fNN-`) e lê a `lane:` (e o `solution_type:`) de cada spec na revisão julgada. A lane vem sempre da spec, nunca do nome; nome sem feature segue a via padrão. O check do item é o mesmo.

## O que o filho faz

1. `python3 mjrp-scripts/new_project.py --refresh-kernel <projeto>` traz o `visual_gate.py` novo.
2. Roda `python3 mjrp-scripts/conformance_check.py . --check-note CM-0192` e acrescenta `CM-0192` a `conformance.applied`. Nada de antigo se refaz.

## Como se confere

`conformance_check.py . --check-note CM-0192` sai 0; `python3 mjrp-scripts/visual_gate_selftest.py` sai 0.

## Quando não se aplica

Projeto sem tela.
