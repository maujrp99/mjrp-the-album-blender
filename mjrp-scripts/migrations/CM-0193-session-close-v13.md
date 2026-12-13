---
id: CM-0193
item: session-close
from: 12
to: 13
---
<!-- cópia carimbada do MJRP Harness · versão 2026-12-13 · fonte 37ba7f7eb · não edite aqui — edite no harness e rode `new_project.py --refresh-kernel` -->
# CM-0193 · session-close@12 → session-close@13

## Por que

A UAT-732 (os worktrees das entregas mescladas ficavam nos filhos): o filho não tem trem de merge, e a limpeza que o fim do trem faz no harness não rodava no fim da entrega dele; além disso a lista de derivados não cobria o que as ferramentas geram num worktree de filho (`web/dist-cloud`, o cache do `.firebase`, `*-debug.log`, caches de bundler, a cópia local do `.env*.local`).

## O que muda

- O `post-merge` do filho (`session_close.py post-merge`) roda, depois do aviso das features abertas, a limpeza dos worktrees mesclados e limpos (`clean-worktrees --apply`), só quando o merge cai no tronco. O que não é derivado fica, com o motivo.
- `structure_rules.json → derived` ganha esses padrões, cada um com dono e porquê; `.env*.local` leva `same_as_main` e só é derivado quando é byte a byte igual ao do checkout principal (senão é dado do MJRP, classe 1).
- O check do item **não muda**.

## O que o filho faz

1. `python3 mjrp-scripts/new_project.py --refresh-kernel <projeto>` traz o `session_close.py`, o `_pathclass.py` e o `structure_rules.json` novos. Atenção: o `structure_rules.json` do filho é cópia do kernel; se o filho declarou derivados próprios, preserve-os ao refrescar.
2. Roda `python3 mjrp-scripts/conformance_check.py . --check-note CM-0193` e acrescenta `CM-0193` a `conformance.applied`.

## Como se confere

`conformance_check.py . --check-note CM-0193` sai 0; no harness, `python3 mjrp-scripts/_pathclass_selftest.py` e `python3 mjrp-scripts/session_close_selftest.py` saem 0.

## Quando não se aplica

Projeto que não é `code-app` (o item não se aplica a ele).
