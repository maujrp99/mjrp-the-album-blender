# Tasks — Feature F105 · Plan: [[plan]]

## Implementation
- [x] TASK-01 Salvar sem passo de confirmação em Textos, Caixa, Identidade, Ícone e aba, Topo e menu, Texto em arquivo e Funções · implements:: REQ-01
  - Evidência: um clique em «Salvar» grava, sem quadro no meio, em `test/screens/admin/TextsPanel.test.tsx` («one click on «Save» publishes…»), `CratePanel.test.tsx` (3 casos «F105»: publica; o conserto da caixa; um lado fora dos limites segura o «Salvar»), `SwitchesSection.test.tsx` (2 casos: desligar e ligar num clique), `IdentitySection.test.tsx`, `TabSection.test.tsx`, `MenuSection.test.tsx`, `FileSection.test.tsx`, `TextsOrganized.test.tsx`. O que para o salvar continua parando, nos mesmos arquivos: o texto que não passa na conferência («refuses a text without the {count}…»), o conflito com outro aparelho (Textos, Caixa, Funções, Texto em arquivo) e a pergunta ao sair (`leaveGuard.ts` intocado). Verdes em 2026-11-30: 484 arquivos, 6671 testes (1 pulado); tipos e lint sem erro.
- [ ] TASK-02 Receitas da Mistura sem o passo (no ramo da F103) · implements:: REQ-01
- [x] TASK-03 «Salvo e no ar» com o resumo · implements:: REQ-02
  - Evidência: os mesmos casos conferem a mensagem. Textos: «Saved and live: 2 texts.», as chaves e «Everybody sees it within a minute…». Caixa: a contagem por lado, quem entrou, quem saiu, a ordem. Identidade: «Saved and live: the order of the menu.» (`MenuSection.test.tsx`), os dois títulos de aba (`TabSection.test.tsx`). Funções: «Saved and live: «Discogs values» is off. … You can turn it back on here.». Texto em arquivo: a barra diz «Saved and live: 1 text.» com a chave. Peso da publicação medido sem publicar: script principal 207.607 B, depois da primeira tela 281.589 B, dentro dos tetos com a margem (tetos intocados).

## Depois da construção
- [ ] TASK-04 passo retroativo da via rápida: `info-arch.md` (os estados «confirmar» do Painel: ADM-04, `^f100-identity-confirm`, a linha do Texto em arquivo), o inventário de copy, o PRD e o manual (`docs/manual/17_Frontend_Services.md`). `behavior.md` já diz que ligar e desligar uma função é um toque · implements:: REQ-01, REQ-02
- [ ] TASK-05 conferir no Painel de produção, com a conta de super admin, depois de publicado · implements:: REQ-01, REQ-02
