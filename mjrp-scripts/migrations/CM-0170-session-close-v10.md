---
id: CM-0170
item: session-close
from: 9
to: 10
---
<!-- cópia carimbada do MJRP Harness · versão 2026-11-30 · fonte 09fad9a3c · não edite aqui — edite no harness e rode `new_project.py --refresh-kernel` -->
# CM-0170 · session-close@9 → session-close@10

## Por que

A UAT-607 (aberta pelo agente) mostrou que a lista de «sessões que entregaram o ramo e pararam sem a entrada de fechamento» acusava sessões ainda trabalhando, e as nomeava pela pasta reaproveitada.

## O que muda

- O `session_close.py` tira da lista a sessão com lease vivo (`session_lease.py`) ou com commit de trabalho na última hora, e a relê a cada turno do orquestrador enquanto a poupa. A linha nomeia o ramo (e o id da transcrição, quando o lease é daquela feature), com o caminho da worktree só como chave de busca. A cobrança no fim do turno da própria sessão vale por ramo.

## O que o filho faz

1. `python3 mjrp-scripts/new_project.py --refresh-kernel <projeto>` traz o `session_close.py`.
2. Roda `python3 mjrp-scripts/conformance_check.py . --check-note CM-0170` e acrescenta `CM-0170` a `conformance.applied`.

## Como se confere

`conformance_check.py . --check-note CM-0170` sai 0; `python3 mjrp-scripts/session_close_selftest.py` sai 0 no harness.

## Quando não se aplica

Projeto que não é `code-app` (o item não se aplica a ele).
