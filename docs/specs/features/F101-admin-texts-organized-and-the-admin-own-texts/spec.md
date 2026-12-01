---
status: In Progress
lane: standard
solution_type: feature
imports: ["[[S-83-find-and-edit-every-text-including-the-admin-own]]"]
planned_for: "[[ROADMAP#^REL-41]]"
---
# Feature F101: Os Textos do Painel organizados, com os textos do próprio admin e do menu
**Approved**: o protótipo A2, pelo MJRP em 2026-11-25 20:41 («1. sim»; `docs/specs/info-arch.md` § Protótipos aprovados); ele pôs a F101 em primeiro na ordem. Construída no ramo `claude/f101-texts-organized`, ainda sem o aceite dele.

## Summary
**A feature:** A seção Textos do Painel passa a ter uma organização clara no lugar das 17 pílulas soltas, e passa a incluir os textos do próprio Painel (o admin) e os do menu do app, que hoje não aparecem ali.

**Por quê:** Palavras do MJRP (2026-11-25): «e se eu quiser ajustar os textos do proprio admin, do menu, como faço? Gostaria de incluir isso em Textos, e tb melhorar a UI e UX de Textos, muitas pilulas, está clutter, nao tem uma boa organizacao».

**Como saber que funcionou:** O MJRP acha um texto qualquer (de uma tela do app, do menu ou do próprio Painel) em poucos passos e o edita ali, sem a fileira de pílulas.

## Problem Statement
Textos agrupa por tela do app com uma pílula por tela (17, em três linhas na largura do computador), sem hierarquia nem agrupamento por área. Os textos do Painel (`admin.*`) e os nomes do menu (`shell.*`) não estão na lista editável.

## Requirements
- [REQ-01] Textos organiza as telas numa navegação com hierarquia (por área do app), no lugar da fileira de pílulas, mantendo a busca, o «só os que aguardam você», o português e o inglês lado a lado, a aprovação e o conflito · fixes S-83
  verified_by:: `test/screens/admin/TextsOrganized.test.tsx`, `reports/audits/2026-12-01-mjrpalbumblender-v0-visual-parity-recheck-f101-uat347-348.md`
- [REQ-02] Os textos do próprio Painel (o admin) aparecem em Textos e se editam como os outros · fixes S-83
  verified_by:: `test/screens/admin/TextsOrganized.test.tsx`, `reports/audits/2026-12-01-mjrpalbumblender-v0-visual-parity-recheck-f101-uat347-348.md`
- [REQ-03] Os textos do menu e da moldura do app aparecem em Textos, ligados ao que Topo e menu já edita, sem dois lugares para o mesmo texto · fixes S-83
  verified_by:: `test/screens/admin/TextsOrganized.test.tsx`, `reports/audits/2026-12-01-mjrpalbumblender-v0-visual-parity-recheck-f101-uat347-348.md`

## Observable States
Os do protótipo aprovado, em `docs/specs/info-arch.md` § «Estados · os Textos organizados (F101)» (de ^f101-texts-screen a ^f101-texts-a-phone-sheet), com o que a construção mudou em § «Construído · o que foi ao código (F101)»; e, fora da tela, `docs/specs/behavior.md` § «Os Textos do Painel (F101)»: ^panel-texts-every-text-has-a-screen, ^panel-texts-lists-across-screens, ^panel-own-texts-born-approved, ^panel-own-texts-published, ^panel-texts-one-owner, ^panel-texts-file-keeps-its-order.

## Success Criteria
- Nenhuma pílula de tela em Textos; as telas numa lista por área, com o total e o que aguarda de cada uma (REQ-01).
- «Só os que aguardam você» conta e mostra o que aguarda em todas as telas, por tela (REQ-01).
- Um texto do próprio Painel se acha, se edita e se salva em Textos, e o Painel passa a mostrá-lo (REQ-02).
- Nenhum texto do Painel aparece como «aguardando você» (REQ-02; a decisão está no plano).
- Os oito textos com tela própria aparecem em Textos sem «Editar», com o caminho para a tela dona (REQ-03).

## Out of Scope
Textos da página de entrada que vêm escritos no HTML dela (ficam para quando ela ler o publicado).

## Open Questions
- ~~A proposta de organização sai de uma rodada de protótipo~~ — escolhida pelo MJRP em 2026-11-25: a A2 (a lista ao lado, no formato do índice).
- Os nomes das quatro áreas e das quatro telas do Painel sem nome no menu são propostas do agente, ainda sem a palavra dele; ele os muda em Textos › O Painel › Textos.
