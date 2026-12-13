---
id: CM-0186
item: evidence-folder
from: 4
to: 5
---
<!-- cópia carimbada do MJRP Harness · versão 2026-12-12 · fonte 5963f9164 · não edite aqui — edite no harness e rode `new_project.py --refresh-kernel` -->
# CM-0186 · evidence-folder@4 → evidence-folder@5

## Por que

A regra geral do MJRP (2026-12-12; F401, UAT-714): «só não peça pra fazerem prototipos e wireframes de coisas passadas, se preciso, mudemos essas regras»; «sem testes e juizes excessivos para coisas passadas»; «o que já foi já foi». Uma nota de migração e um sensor valem só para o que nasce ou muda depois deles; o que já foi fechado fica como está e nunca é erro nem lacuna.

## O que muda

- O `evidence_folder_check.py` pula a feature fechada antes do corte (`evidence-folder@2`, onde a pasta por task nasceu): nenhuma pasta `reports/evidence/<TASK-ID>/`, ponteiro ou caixa de task dela se pede depois. Um projeto cujas features fecharam todas antes do corte não tem o que provar. O check do item **não muda**.

O dia de corte de cada regra é o dia em que chegou ao projeto a versão do item em que aquela exigência **nasceu** (não a versão corrente: uma subida futura não isenta de novo o que fechou antes dela; o MJRP, 2026-12-12): o carimbo `conformance.received` do refresh, senão o primeiro commit da nota de migração no repositório do projeto (o `_settled.py`, que viaja com o kernel). O artefato fechado antes dele é pulado e contado numa linha `[já foi] ...`, que o `--check-note` repete; o dia que não se lê é «não avaliável» (exit 2), nunca aprovação.

## O que o filho faz

1. `python3 mjrp-scripts/new_project.py --refresh-kernel <projeto>` traz os sensores, o catálogo e o `_settled.py`.
2. Roda `python3 mjrp-scripts/conformance_check.py . --check-note CM-0186` e acrescenta `CM-0186` a `conformance.applied`. Nada de antigo se refaz: o que a linha `[já foi]` conta fica como está.

## Como se confere

`conformance_check.py . --check-note CM-0186` sai 0 (com a contagem do que pulou, quando pulou); no harness, `python3 mjrp-scripts/evidence_folder_check_selftest.py` e `python3 mjrp-scripts/_settled_selftest.py` saem 0.

## Quando não se aplica

Projeto que não é `code-app` (o item não se aplica a ele).
