---
id: CM-0178
item: session-close
from: 11
to: 12
---
<!-- cópia carimbada do MJRP Harness · versão 2026-12-12 · fonte 5963f9164 · não edite aqui — edite no harness e rode `new_project.py --refresh-kernel` -->
# CM-0178 · session-close@11 → session-close@12

## Por que

A regra fundamental do board (MJRP, 2026-12-12; F397, S-268): a sessão de página não grava tracking, e o log é do orquestrador. O fecho da sessão não pode mais exigir a entrada de fechamento no log do branch.

## O que muda

- Com a chave `tracking_writer: on` no contrato do checkout principal, o `session_close.py` (o `stop-hook`, o `check` e o `merge_train.py session-check`) julga o fecho pelo relato `delivered` da sessão (`tracking_report.py report <item> delivered`): enviado e para o HEAD, a sessão declarou o fim; aplicado pelo orquestrador, o fecho é verde. As tasks e o `## Now` deixam de ser conferidos no branch. Desligada (o padrão), nada muda. O check do item **não muda**.

## O que o filho faz

1. `python3 mjrp-scripts/new_project.py --refresh-kernel <projeto>` traz o `session_close.py` e o `_tracking.py`.
2. Roda `python3 mjrp-scripts/conformance_check.py . --check-note CM-0178` e acrescenta `CM-0178` a `conformance.applied`.

## Como se confere

`conformance_check.py . --check-note CM-0178` sai 0; no harness, `python3 mjrp-scripts/session_close_selftest.py` e `python3 mjrp-scripts/tracking_report_selftest.py` saem 0.

## Quando não se aplica

Projeto que não é `code-app` (o item não se aplica a ele).
