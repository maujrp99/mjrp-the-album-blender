# Plan — Feature F109 · Spec: [[spec]]

Via rápida, mudança pequena: o mesmo padrão de reordenar da lista de Receitas da Mistura do Painel (`public/js/screens/admin/RecipesPanel.tsx`): arrastar pela linha e duas setas por item.

## Referência
- A lista de Receitas da Mistura do Painel: a alça de arrastar, as setas para cima e para baixo, o número do lugar, o item que acabou de mexer destacado, a linha laranja em cima do item sobre o qual se solta.
- No celular, a linha que a janela já tinha (F76): as duas setas de 44 px e o ×, sem arrastar.

## Onde cada coisa mora

| O quê | Arquivo | Requisito |
|---|---|---|
| A regra de mover um álbum de um lugar para outro (`moveAlbumTo`), o álbum que mexeu por último (`moved`) e a frase do leitor de tela (`said`) | `public/js/screens/albums/seriesEditSession.ts` | REQ-01 |
| A linha do computador (alça, lugar, setas, arrastar), o foco depois de uma seta e a região do leitor de tela | `public/js/screens/albums/SeriesEdit.tsx` | REQ-01 |
| A aparência no computador (a partir de 900 px) | `public/css/modals.css` | REQ-01 |
| O destaque do álbum que mexeu, no celular | `public/css/mobile/home.css` | REQ-01 |
| As duas frases novas, em português e inglês (`albums.edit.movedTo`, `albums.edit.grip`) | `public/js/i18n/pt/albums.js`, `public/js/i18n/en/albums.js` | REQ-01 |

## Decisões de construção
- **Salvar é o de sempre.** A ordem da série é a ordem da lista `albumQueries` da série. «Salvar alterações» faz a mesma escrita que já fazia (`updateSeries` com `{ name, albumQueries }`), uma só, sem chamada nova à rede. «Cancelar» fecha a janela sem escrever: a lista em edição é uma cópia, a série não é tocada.
- **Setas em todo lugar, arrastar só no computador.** No computador cada linha ganha a alça, o número do lugar e as duas setas (32 px), e pode ser arrastada. No celular a linha continua a da F76: as setas de 44 px e o ×, sem alça e sem arrastar (o arrastar do navegador não serve ao toque).
- **O foco fica no álbum que mexeu.** A lista é redesenhada a cada mudança (como sempre foi); depois de uma seta o foco vai para a mesma seta do álbum no lugar novo ou, numa ponta (onde essa seta desliga), para a outra seta dele. Tirar um álbum continua devolvendo o foco à página, como antes.
- **O leitor de tela ouve o lugar novo.** Uma região viva (`aria-live="polite"`), fora da vista, diz «<álbum>: posição 2 de 4» depois de cada movimento (seta ou arrastar). A alça e o número são só para o olho (`aria-hidden`); cada seta tem nome («Subir <álbum>», «Descer <álbum>»).
- **Pontas.** O primeiro não sobe e o último não desce: a seta fica desligada.
- **Estilo fora do script.** A aparência do computador está em `public/css/modals.css`, que o site serve como arquivo: não pesa no script principal.

## Como se prova
- `test/screens/albums/SeriesEdit.reorder.test.tsx`: subir e descer, as pontas desligadas, o foco depois de uma seta (e numa ponta), a frase do leitor de tela, arrastar (para baixo, para cima, soltar fora, soltar no próprio lugar, algo arrastado de fora), salvar grava a ordem nova uma vez, cancelar não grava e a janela reabre na ordem da série, e o celular (setas, sem alça).
- `test/screens/albums/SeriesEdit.phone.test.tsx` (F76): o caso «no computador não há setas» virou «no computador há setas e arrastar».
- `test/screens/albums/AlbumWindows.sameAsBefore.test.tsx`: as páginas da janela que mudaram estão em `test/fixtures/albumWindowsAfterF109.json` (escritas por `reports/evidence/F109/album-windows-after.mjs`), com testes de guarda: tirado o que a F109 acrescentou, cada página é a de antes; o que a janela pede ao mundo de fora (a escrita do salvar) não mudou.
- No navegador, no site construído, Chromium e WebKit, a 1280 e a 390: `reports/evidence/F109/reorder-albums-proof.mjs`, resultado em `reports/evidence/F109/reorder-albums-run.txt`.

## Test plan
> Derivado dos REQ e dos `verified_by` do `spec.md`, escrito no conform de 2026-12-12 14:40; só reúne os testes que já existem, nenhum caso novo.

| REQ | Caso de teste | Critério / estado | Camada | Automatizado? |
|---|---|---|---|---|
| REQ-01 | sem teste declarado no `verified_by` do spec (a verificação é a prova no navegador ou a revisão, ver `tasks.md`) | — | — | não |
