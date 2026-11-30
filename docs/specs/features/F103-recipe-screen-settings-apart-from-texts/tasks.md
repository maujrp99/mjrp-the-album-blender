# Tasks — Feature F103: A tela de uma receita com a configuração separada do ajuste de texto · Plan: [[plan]]
**Approved**: o protótipo, opção C, pelo MJRP em 2026-11-30 14:02

## Pre-Implementation
- [x] a rodada de protótipo (`mjrp-designing-ui`) com a crítica de UX antes de ir ao MJRP — `design/proposals/f103-recipe-screen/compare.html`, `reports/audits/2026-11-30-f103-recipe-screen-ux-audit.md`
- [x] o MJRP aprova uma opção do protótipo — opção C, 2026-11-30 14:02 («opcao C aprovada para essa iteração, pode implementar pls»), `docs/specs/info-arch.md` § Protótipos aprovados

## Implementation
- [x] TASK-01 construir a tela aprovada · implements:: REQ-01
  - Evidência: `test/screens/admin/RecipeTabs.test.tsx` (19 casos: um por estado `^f103-*` construído — aberta, texto e aparência, não salvo, salvo, texto inválido, as travas do Zé, receita de blocos, construtor editar / nova / sem nome / fora dos limites —, o teclado das abas, o português e o modelo dos grupos) e `test/screens/admin/RecipesPanel.test.tsx` (19 casos, atualizados para as abas). Suíte inteira verde em 2026-11-30, já com a `main` junta: 486 arquivos, 6.712 testes. Tipos, lint e peso (`scripts/publication-budget.mjs`) verdes.
  - Não construído: `^f103-recipe-confirm` (a F105 tirou o passo de confirmar) e `^f103-list-duplicated` (é da F104).
## Verification
- [x] TASK-02 reconferência visual independente da tela construída contra `option-c-tabs.html`, a 1280 e a 390 · implements:: REQ-01
  - Evidência: `reports/audits/2026-11-30-mjrpalbumblender-v0-visual-parity-recheck-f103.md` (juiz separado, Chromium e WebKit; segunda passada no commit fcd524b: passa, 0 P0 · 0 P1 · 7 P2; os dois P1 da primeira passada fecharam, medidos) e `reports/evidence/F103/recheck/`.
  - P2 que ficam: a barra do topo alta e a margem lateral de 32 px no celular (casco do Painel); «falta o nome» passa 7 px da aba no construtor em branco a 390 px; as casas de cor e ícone com 40 px a 390 px (7 por linha); o cartão sem «(sem nome)» no construtor; o peso do nome da aba (o site não carrega Syne 600); os dois idiomas desalinham enquanto a frase do nome aparece.

## Documentation
- [x] `docs/specs/info-arch.md` (§ «Construído · o que foi ao código (F103)») e `docs/specs/design-system.md` (§ «A tela de uma receita (F103)», o que está em uso); spec e plano no molde · feito na arrumação de 2026-11-30, a partir do `plan.md` § Escolhas feitas e do commit `fab4f7d`
