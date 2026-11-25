# F94 — a passagem entre as telas, a maneira C: a prova no navegador (TASK-02)

Ramo `claude/f94-smooth-transitions`, a partir da `main` em `0d05961`. 2026-11-24.

## Como foi feita

`reports/evidence/F94/browser-proof.mjs` (rodado por `run-all.sh`), sobre o **site construído** da ponta do ramo (`npm run build`), servido por um servidor pequeno em 127.0.0.1. Em português (a escolha guardada, `albumblender:lang`). Todo endereço que não é http para 127.0.0.1 é **abortado**: Apple Music (music.apple.com, itunes, js-cdn, api.music), Spotify (open, accounts, api), o Firebase de produção (identitytoolkit, securetoken, firestore, installations, hosting) e qualquer esquema `music://`, `itms://`, `spotify:`. Nenhum app da máquina foi aberto; nenhuma chave nem senha lida ou digitada. A tela lenta e a tela que falha são feitas dentro da página, embrulhando a fábrica da própria rota (`window.router`): a espera, ou o erro que o roteador lê como «sem conexão», vem antes de o arquivo de verdade da tela ser pedido.

Dez rodadas: Chromium e WebKit, 1280 e 390 (iPhone, toque, escala 2), com e sem «reduzir movimento»; e duas no Chromium sem as transições de vista do navegador (`VT=off`: a reserva, a maneira A).

| motor | largura | movimento | passou | falhou |
|---|---|---|---|---|
| Chromium | 1280 | normal | 26 | 0 |
| Chromium | 1280 | reduzir | 24 | 0 |
| Chromium | 390 | normal | 30 | 0 |
| Chromium | 390 | reduzir | 27 | 0 |
| WebKit | 1280 | normal | 26 | 0 |
| WebKit | 1280 | reduzir | 24 | 0 |
| WebKit | 390 | normal | 30 | 0 |
| WebKit | 390 | reduzir | 27 | 0 |
| Chromium, sem transições de vista | 1280 | normal | 25 | 0 |
| Chromium, sem transições de vista | 390 | normal | 29 | 0 |

Total: 268 de 268. Saídas em `raw/run-<motor>-<largura>-<movimento>.txt` e `raw/<…>-results.json`; o que se movia logo depois de cada toque (as animações da transição de vista com duração e atraso, as de `#app`, a fila de fogo), em `raw/<…>-1-change.json`, `-3-waiting.json`, `-4-failed.json`, `-5-two-touches.json`; 45 capturas em `figures/`. Os únicos endereços abortados foram os do Google e do Firebase (login, banco, fontes).

## O que cada rodada confere

1. **Trocar de tela, Álbuns → Mistura** (^f94-screen-change): a parada tocada acende na hora; com as transições de vista, `::view-transition-old(app-screen)` dura 90 ms e `::view-transition-new(app-screen)` 210 ms com 90 ms de atraso; o fogo corre até a parada nova em 280 ms (`cubic-bezier(0.3, 0, 0, 1)`); sem as transições de vista, `#app` sai em 100 ms e entra em 200 ms; com «reduzir movimento», nenhuma animação, nenhuma transição, nenhum fogo correndo. A Mistura chega com o foco no título e «Mistura» no anúncio educado; nada fica se movendo nem preso (sem cópia, sem transição aberta, sem fila de fogo).
2. **Voltar** (^f94-screen-back): o fogo corre de volta (de Mistura a Álbuns); o foco no título da tela. No celular, a tela Álbuns de todas as séries não mostra o título (a barra do topo diz o nome): o foco vai para a própria tela.
3. **Tela lenta, 4 s** (^f94-screen-waiting): no toque, a tela de agora fica (a cópia inerte), sem esqueleto; depois, o esqueleto com «Minha coleção», «Carregando…» e blocos, `aria-busy`; o leitor de tela ouve «Carregando Acervo»; as barras do trecho com a classe `waiting` e a animação `eqb` (com «reduzir movimento», `none`); no celular a barra do topo já diz «Acervo»; **a linha laranja nunca aparece** (um observador conta qualquer `#globalProgress` desde o carregamento: zero). A tela chega, toma o lugar do esqueleto, o foco no título, as barras descansam.
4. **Tela que falha** (^f94-screen-failed): «Sem conexão», o texto de hoje e «Tentar de novo»; as barras com `flat`; nenhuma animação presa, nenhuma transição aberta. «Tentar de novo» traz a tela e as barras voltam.
5. **Dois toques seguidos** (^f94-interrupted): Acervo lento e logo Mistura: vale o último toque; o Acervo nunca desenha por cima; nada fica se movendo; a parada acesa é a do último toque.
6. **A folha do celular** (^f94-sheet-open-close, 390): sobe em 0,28 s com `cubic-bezier(0.3, 0, 0, 1)` e desce em 0,2 s com `cubic-bezier(0.3, 0, 1, 1)`; com «reduzir movimento», não desliza; some depois de descer.
7. Em toda rodada: nenhum erro no console nem na página, a página nunca saiu do site, nenhuma rolagem para o lado.

## O que a prova achou e foi corrigido no caminho

- Uma transição de vista pulada (um toque novo, REQ-04) rejeita a promessa `ready`; sem quem a ouvisse, virava erro no console («Transition was skipped»). Agora é tratada (`utils/screenPassage.js`).
- O foco: a parada do menu tocada (que a barra redesenha no fim) não segura mais o foco; uma tela que desenha o título depois (o Acervo, que lê antes) recebe o foco no título quando ele chega; a tela cujo título está escondido (Álbuns no celular) recebe o foco ela mesma.
- No celular, a barra do topo passou a dizer o nome da tela que vem desde o toque (antes dizia o da tela deixada até o fim).

## O que esta prova não cobre

- **A janela do álbum nascendo da capa**: sem o banco (abortado), nenhum álbum aparece na tela. Coberto por `test/ui/albumWindow/growFromCover.test.ts` (o recorte da capa até a janela em 280 ms, a volta em 220 ms, sem capa cresce no lugar, nada com «reduzir movimento») e pelo teste de que a capa é a do último toque.
- **O aviso de versão nova**: ele recarrega a página; coberto por `test/router.offline.test.js` (a passagem falha «renovando» e as barras seguem se mexendo) e por `test/utils/screenPassage.test.js`.
- **O gesto de voltar do Safari no iPhone** (a animação do próprio sistema): o código pula a animação da página quando o navegador diz que já fez a sua (`hasUAVisualTransition`), mas só um iPhone de verdade mostra.
- A máquina estava carregada (a fila roda em prioridade baixa): as esperas da prova são por condição, não por tempo fixo; os números de duração vêm do que o navegador diz de cada animação, não do relógio.
