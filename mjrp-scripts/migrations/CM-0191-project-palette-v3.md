---
id: CM-0191
item: project-palette
from: 2
to: 3
---
<!-- cópia carimbada do MJRP Harness · versão 2026-12-12 · fonte 5963f9164 · não edite aqui — edite no harness e rode `new_project.py --refresh-kernel` -->
# CM-0191 · project-palette@2 → project-palette@3

## Por que

A cor do projeto no Control Center é um enfeite de portfólio, não uma exigência (MJRP, 2026-12-12: «o harness pedir cor, também pode tirar isso de exigência de conformidade»; F404, UAT-720). O item aposenta-se: deixa de se aplicar a qualquer perfil.

## O que muda

- O item `project-palette` fica no catálogo só como histórico (as notas CM-0018 e CM-0055 seguem resolvendo), com `applies_to.profiles` vazio: nenhum projeto tem lacuna, aviso ou nota pendente por não declarar `project_palette`. O check da v3 sempre passa.
- O doctor segue conferindo a **forma** de um `project_palette` declarado (um dicionário com `light` e/ou `dark`); forma errada continua sendo erro. O Control Center continua lendo a chave.
- As skills `mjrp-defining-design-systems` e `mjrp-pdlc-bootstrap` passam a só **oferecer** a pergunta da paleta.

## O que o filho faz

Nada. Quem já declara `project_palette` mantém; quem não declara não precisa declarar. O refresh do kernel traz o catálogo novo; acrescentar `CM-0191` a `conformance.applied` é opcional (a nota não aparece como pendente).

## Como se confere

`python3 mjrp-scripts/conformance_check.py . --check-note CM-0191` sai 0 em qualquer projeto, com ou sem `project_palette`.

## Quando não se aplica

Sempre: o item não se aplica a nenhum projeto.
