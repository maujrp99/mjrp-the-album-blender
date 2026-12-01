# Proposta — os álbuns da página de entrada como escolha do The Album Blender (F95, TASK-01)

Rodada 1 de protótipo, 2026-11-23. Ramo `wip/f95-blender-curation-prototype`. Nada em `public/` mudou.

- **Comparador (repositório):** `design/proposals/f95-blender-curation/comparator.html`
- **Comparador publicado (artefato do Claude, privado):** https://claude.ai/artifact/FhWNQqENfJUgMtPdnjKDxn
- **Estado:** esperando a escolha do MJRP. Nenhuma opção está aprovada.

## Recomendação, em uma frase

«Seleção do Blender» como selo sobre a caixa: aparece na primeira tela, não pesa na página e não cria prazo para o dono.

## O pedido, nas palavras dele

O MJRP, 2026-11-23, sobre os álbuns da página de entrada: «E pensando que esses albuns que temos na home, tenhamos alguma forma de deixar como indicacao/curadoria da semana do The Album Blender, o que acha? Acha que precisa prototipar?»

O orquestrador respondeu que «da semana» é uma promessa de trocar os álbuns toda semana, que «Seleção do Blender» diz o mesmo sem prazo, e propôs uma rodada curta com as duas formas. O MJRP: «2. faça».

## O que foi lido antes de desenhar

- A página real: `public/splash.html`, `public/splash/covers.js` (os 15 álbuns reais, cada um com capa e endereço do Apple Music), `public/splash/copy.js` (todo o texto, em português e inglês), `public/splash/splash.js`, `scripts/entryPage.mjs`.
- A spec, o plano e as tarefas da F95, e o requisito de origem (S-77).
- `docs/specs/design-system.md` (fogo, equalizador, Syne; rótulo pequeno a 12 px, peso 700).
- A habilidade de desenho do harness: a rodada de redesenho, versões e prévias, os três níveis.

Contado na página de hoje: 15 álbuns reais (8 no lado A, 7 no lado B); a página não diz em lugar nenhum de quem é a escolha; o lugar de um rótulo sobre a caixa já existe (é onde o conjunto fictício mostra «Álbuns fictícios · arte original»).

## Como o protótipo é feito (fidelidade)

O quadro do comparador **é a página de entrada real**: `build/build.mjs` monta `public/splash.html` com o próprio código do site (`fillEntryPage`, conjunto real), embute o estilo do menu, a marca e o script da página, e só então acrescenta a camada da proposta (`build/variant.css`, `build/variant.js`, `build/strings.json`). Nada foi redesenhado de memória. As capas vêm do mesmo endereço que a página real usa; na cópia publicada elas vão embutidas, porque o artefato não carrega imagem de fora (essa cópia não fica no repositório).

**Segurança:** nenhum botão do protótipo aponta para um serviço de música. A montagem troca todo endereço do Apple Music por `#`, falha se sobrar algum, e o clique em qualquer botão que sairia da página só mostra «No protótipo, este botão não abre nada.»

## Os eixos e as opções

### Eixo 1 — o nome e a promessa

| Opção | O que mostra | O visitante ganha | O dono se compromete |
|---|---|---|---|
| «Curadoria da semana» | o nome e a semana (23–29 nov) | sabe que a escolha é desta semana | trocar os álbuns toda semana; se atrasar, a data fica velha |
| «Seleção do Blender» **(recomendada)** | só o nome | sabe que a escolha é da casa | nenhum prazo |
| «Na caixa do Blender» *(proposta do agente)* | o nome e «desde 23 nov» | sabe desde quando a escolha está ali | nenhum prazo; a data só conta a última troca |

A terceira é do agente: tenta dar o sinal de «está fresco» sem prometer cadência. Risco dela: uma data antiga na página também envelhece mal; por isso a data é opcional.

### Eixo 2 — onde aparece (ambição)

