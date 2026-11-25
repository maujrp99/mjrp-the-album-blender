---
type: ux-audit
feature: F99
subject: "F99 · reconferência visual independente: a tela «fonte própria com IA» do Painel, a entrada no construtor de receitas e a receita com fonte própria na Mistura (claude/f99-chat-and-recipes até bfba255)"
date: "2026-11-25 17:49"
moment: delivery
judged: "build local do ramo (bfba255) × protótipo aprovado design/proposals/f99-ai-source/prototype-v1.html (v1, aprovada em 2026-11-24 17:50); Chromium e WebKit, 1280 × 800 e 390 × 844; inglês (o roteiro do construtor) e português (a passada do juiz); banco de dados e contas substituídos, a rota da IA respondida pelo próprio teste"
who_judged: separate-agent
verdict: pass
p0: 0
p1: 0
p2: 4
human_decisions: 2
duration_s: 700
status: open
---

# Reconferência visual independente · F99 · a tela do chat e a fonte própria nas receitas

**Veredito: passa (pass), 0 P0 · 0 P1 · 4 P2.** A tela construída bate com o protótipo aprovado nas duas larguras e nos dois navegadores; a receita com fonte própria gera a playlist na Mistura, na ordem da fonte. Quatro divergências menores viraram issues (UAT-340 a UAT-343); duas pedem o olho ou a decisão do MJRP.

## O que foi conferido

| Prova | Resultado |
|---|---|
| O roteiro do construtor (`reports/evidence/F99/source-screen/proof.mjs`) rodado de novo pelo juiz, em Chromium **e WebKit**, a 1280 e 390: entrada no construtor, primeira visita, regra proposta com explicação, fora da linguagem, falha com nome, «tentar de novo», recusa da conferência, salvar (um documento `published/sources`), a volta ao construtor com a fonte escolhida, a receita salva com `own:source-1`, a Mistura lendo a fonte | **100 de 100** (25 por navegador e largura). `recheck-run.txt` |
| A passada do juiz, em português, estado a estado, ao lado do protótipo: vazia, escrevendo, proposta (versão 2, a anterior numa linha), as **três recusas** (a conferência recusou · ainda não temos esse dado · versão mais nova, com «Recarregar»), falhas com nome (sem resposta, muitos pedidos), **o limite do dia** («O limite de hoje acabou · São 50 pedidos por dia»), «Recomeçar» com confirmação, os nomes, salva, o construtor com a ficha «própria» | 62 de 70; as 8 que faltam são do teste do juiz, não da tela (abaixo). Pares `proto-*` × `pt-*` |
| **Gerar a playlist na Mistura com a receita de fonte própria** (a lacuna do construtor): fonte «as mais longas primeiro» (ordem que nenhuma fonte do site dá), receita Top 3 por álbum, dois álbuns entregues pelo teste | **20 de 20**: a playlist sai com R-two, R-four, R-three, J-two, J-three, J-four (as três mais longas de cada álbum, na ordem da fonte) e a tela de Playlists as mostra. `generate-run.txt`, `generate-*-2-playlists.jpg` |
| O resto não se moveu: o CSS novo do Painel tem 0 linhas removidas e tudo sob `.srcs`; o casco troca só o construtor pela tela nova quando ela está aberta; na Mistura mudou só o aviso da receita indisponível. Telas `/admin`, `/admin/recipes`, `/start`, `/albums`, `/playlists`, `/inventory` sem rolagem lateral e sem erro de página | confere. `pt-*-a-*`, `pt-*-b-*`, `pt-*-z-*` |

## O olho nos pares

- **1280:** conversa à esquerda, prévia à direita, lado a lado; «versão N», «Top 2 · 3 · 4», o cartão da regra com «conferida», «Ver como dados» fechado, os nomes e «Salvar fonte» sob a prévia; «Salva.» com «Voltar ao construtor» e «Continuar conversando». A moldura em volta é a do Painel de hoje (F100), aprovada depois do protótipo. `proto-chromium-1280-proposal-chat.jpg` × `pt-chromium-1280-3-proposal-chat.jpg`; `proto-chromium-1280-saved-chat.jpg` × `pt-webkit-1280-10-saved.jpg`.
- **390:** as abas «Conversa» · «Prévia», «Salvar fonte…» numa linha, os cartões de recusa e de falha como no protótipo. Diferença real: o cabeçalho da seção acima (UAT-340).
- **Construtor:** a entrada «Uma fonte própria, criada com IA», e depois a ficha com o selo «própria», «Outra fonte, criada com IA» e o aviso verde. `proto-chromium-1280-builder-saved-chat.jpg` × `pt-chromium-1280-11-builder-chosen.jpg`.

## Divergências reais (issues abertas, todas P2, `fixing (F99)`)

| Issue | O que é | Com quem |
|---|---|---|
| UAT-340 | No celular, o cabeçalho da seção do Painel (cerca de 170 px) fica acima da tela «limpa»; na prévia nenhuma faixa aparece sem rolar | MJRP vê |
| UAT-341 | Na Mistura, o aviso da receita com fonte ilegível é escrito no fim da página, fora da parte visível ao escolher o cartão | agente |
| UAT-342 | «Gerar de novo» mostra a recusa em inglês, com o identificador interno (lacuna declarada; julgada pelo código) | agente |
| UAT-343 | O que o construtor declarou de fora do protótipo: a prévia do construtor não usa a ordem da fonte própria; os nomes são digitados e o cartão se chama «Versão N»; o exemplo «lado B» não cabe na linguagem | MJRP decide |

## As 8 linhas que não passaram, julgadas

| Linha | Julgamento |
|---|---|
| «refusal 2» (4 vezes) | falso positivo do juiz: o título «Ainda não temos esse dado» está na fala da IA acima do cartão, e o teste lia só o cartão. As capturas `pt-*-5-missing.jpg` mostram o título |
| «no console error» a 1280 (2 vezes) | o erro é do próprio teste: na passada em português o juiz apertou «gerar» numa série sem álbuns («Esta série não tem álbuns»). A geração com álbuns está na prova à parte, 20 de 20 |
| «ran to its end» a 390 (2 vezes) | no celular não há «Recomeçar» (o cabeçalho do painel não é desenhado), igual ao protótipo no celular; o teste parou ali. Salvar e voltar ao construtor a 390 estão provados no roteiro em inglês. Dito na UAT-343 |

## Limites

- O sensor do contrato (`sensors.visual`) cobre só a Home e a página de entrada; esta tela foi comparada com capturas próprias do juiz, lado a lado, como nas reconferências da F100.
- Na prova de geração, os álbuns foram entregues pelo teste (uma emenda no pacote servido, a mesma do juiz da F83), porque vêm do Apple Music, bloqueado aqui. O ranking, a receita, a playlist e as telas são os do produto.
- «Gerar de novo» não foi percorrido no navegador. As falhas «crédito», «sessão», «não é administrador», «mensagem longa» e «prévia» não foram forçadas uma a uma (o texto de cada uma existe nos dois idiomas).
- «Nada mais se moveu» foi julgado pela leitura da diferença do ramo e por capturas do ramo, sem um build da base ao lado.
- Bloqueios: Apple, Spotify e todo endereço fora desta máquina abortados; o Firebase de produção nunca foi chamado; a API da IA nunca foi chamada; nenhuma senha, nenhum app do Mac aberto.

## Como rodar de novo

`DIST=<site construído> OUT=reports/evidence/F99/chat-recheck node reports/evidence/F99/chat-recheck/recheck.mjs` (a passada inteira) e o mesmo com `MODE=generate` (a geração na Mistura), pela fila da máquina.
