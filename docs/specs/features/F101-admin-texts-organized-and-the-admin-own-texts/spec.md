---
status: In Progress
lane: standard
solution_type: feature
imports: ["[[S-83-find-and-edit-every-text-including-the-admin-own]]"]
planned_for: "[[ROADMAP#^REL-41]]"
---
# Feature F101: Os Textos do Painel organizados, com os textos do próprio admin e do menu
**Approved**: pendente. Em esboço, esperando o protótipo e a ordem do MJRP.

## Summary
**A feature:** A seção Textos do Painel passa a ter uma organização clara no lugar das 17 pílulas soltas, e passa a incluir os textos do próprio Painel (o admin) e os do menu do app, que hoje não aparecem ali.

**Por quê:** Palavras do MJRP (2026-11-25): «e se eu quiser ajustar os textos do proprio admin, do menu, como faço? Gostaria de incluir isso em Textos, e tb melhorar a UI e UX de Textos, muitas pilulas, está clutter, nao tem uma boa organizacao».

**Como saber que funcionou:** O MJRP acha um texto qualquer (de uma tela do app, do menu ou do próprio Painel) em poucos passos e o edita ali, sem a fileira de pílulas.

## Problem Statement
Textos agrupa por tela do app com uma pílula por tela (17, em três linhas na largura do computador), sem hierarquia nem agrupamento por área. Os textos do Painel (`admin.*`) e os nomes do menu (`shell.*`) não estão na lista editável.

## Requirements
- [REQ-01] Textos organiza as telas numa navegação com hierarquia (por área do app), no lugar da fileira de pílulas, mantendo a busca, o «só os que aguardam você», o português e o inglês lado a lado, a aprovação e o conflito · fixes S-83
- [REQ-02] Os textos do próprio Painel (o admin) aparecem em Textos e se editam como os outros · fixes S-83
- [REQ-03] Os textos do menu e da moldura do app aparecem em Textos, ligados ao que Topo e menu já edita, sem dois lugares para o mesmo texto · fixes S-83

## Out of Scope
Textos da página de entrada que vêm escritos no HTML dela (ficam para quando ela ler o publicado).

## Open Questions
- A proposta de organização sai de uma rodada de protótipo (`mjrp-designing-ui`), com duas ou três opções num comparador, para o MJRP escolher.
