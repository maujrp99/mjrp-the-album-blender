---
id: CM-0173
item: session-close
from: 10
to: 11
---
<!-- cópia carimbada do MJRP Harness · versão 2026-11-30 · fonte 49ee0ed03 · não edite aqui — edite no harness e rode `new_project.py --refresh-kernel` -->
# CM-0173 · session-close@10 → session-close@11

## Por que

O app Claude avisa como «arquivada pelo usuário» também a sessão que se arquiva sozinha pela ordem do `session_close.py`, e o orquestrador atribuiu ao MJRP arquivamentos que ele não fez (MJRP, 2026-11-30: «eu nao arquivei nada»).

## O que muda

- A ordem de arquivar que o `session_close.py stop-hook` dá à sessão de fecho verde passa a mandar, ANTES do `archive_session`, uma linha ao orquestrador por `SendMessage` que começa com «Arquivamento automático:» (o que fez, o ramo, o último commit), e o motivo do arquivamento passa a ser «arquivamento automático: fecho verde». O check do item **não muda**.

## O que o filho faz

1. `python3 mjrp-scripts/new_project.py --refresh-kernel <projeto>` traz o `session_close.py`.
2. Roda `python3 mjrp-scripts/conformance_check.py . --check-note CM-0173` e acrescenta `CM-0173` a `conformance.applied`.

## Como se confere

`conformance_check.py . --check-note CM-0173` sai 0; `python3 mjrp-scripts/session_close_selftest.py` sai 0 no harness.

## Quando não se aplica

Projeto que não é `code-app` (o item não se aplica a ele).
