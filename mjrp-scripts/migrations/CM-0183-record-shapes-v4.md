---
id: CM-0183
item: record-shapes
from: 3
to: 4
---
<!-- cópia carimbada do MJRP Harness · versão 2026-12-12 · fonte 5963f9164 · não edite aqui — edite no harness e rode `new_project.py --refresh-kernel` -->
# CM-0183 · record-shapes@3 → record-shapes@4

## Por que

A regra geral do MJRP (2026-12-12; F401, UAT-714): «só não peça pra fazerem prototipos e wireframes de coisas passadas, se preciso, mudemos essas regras»; «sem testes e juizes excessivos para coisas passadas»; «o que já foi já foi». Uma nota de migração e um sensor valem só para o que nasce ou muda depois deles; o que já foi fechado fica como está e nunca é erro nem lacuna.

## O que muda

- O `record_shapes_check.py` não julga a feature fechada (Done/Accepted) antes do corte (`record-shapes@1`, onde as formas nasceram), nem o relatório ou a linha do `## History` datados antes dele.
- O `sdd_shape_check.py` (no modo do repositório inteiro) pula a feature fechada antes do corte (`process-sensors@1`, a versão que o levou ao filho): o `## Test plan` do plan.md e o `## Implementation` do tasks.md de uma feature fechada não se pedem depois. O `--staged` não muda: o que um commit traz se julga. O check do item **não muda**.

O dia de corte de cada regra é o dia em que chegou ao projeto a versão do item em que aquela exigência **nasceu** (não a versão corrente: uma subida futura não isenta de novo o que fechou antes dela; o MJRP, 2026-12-12): o carimbo `conformance.received` do refresh, senão o primeiro commit da nota de migração no repositório do projeto (o `_settled.py`, que viaja com o kernel). O artefato fechado antes dele é pulado e contado numa linha `[já foi] ...`, que o `--check-note` repete; o dia que não se lê é «não avaliável» (exit 2), nunca aprovação.

## O que o filho faz

1. `python3 mjrp-scripts/new_project.py --refresh-kernel <projeto>` traz os sensores, o catálogo e o `_settled.py`.
2. Roda `python3 mjrp-scripts/conformance_check.py . --check-note CM-0183` e acrescenta `CM-0183` a `conformance.applied`. Nada de antigo se refaz: o que a linha `[já foi]` conta fica como está.

## Como se confere

`conformance_check.py . --check-note CM-0183` sai 0 (com a contagem do que pulou, quando pulou); no harness, `python3 mjrp-scripts/record_shapes_check_selftest.py` e `python3 mjrp-scripts/sdd_shape_check_selftest.py` e `python3 mjrp-scripts/_settled_selftest.py` saem 0.

## Quando não se aplica

Projeto que não é `code-app` (o item não se aplica a ele).
