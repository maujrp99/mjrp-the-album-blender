---
status: Done
lane: standard
solution_type: feature
imports: ["[[S-74-grow-and-manage-the-blend-algorithms-from-the-cms]]"]
planned_for: "[[ROADMAP#^REL-41]]"
---
# Feature F103: A tela de uma receita com a configuração separada do ajuste de texto
**Approved**: o protótipo, opção C (`design/proposals/f103-recipe-screen/option-c-tabs.html`), pelo MJRP em 2026-11-30 14:02 («opcao C aprovada para essa iteração, pode implementar pls»; `docs/specs/info-arch.md` § Protótipos aprovados). Construída e na `main`, ainda sem o aceite dele.

## Summary
**A feature:** A tela de uma receita no Painel separa o que é configuração da receita (ingredientes, onde começam, blocos, aparência) do que é ajuste de texto (nome, descrição, selo, em português e inglês).

**Por quê:** Palavras do MJRP (2026-11-30): «vamos melhorar essa tela de receita, vamos separar o que é configuracao de feature do que é ajuste de texto? consegue desenhar um novo prototipo separando, considere UX e UI pls?».

**Como saber que funcionou:** Na tela de uma receita, os ingredientes ficam num grupo e o texto e a aparência em outro, cada um com o seu nome; o MJRP acha o que quer mudar sem passar por campos do outro grupo. A referência é a opção que ele aprovar em `design/proposals/f103-recipe-screen/compare.html`.

## Problem Statement
Na tela de uma receita do Painel, os campos de configuração (os ingredientes, onde cada um começa, os blocos) e os de texto e aparência (nome, descrição, selo, cor, ícone) vinham juntos, sem hierarquia: para mudar um, o MJRP passava pelos outros.

## Requirements
- [REQ-01] A tela de uma receita separa a configuração do ajuste de texto, com hierarquia clara entre as duas · fixes S-74
  verified_by:: `test/screens/admin/RecipeTabs.test.tsx` (um caso por estado construído) e a reconferência visual independente `reports/audits/2026-11-30-mjrpalbumblender-v0-visual-parity-recheck-f103.md` (passa, 0 P0 · 0 P1)

## Observable States
Os do protótipo aprovado, em `docs/specs/info-arch.md` § «Estados · a tela de uma receita (F103)»; o que a construção mudou está em § «Construído · o que foi ao código (F103)».
- Construídos: [[info-arch#^f103-recipe-open]], [[info-arch#^f103-recipe-text-look]], [[info-arch#^f103-recipe-unsaved]], [[info-arch#^f103-recipe-saved]], [[info-arch#^f103-recipe-text-invalid]], [[info-arch#^f103-recipe-ze-locks]], [[info-arch#^f103-recipe-blocks]], [[info-arch#^f103-builder-edit]], [[info-arch#^f103-builder-new]], [[info-arch#^f103-builder-no-name]], [[info-arch#^f103-builder-out-of-bounds]]
- Não construídos aqui: [[info-arch#^f103-recipe-confirm]] (a F105 tirou o passo de confirmar) e [[info-arch#^f103-list-duplicated]] (é da F104).

## Prototype Parity
- Prototype: `design/proposals/f103-recipe-screen/option-c-tabs.html`, aprovado em `docs/specs/info-arch.md` § Protótipos aprovados
- Reconferência: `reports/audits/2026-11-30-mjrpalbumblender-v0-visual-parity-recheck-f103.md` (juiz separado, Chromium e WebKit, a 1280 e a 390: passa, 0 P0 · 0 P1 · 7 P2, os P2 listados no `tasks.md`)

## Success Criteria
- Na receita aberta e no construtor há duas abas com nome, «Ingredientes» e «Texto e aparência», e só uma aparece por vez (`test/screens/admin/RecipeTabs.test.tsx`).
- Cada aba diz o que mudou e quantos erros tem; um texto fora do limite segura o «Salvar» e leva ao campo.
- As setas, Home e End trocam de aba pelo teclado.

## Out of Scope
- «Duplicar» na linha da lista: é da F104.
- O passo de confirmar antes de salvar: a F105 o tirou do Painel inteiro.
- Juntar «Configurar» e o construtor numa página só: segue em dois lugares (decisão do agente na rodada de desenho, revisável).

## Open Questions
- Nenhuma em aberto. Os dois P2 da crítica que ficaram (a barra conta receitas e os grupos contam grupos; a linha fechada sem marca de mudança) estão no `plan.md` § Escolhas feitas, item 7.
