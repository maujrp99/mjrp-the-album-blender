# Plan — Feature F107 · Spec: [[spec]]

Via rápida, mudança pequena: constrói-se a variação B que o MJRP escolheu no chat (2026-11-30, «vamos com B»: itálico, com o ano).

## Referência aprovada
- A variação B mostrada ao MJRP no chat: número | título (e embaixo dele a linha do álbum) | duração; os selos de ranking à direita da segunda linha. A linha do álbum tem 12 px, é itálica e cinza (`#a0a0a8`, o cinza do `docs/specs/design-system.md`).

## Onde cada coisa mora

| O quê | Arquivo | Requisito |
|---|---|---|
| A frase «<álbum> · <ano>» de uma faixa (o álbum que a faixa carrega; o ano do álbum da série) | `albumLineOf` em `public/js/screens/playlists/text.ts` | REQ-01 |
| A linha do álbum na faixa do computador: embaixo do título, os selos à direita | `public/js/ui/TrackRow.tsx` (propriedade nova `albumLine`) | REQ-01 |
| Os cartões das playlists entregam a linha a cada faixa | `public/js/screens/playlists/PlaylistCards.tsx` | REQ-01 |
| O celular: o álbum e o ano em itálico, depois do artista | `SubLine` em `public/js/screens/playlists/PhoneParts.tsx`, `.phone-track__album` em `public/css/mobile/playlists.css` | REQ-01 |
| A tela lê os álbuns da série que já estão carregados e os entrega às listas | `albumsOf` em `public/js/screens/playlists/Playlists.tsx` | REQ-01 |

## Decisões de construção
- **De onde vêm o álbum e o ano, sem chamada nova à rede.** A faixa já carrega o nome do álbum (`track.album`). O ano é o do álbum da série, lido dos álbuns já carregados (`albumsStore`), achado pela marca que a mistura deixa na faixa (`originAlbumId`) ou, sem ela, pelo título. Sem os álbuns carregados (um lote salvo aberto para editar, por exemplo) ou sem ano no álbum, aparece só o álbum.
- **A faixa das outras telas não muda.** `TrackRow` é usada em outras telas (álbuns, playlists salvas); a linha só aparece quando a tela entrega `albumLine`. Sem ela, a faixa é desenhada como antes, elemento por elemento.
- **O cinza é escrito na faixa** (`text-[#a0a0a8]`): a classe `text-muted`, usada no resto da faixa, não tem regra no CSS (pendência D4 do design system) e sairia branca.
- **Nome comprido.** No computador e no celular a linha fica numa linha só e é cortada com reticências; o nome inteiro aparece ao pousar o ponteiro (`title`). Os selos não encolhem.
- **«Unknown Album» não é nome de álbum.** Faixa sem álbum conhecido não ganha a linha (no celular fica só o artista).
- **No celular** a linha de baixo já dizia «artista · álbum» em cinza, 14 px (o tamanho de texto do celular). O artista fica; o álbum ganha o ano e o itálico. O tamanho de 14 px foi mantido.
- **Fora das exportações.** Spotify, Apple Music e JSON leem as playlists do serviço, não a tela: nada mudou neles.

## Como se prova
- `test/screens/playlists/albumUnderTrack.test.tsx`: a frase (com ano, sem ano, sem álbum), a faixa do computador (com e sem ano, a ordem título, álbum, selos), a faixa de outra tela igual a antes, e o celular.
- `test/screens/playlists/Playlists.sameAsBefore.test.tsx`: as páginas que mudaram estão em `test/fixtures/playlistsAfterF107.json` (escritas por `reports/evidence/F107/playlists-after.mjs`), com um teste de guarda: tirada a linha do álbum, cada página é a de antes.
- No navegador, a 1280 e a 390: `reports/evidence/F107/`.

## Test plan
> Derivado dos REQ e dos `verified_by` do `spec.md`, escrito no conform de 2026-12-12 14:40; só reúne os testes que já existem, nenhum caso novo.

| REQ | Caso de teste | Critério / estado | Camada | Automatizado? |
|---|---|---|---|---|
| REQ-01 | `test/screens/playlists/albumUnderTrack.test.tsx` (já existente) | `verified_by` do spec | componente | sim |
| REQ-01 | `test/screens/playlists/Playlists.sameAsBefore.test.tsx` (já existente) | `verified_by` do spec | componente | sim |
| REQ-01 | `reports/evidence/F107/album-under-track-run.txt` (já existente) | `verified_by` do spec | componente | sim |
