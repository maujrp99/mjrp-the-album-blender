---
id: CM-0174
item: test-coverage
from: 0
to: 1
---
<!-- cópia carimbada do MJRP Harness · versão 2026-12-12 · fonte 5963f9164 · não edite aqui — edite no harness e rode `new_project.py --refresh-kernel` -->
# CM-0174 · test-coverage@0 → test-coverage@1

## Por que

Num filho, em 2026-12-01, o push levou cerca de 9 minutos na trava antes do push, e o MJRP perguntou se o número de testes não era absurdo. Nenhuma skill respondia pelo tempo do build e do push: cada defeito e cada regra viravam teste novo. E a primeira tabela dos testes por categoria e tipo saiu dos nomes dos arquivos e de um classificador por palavra-chave, com números que não vinham de rodada nenhuma (o achado do kaizen de 2026-12-01 08:53).

As decisões do MJRP no dia: cada projeto gera o próprio arquivo de cobertura de testes de uma **rodada medida**, «SEM INVENTAR», com o tempo medido de cada linha; declara no contrato o orçamento da suíte; a `mjrp-ensuring-quality` é dona do custo da suíte; e o harness leva o arquivo de cada projeto à planilha `mjrp-projects-test-coverage` todo dia.

## O que muda

- Item novo, `test-coverage`, com o juiz `test_coverage_check.py`, e o gerador `test_coverage.py`, os dois no kernel.
- O contrato `.mjrp-project.yml` ganha o bloco `test_coverage:` — as rodadas (`runs`: o comando com `{junit}` e a etapa, `push` ou `nightly`), onde estão os testes (`tests_glob`), as regras de tipo por caso (`kinds`) e o orçamento (`budget`: `push_seconds`, `max_share` por tipo, `status` proposta ou confirmado).
- O arquivo `docs/specs/test-coverage.md`, escrito só pelo gerador: as rodadas com o tempo de parede, uma linha por categoria (o que os testes cobrem, a contagem por tipo — unidade, navegador, build, fronteira, integração —, os casos, os arquivos, o tempo em segundos e em minutos) e o orçamento.
- «O que cobre» vem de `docs/specs/test-coverage-notes.json`, escrita lendo os testes (`test_coverage.py describe`), nunca do nome do arquivo; sem ela, a célula mostra os títulos dos casos e diz que a descrição falta.

## O que o filho faz

1. `python3 mjrp-scripts/new_project.py --refresh-kernel <projeto>` traz os dois scripts.
2. Escreva o bloco `test_coverage:` no contrato pelo procedimento da `mjrp-ensuring-quality` (`reference/suite-budget.md`): as rodadas que o projeto já roda, com o JUnit (`pytest --junitxml={junit}`, `node --test --test-reporter=junit --test-reporter-destination={junit}`), as regras de tipo, e o orçamento **marcado `status: proposal`**, tirado da primeira rodada medida. O orçamento vai ao MJRP: ele confirma ou ajusta.
3. `python3 mjrp-scripts/test_coverage.py run .` gera o arquivo. Leia os testes de cada categoria e grave o que eles afirmam com `describe`.
4. `python3 mjrp-scripts/conformance_check.py . --check-note CM-0174` e acrescente `CM-0174` a `conformance.applied`.

## Como se confere

`python3 mjrp-scripts/conformance_check.py . --check-note CM-0174` sai 0 (o check é o `test_coverage_check.py`: o arquivo existe, veio do gerador, os números somam, o push cabe no orçamento e nenhum tipo passa da proporção). O arquivo velho em relação aos testes, a descrição que falta e o orçamento em proposta são aviso, não lacuna.

## Quando não se aplica

No perfil `content` e no `meta`.
