# Plan — Feature F105: O Salvar do Painel põe no ar direto · Spec: [[spec]]
**Approved**: via rápida (o MJRP pediu em 2026-11-30: «em todas»; o plano foi escrito junto com a construção)

## Architecture Approach
Nada de novo na arquitetura. Cada seção do Painel já tinha o seu estado de salvar (um «hook» por seção) e a sua barra «Descartar · Salvar»; o passo de confirmar era um estado a mais (`step: 'confirm'`) entre o clique e a gravação. A F105 tira esse estado: o clique em «Salvar» chama a gravação. O que parava o salvar continua parando, porque mora na gravação e não no passo que saiu: a conferência do texto (recusa antes de gravar), o conflito com outro aparelho (a gravação devolve «conflito») e a pergunta ao sair com mudanças não salvas (`leaveGuard.ts`, intocado).

O resumo que o quadro de confirmação dava passou para a mensagem «Salvo e no ar»: cada estado `saved` agora carrega o que foi ao ar (as chaves dos textos, as mudanças da caixa, os campos da identidade, o nome da função).

Receitas da Mistura (`useRecipes.ts`, `RecipesPanel.tsx`, `RecipeBuilder.tsx`) **não** é tocada aqui: sai no ramo da F103, que mexe nos mesmos arquivos (TASK-02).

## Technical Design
| Seção | Módulo | O que muda | REQ |
|---|---|---|---|
| Textos (e toda seção com a barra dos textos) | `usePanel.ts` | saem `askSave`, `back`, `confirm` e o estado `confirm`; entra `saveNow` (confere e grava); `saved` ganha `keys` (os textos que foram ao ar) | 01, 02 |
| | `SaveBar.tsx` | sai o quadro `Confirm`; «Salvar» chama `saveNow`; `Saved` mostra «Salvo e no ar: N textos», as chaves (até 4, «e mais N») e «Todos veem em até 1 minuto…» | 01, 02 |
| Caixa de Álbuns | `useCrate.ts`, `CratePanel.tsx` | saem `askSave`, `back`, `confirm`; entra `saveNow` (só com mudança e os dois lados dentro dos limites); `saved` ganha a contagem por lado e as mudanças (`changesOf`); `Saved` diz quem entrou, quem saiu e se a ordem mudou | 01, 02 |
| Identidade e marca, Ícone e aba, Topo e menu | `SaveBar.tsx` (`keysOf`, `IdentityMessage`), `useIdentity.ts` | os textos com nome dessas telas usam a barra dos textos: publicam no mesmo clique; a identidade (ordem do menu, títulos, ícone, marca) já publicava direto e agora diz o que foi: «Salvo e no ar: a ordem do menu · o ícone» | 01, 02 |
| Texto em arquivo | `FileSection.tsx` | já era um passo só («Pôr no ar N mudanças» depois da revisão); a barra dos textos dessa tela ganha o mesmo «Salvo e no ar» com as chaves. Só comentários mudam no arquivo | 01, 02 |
| Funções | `useSwitches.ts`, `SwitchesSection.tsx` | saem a pergunta («Desligar agora · Cancelar»), `ask`, `cancel`, `asking`, `confirm`; entra `flip(id)`: o clique no interruptor grava; a mensagem do cartão diz «Salvo e no ar: «nome» ligada/desligada» com o que a pergunta dizia (quando some, que dá para religar) | 01, 02 |
| Textos da tela | `public/js/i18n/{pt,en}/admin.js` | saem `admin.confirm.title.*`, `admin.confirm.go`, `admin.crate.confirm.*`, `admin.switches.ask.*`, `admin.switches.confirm.*`, `admin.switches.cancel`; entram `admin.crate.changed.*`, `admin.identity.field.*`; mudam `admin.crate.saved`, `admin.identity.saved`, `admin.switches.saved.*` e as três frases «…depois de você confirmar o que vai» | 02 |
| Estilo | `public/css/admin-skin.css` | `.cms-msg.ok.sum` (uma linha por item do resumo); sai `.cms-feat-ask` | 02 |

Ficam, porque Receitas ainda usa até a F103: `admin.confirm.label`, `admin.confirm.back` e todas as `admin.recipes.confirm.*`. Ficam e são reusadas no «Salvo e no ar» dos textos: `admin.confirm.more`, `admin.confirm.note`.

## Escolhas feitas (o código não respondia)
1. **Funções entra:** ligar ou desligar uma função em produção (os valores do Discogs, a medição de uso) agora é um clique, sem a pergunta. É o que «em todas» diz; o cartão mostra na hora «Salvo e no ar» e que dá para religar ali.
2. **O resumo vem no passado:** o quadro dizia «1 álbum entra», «A ordem … muda»; depois de salvar a frase é «1 álbum entrou», «A ordem … mudou». Por isso as chaves da caixa mudaram de nome (`admin.crate.confirm.*` → `admin.crate.changed.*`): um texto publicado pelo Painel por cima das antigas deixa de valer (nenhum caso conhecido).
3. **A identidade ganhou resumo** (antes dizia só «No ar.»): os campos que foram ao ar, por nome.
4. **«Tentar de novo»** depois de uma falha grava direto, como antes.
5. **Caixa sem mudança** (o conserto de uma caixa publicada fora da regra): «Salvar» grava direto e a mensagem diz que os álbuns, os lados e a ordem são os que a página já mostrava.

## Verification
Testes por seção (um clique em «Salvar» publica e a mensagem aparece): `test/screens/admin/{TextsPanel,CratePanel,SwitchesSection,IdentitySection,TabSection,MenuSection,FileSection,TextsOrganized}.test.tsx`. Portão da publicação rodado sem publicar e reconferência visual independente (duas seções, 1280 e 390): ver `tasks.md` e `docs/log.md`.

## Test plan
> Derivado dos REQ e dos `verified_by` do `spec.md`, escrito no conform de 2026-12-12 14:40; só reúne os testes que já existem, nenhum caso novo.

| REQ | Caso de teste | Critério / estado | Camada | Automatizado? |
|---|---|---|---|---|
| REQ-01 | sem teste declarado no `verified_by` do spec (a verificação é a prova no navegador ou a revisão, ver `tasks.md`) | — | — | não |
| REQ-02 | sem teste declarado no `verified_by` do spec (a verificação é a prova no navegador ou a revisão, ver `tasks.md`) | — | — | não |
