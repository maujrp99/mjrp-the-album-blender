---
id: CM-0181
item: info-arch-sections
from: 3
to: 4
---
<!-- cópia carimbada do MJRP Harness · versão 2026-12-13 · fonte 191db6fac · não edite aqui — edite no harness e rode `new_project.py --refresh-kernel` -->
# CM-0181 · info-arch-sections@3 → info-arch-sections@4

## Por que

Decisão do MJRP (2026-12-12; F399, UAT-712): o juiz de UX passa a ser opcional, mas sempre perguntado ao humano (AskUserQuestion) a cada caso. A aprovação dele do protótipo já é o julgamento; «não precisa, MJRP, <data>» satisfaz o que a auditoria satisfazia.

## O que muda

- O registro do protótipo em `## Protótipos aprovados` (`prototype-record.md`) aceita, na linha *Auditoria*, a resposta dele: «não precisa, MJRP, <data hora>».
- A checagem do item **não muda**: muda o que o dono escreve na linha.

## O que o filho faz

1. `python3 mjrp-scripts/new_project.py --refresh-kernel <projeto>`, do harness: traz os modelos novos pelas skills.
2. Os próximos requisitos e registros de aprovação seguem o modelo; os antigos ficam como estão.
3. `python3 mjrp-scripts/conformance_check.py . --check-note CM-0181` e acrescenta `CM-0181` a `conformance.applied`.

## Como se confere

`conformance_check.py . --gaps` não lista `info-arch-sections`.

## Quando não se aplica

Projeto que não é `code-app` (os itens não se aplicam a ele).
