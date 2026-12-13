---
id: CM-0182
item: info-arch
from: 2
to: 3
---
<!-- cópia carimbada do MJRP Harness · versão 2026-12-12 · fonte 5963f9164 · não edite aqui — edite no harness e rode `new_project.py --refresh-kernel` -->
# CM-0182 · info-arch@2 → info-arch@3

## Por que

A decisão do MJRP (2026-12-12; F400, UAT-713): «inventário é importante ter, deveria na verdade atualizar no info-arch.md, isso sim é crítico, a atualizacao do info-arch.md, nao precisa de um inventário, ali deve estar contido o necessário». O item pedia ao `info-arch.md` linhas de inventário `UI-xx` (uma por elemento de tela), e um filho com o `info-arch.md` em dia, sem inventário, aparecia como lacuna. O que importa é o arquivo atualizado com o que está no ar: sitemap, estados com block ID, protótipos aprovados.

## O que muda

- O check do item deixa de pedir linhas `UI-xx`: o `docs/specs/info-arch.md` precisa existir, e a skill dona (`mjrp-designing-ui`) o mantém em dia a cada rodada.
- Um inventário que o filho já tem (a seção `## Inventário do protótipo`) é tolerado: nunca é erro nem lacuna. O aviso W11 do doctor (item do inventário sem destino) só fala em projeto que ainda mantém a seção; sem ela, fica calado.
- A `mjrp-designing-ui` escreve os estados com block ID e a estrutura no `info-arch.md` e não escreve mais um inventário à parte.

## O que o filho faz

1. `python3 mjrp-scripts/new_project.py --refresh-kernel <projeto>` traz o modelo e o catálogo novos.
2. Nada a reescrever: o `info-arch.md` que existe continua valendo, com ou sem inventário. Mantê-lo em dia com a tela no ar é a regra.
3. Roda `python3 mjrp-scripts/conformance_check.py . --check-note CM-0182` e acrescenta `CM-0182` a `conformance.applied`.

## Como se confere

`conformance_check.py . --check-note CM-0182` sai 0 num filho cujo `info-arch.md` não tem nenhuma linha `UI-xx`.

## Quando não se aplica

Projeto sem tela (o item não se aplica a ele).
