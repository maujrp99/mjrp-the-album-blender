---
id: CM-0179
item: content-audit
from: 13
to: 14
---
<!-- cópia carimbada do MJRP Harness · versão 2026-12-13 · fonte 191db6fac · não edite aqui — edite no harness e rode `new_project.py --refresh-kernel` -->
# CM-0179 · content-audit@13 → content-audit@14

## Por que

Decisão do MJRP (2026-12-12; F398, UAT-711): «nao é pra rodar todo conform, é pra rodar uma unica fez, se já rodou conform, nao tem que rodar, a nao ser que o humano peça explicitamente». E a regra geral: «o que já foi já foi» (nada é retroativo: uma nota ou um sensor vale só para o que nasce ou muda depois dela). O `content_audit_check.py` invalidava o relatório de auditoria, e o arquivo de cada juiz, quando eram anteriores ao último refresh do kernel ou à nota mais nova recebida: cada conform mandava rodar a auditoria inteira de novo.

## O que muda

- `mjrp-scripts/content_audit_check.py`: saem os dois pisos de data (`audit_before_note`, e o `judge_file_invalid` por data). O relatório que existe e passou vale para sempre. `audit_row_missing` (item novo do catálogo sem linha na tabela) vira só aviso, nunca lacuna: item novo não reabre a auditoria feita. `anchor_aging` já era só aviso.
- Quem nunca rodou a auditoria segue com a lacuna `audit_missing`: ela roda uma vez. Sem condição de avaliar, a saída continua 2.
- A skill `mjrp-pdlc-bootstrap` (modo conform) pergunta ao humano, com AskUserQuestion, se faz a auditoria de conteúdo completa, parcial (quais itens) ou nenhuma; com a auditoria já feita, o padrão é «nenhuma», e só roda de novo a pedido explícito do humano.
- O check do item não muda.

## O que o filho faz

1. `python3 mjrp-scripts/new_project.py --refresh-kernel <projeto>`, do harness: traz o `content_audit_check.py` novo.
2. `python3 mjrp-scripts/conformance_check.py . --check-note CM-0179` e acrescenta `CM-0179` a `conformance.applied`. As notas de `content-audit` pendentes (CM-0108 em diante) passam a fechar com o relatório que já existe, sem auditoria nova.

## Como se confere

`conformance_check.py . --check-note CM-0179` sai 0 num filho que já tem um relatório de auditoria aprovado, mesmo com refresh do kernel ou nota mais nova depois dele; no harness, `python3 mjrp-scripts/content_audit_check_selftest.py` sai 0.

## Quando não se aplica

Projeto sem auditoria de conteúdo no catálogo (o item não se aplica a ele). Um filho que nunca rodou a auditoria continua com a lacuna e roda uma vez.
