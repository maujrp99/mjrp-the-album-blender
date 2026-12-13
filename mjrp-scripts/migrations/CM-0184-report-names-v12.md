---
id: CM-0184
item: report-names
from: 11
to: 12
---
<!-- cópia carimbada do MJRP Harness · versão 2026-12-13 · fonte 191db6fac · não edite aqui — edite no harness e rode `new_project.py --refresh-kernel` -->
# CM-0184 · report-names@11 → report-names@12

## Por que

A regra geral do MJRP (2026-12-12; F401, UAT-714): «só não peça pra fazerem prototipos e wireframes de coisas passadas, se preciso, mudemos essas regras»; «sem testes e juizes excessivos para coisas passadas»; «o que já foi já foi». Uma nota de migração e um sensor valem só para o que nasce ou muda depois deles; o que já foi fechado fica como está e nunca é erro nem lacuna.

## O que muda

- O `report_types_check.py` não dá erro nem aviso sobre o relatório escrito antes do corte da exigência (o `type:` nasceu em `report-names@2`, o nome do parecer em `@3`, o `status:` da crítica em `@4`; o padrão de nome em `@1`; a data do relatório é a do começo do nome, senão o primeiro commit): o tipo, o `status:` e o nome dos relatórios e pareceres antigos ficam como estão — renomear quebraria a triagem.
- A cláusula de nome de `reports/audits/*.md` ganha `settled_item: report-names`: o arquivo anterior ao corte não reprova o padrão. O relatório novo se julga como antes.

O dia de corte de cada regra é o dia em que chegou ao projeto a versão do item em que aquela exigência **nasceu** (não a versão corrente: uma subida futura não isenta de novo o que fechou antes dela; o MJRP, 2026-12-12): o carimbo `conformance.received` do refresh, senão o primeiro commit da nota de migração no repositório do projeto (o `_settled.py`, que viaja com o kernel). O artefato fechado antes dele é pulado e contado numa linha `[já foi] ...`, que o `--check-note` repete; o dia que não se lê é «não avaliável» (exit 2), nunca aprovação.

## O que o filho faz

1. `python3 mjrp-scripts/new_project.py --refresh-kernel <projeto>` traz os sensores, o catálogo e o `_settled.py`.
2. Roda `python3 mjrp-scripts/conformance_check.py . --check-note CM-0184` e acrescenta `CM-0184` a `conformance.applied`. Nada de antigo se refaz: o que a linha `[já foi]` conta fica como está.

## Como se confere

`conformance_check.py . --check-note CM-0184` sai 0 (com a contagem do que pulou, quando pulou); no harness, `python3 mjrp-scripts/report_types_check_selftest.py` e `python3 mjrp-scripts/_settled_selftest.py` saem 0.

## Quando não se aplica

Projeto sem `reports/`.