| Nível | O que é | O visitante ganha | Custo na página |
|---|---|---|---|
| **Referência** | a página de hoje | nada novo | nenhum |
| **Elevar — selo sobre a caixa** **(recomendado)** | um rótulo pequeno no canto da caixa, no lugar e no padrão que a página já tem para rótulos, com as barras do equalizador paradas, em fogo | lê na primeira tela (celular e computador) que os álbuns são uma escolha do Blender | uma linha de texto; a página não cresce nem carrega nada a mais |
| **Transformar — faixa própria** | o selo vira um link («ver todos») para uma seção nova no fim da página, antes do rodapé: título, uma frase, e os 15 álbuns numa fileira que rola para o lado, cada um com capa, artista, ano, nota opcional e o botão «Ouça no Apple Music» | vê todos os álbuns de uma vez, cada um com o botão do Apple Music | medido: +693 px no celular (a página vai de 4672 a 5365 px, quase uma tela) e +639 px no computador (4578 a 5218 px); as capas são as mesmas da caixa, nada a mais para baixar; 15 botões a mais; uma seção a mais para manter e, se quiser, notas para escrever |

Os dois níveis mostram os mesmos 15 álbuns do mesmo modelo de dados. O que cada um preserva: a ordem das histórias, a caixa, a legenda com o crédito «Capa do Apple Music», o rodapé com o crédito das capas, a primeira tela. O selo e a faixa são texto parado: não têm animação, então «reduzir movimento» não muda nada neles.

## Por que essa recomendação

- O pedido é dizer que os álbuns são uma escolha da casa. O selo faz isso onde os álbuns estão, na primeira tela, sem mexer no resto.
- «Da semana» só vale a pena quando trocar os álbuns custar minutos. Hoje a troca é um arquivo no código e uma publicação; o painel de conteúdo ainda não está no ar.
- A faixa é o caminho natural **depois** do painel: quando os álbuns e as notas forem editados lá, ela ganha sentido. O selo não fecha essa porta.

## Decisões do agente, reversíveis

- O selo usa o lugar do rótulo dos álbuns fictícios (canto superior esquerdo da caixa). Os dois nunca aparecem juntos: a indicação só vale para álbuns reais.
- No celular, o nome fica numa linha e a data embaixo; na faixa, o «ver todos» vira só a seta.
- A faixa fica no fim da página (depois do convite), para não quebrar a caixa fixa ao lado das histórias no computador.
- A faixa mostra os 15 álbuns; cinco têm nota, para mostrar como fica com e sem.
- O equalizador do selo é parado: na página, só o botão principal e a barra do menu se movem.

## Textos — o que é de quem

- **Do MJRP:** «Curadoria da semana» (do pedido: «curadoria da semana»).
- **Da conversa com o orquestrador:** «Seleção do Blender».
- **Já na página (aprovado):** «Ouça no Apple Music», «Listen on Apple Music».
- **Propostos pelo agente** (nenhum é final até ele dizer):

| Onde | Português | Inglês |
|---|---|---|
| nome, 3ª opção | Na caixa do Blender | In the Blender's crate |
| nome em inglês da 1ª | — | Picks of the week |
| nome em inglês da 2ª | — | The Blender's Selection |
| data no selo | 23–29 nov · desde 23 nov | Nov 23–29 · since Nov 23 |
| linha sobre o título da faixa | The Album Blender · semana de 23 a 29 de novembro / The Album Blender indica / The Album Blender · desde 23 de novembro | The Album Blender · week of November 23–29 / The Album Blender recommends / The Album Blender · since November 23 |
| frase da faixa | Os discos da caixa desta página, escolhidos pelo The Album Blender. | The records in this page's crate, picked by The Album Blender. |
| link do selo | ver todos | see all |
| nota de exemplo (The Velvet Underground & Nico) | A capa da banana. Comece por «Venus in Furs». | The banana cover. Start with “Venus in Furs”. |
| nota de exemplo (The Dark Side of the Moon) | Para ouvir de ponta a ponta, sem pular faixa. | To hear from end to end, no skipping. |
| nota de exemplo (Dummy) | Bristol, 1994. Fica melhor à noite. | Bristol, 1994. Better at night. |
| nota de exemplo (Mezzanine) | Grave fundo e clima denso do começo ao fim. | Deep bass and a dense mood from start to finish. |
| nota de exemplo (Admirável Chip Novo) | Rock brasileiro de 2003 que não envelheceu. | Brazilian rock from 2003 that has not aged. |
| aviso do protótipo (não vai ao site) | No protótipo, este botão não abre nada. | In the prototype, this button opens nothing. |

