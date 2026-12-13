---
id: CM-0189
item: arch-critique
from: 1
to: 2
---
<!-- cópia carimbada do MJRP Harness · versão 2026-12-12 · fonte 5963f9164 · não edite aqui — edite no harness e rode `new_project.py --refresh-kernel` -->
# CM-0189 · arch-critique@1 → arch-critique@2

## Por que

A regra geral do MJRP (2026-12-12; F401, UAT-714): «só não peça pra fazerem prototipos e wireframes de coisas passadas, se preciso, mudemos essas regras»; «sem testes e juizes excessivos para coisas passadas»; «o que já foi já foi». Uma nota de migração e um sensor valem só para o que nasce ou muda depois deles; o que já foi fechado fica como está e nunca é erro nem lacuna.

## O que muda

- O item ganha `settled_unless_changed` (`docs/specs/arch.md`, `docs/specs/data-model.md`, `docs/decisions/*.md`): sem mudança de arquitetura desde o corte, não se pede a crítica de arquitetura retroativa — o item passa com a linha `[já foi]`. A próxima decisão de arquitetura a pede. O check, quando roda, é o mesmo.

O dia de corte de cada regra é o dia em que chegou ao projeto a versão do item em que aquela exigência **nasceu** (não a versão corrente: uma subida futura não isenta de novo o que fechou antes dela; o MJRP, 2026-12-12): o carimbo `conformance.received` do refresh, senão o primeiro commit da nota de migração no repositório do projeto (o `_settled.py`, que viaja com o kernel). O artefato fechado antes dele é pulado e contado numa linha `[já foi] ...`, que o `--check-note` repete; o dia que não se lê é «não avaliável» (exit 2), nunca aprovação.

## O que o filho faz

1. `python3 mjrp-scripts/new_project.py --refresh-kernel <projeto>` traz os sensores, o catálogo e o `_settled.py`.
2. Roda `python3 mjrp-scripts/conformance_check.py . --check-note CM-0189` e acrescenta `CM-0189` a `conformance.applied`. Nada de antigo se refaz: o que a linha `[já foi]` conta fica como está.

## Como se confere

`conformance_check.py . --check-note CM-0189` sai 0 (com a contagem do que pulou, quando pulou); no harness, `python3 mjrp-scripts/conformance_check_selftest.py` (o trem roda) e `python3 mjrp-scripts/_settled_selftest.py` saem 0.

## Quando não se aplica

Projeto que não é `code-app`.