As datas e as notas são exemplos; o protótipo diz isso na dobra «O que é real e o que é exemplo».

## O que foi conferido, e o que não foi

Conferido no Chrome (Playwright), com um servidor local descartável já parado, em 1280 × 900 e em 390 × 844, em português e em inglês, nas sete telas (hoje; três nomes no selo; três nomes na faixa), no arquivo do repositório e na cópia publicável:

- nenhum erro no console, nenhuma rolagem para o lado (no comparador e dentro do quadro);
- as 15 capas carregam; o selo fica dentro da primeira tela nas duas larguras e não encosta no botão de pausa;
- a faixa tem 15 álbuns e 5 notas; nenhum link para fora dentro do quadro; os endereços `music.apple.com`, `itunes.apple.com` e `open.spotify.com` estavam bloqueados e não foram pedidos nem uma vez; nenhum botão de saída foi clicado.

Não visto: um iPhone de verdade; o navegador da Apple; a página sem script e com «reduzir movimento» (na página real o selo e a faixa seriam escritos pelo build, como o resto do texto — aqui um script os acrescenta); a caixa em 3D (o navegador de teste não tem a placa gráfica, mostrou a caixa simples; o selo fica por cima das duas); o artefato aberto depois de publicado; contraste medido por ferramenta.

Sem comparação lado a lado com a página de hoje: num quadro de 1280 px, duas páginas lado a lado ficam ilegíveis. A referência é o terceiro botão de «Onde aparece».

## As perguntas em aberto da spec

| Pergunta da spec | Esta rodada |
|---|---|
| O nome | **responde, com a escolha dele** entre três |
| O rótulo e onde aparece | **responde, com a escolha dele** entre selo e faixa, no celular e no computador |
| Quem troca e de quanto em quanto tempo | **em parte:** o nome escolhido decide se há prazo; quem troca e o que acontece se atrasar ficam |
| Depende do CMS ou começa no código | **fica.** O selo cabe no arquivo de hoje (um texto e uma data opcional); a faixa com notas pede o painel ou um arquivo maior |
| Apple Music como primeiro caminho | **em parte:** o protótipo mostra só o Apple Music; outros serviços ficam |
| Vale para os dois lados da caixa ou só uma parte | **fica.** O protótipo assume os 15 |

## Perguntas para ele

1. O nome e o lugar (uma resposta: por exemplo «Seleção, selo»).
2. Se for «da semana»: quando a troca atrasa, a data some sozinha depois de sete dias ou fica?
3. A indicação vale para os 15 álbuns ou só para uma parte?
4. Só Apple Music no botão, ou também outros serviços?
5. Começa já, no arquivo de hoje, ou espera o painel de conteúdo?

## Arquivos

- `comparator.html` — o comparador (gerado; não editar à mão).
- `build/build.mjs` — a montagem; `build/comparator.tpl.html` — a moldura do comparador; `build/variant.css`, `build/variant.js`, `build/strings.json` — a proposta; `build/cost-band.txt` — o custo medido da faixa.
- Refazer: `node design/proposals/f95-blender-curation/build/build.mjs` (usa o `esbuild` do `node_modules` do projeto).
