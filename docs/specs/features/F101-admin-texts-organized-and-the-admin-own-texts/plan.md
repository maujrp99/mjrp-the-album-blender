# Plan — Feature F101: Os Textos do Painel organizados, com os textos do próprio admin e do menu · Spec: [[spec]]
**Approved**: o protótipo A2 foi aprovado pelo MJRP em 2026-11-25 20:41 (`docs/specs/info-arch.md` § Protótipos aprovados); este plano descreve como ele foi construído.

## Architecture Approach
A seção Textos é do próprio V0, dentro do casco do kit (F100). Nada muda no kit, no banco nem no servidor: a F101 é só tela e modelo.

- **O mapa** (`public/js/screens/admin/textsMap.ts`, dados puros): as quatro áreas com as telas na ordem de leitura; as telas do próprio Painel pela segunda parte da chave `admin.*`; a chave do dicionário que dá nome a cada tela; os oito textos com tela própria (`OWNED`) e as notas de quem é o quê.
- **O modelo** (`model.ts`): `arrange` devolve os textos por área e tela, com a contagem e o que aguarda; `foundIn` devolve a busca, ou «só os que aguardam você», agrupada por tela. Uma tela que o mapa não conhece (área nova do dicionário, órfão) vai para o fim de «Em todas as telas»: nenhum texto some.
- **A navegação** (`TextsNav.tsx`): a lista por área no formato do índice, o botão do celular e a folha «Escolha a tela». **A seção** (`TextsPanel.tsx`): a tela aberta com o cabeçalho e as primeiras 30 linhas, e as listas entre telas, um grupo por tela com seis linhas.
- **Os textos do próprio Painel** (REQ-02): o dicionário do Painel (`admin.*`) entra nos textos que a seção lista (`panelCode.ts`). Para o Painel passar a falar o que foi publicado, a rota do Painel soma o inglês dele à reserva do leitor do site (`extendPublishedReserve`, a mesma porta da F93); para quem só visita o site essas chaves continuam desconhecidas e são ignoradas, como já eram.
- **Um dono por texto** (REQ-03): a linha de um texto de `OWNED` mostra o selo «muda em <tela>» e o botão «Abrir <tela> →» no lugar de «Editar»; a aprovação do português continua em Textos. Um teste prende a lista às chaves que Topo e menu, Ícone e aba e Identidade e marca editam.

## Decisão: o estado «aguardando você» e os textos do próprio Painel
**Regra de hoje:** um texto em português aguarda quando a chave não está na lista de aprovados (`cmsWork/approved_pt`). Por ela, os textos do Painel (883 antes desta feature, 915 com os 32 que ela soma) entrariam todos aguardando, e os dois ou três que de fato esperam ficariam enterrados.

**Decidido:** os textos do próprio Painel **nascem aprovados**. A regra fica no modelo (`bornApproved`: a chave começa com `admin.`), não no banco.
- **Por quê:** «aguardando você» existe para o português do **site** que um agente propôs e o dono ainda não leu. O Painel é a ferramenta do dono, só ele a lê, e ele já a usa em português todo dia.
- **O que se ganha:** nada é gravado no banco para isso (a lista de aprovados não cresce 915 chaves, nenhuma migração, nenhuma regra nova); a contagem «Espera você» continua dizendo só o que é do site.
- **O que se paga:** um texto novo do Painel que um agente escrever também nasce aprovado, sem passar pela fila. Ele aparece na tela que o dono usa e muda em Textos como qualquer outro.
- **Alternativa descartada:** gravar as 915 chaves na lista de aprovados na primeira abertura. Escreveria no banco sem o dono pedir e repetiria a cada texto novo do Painel.

## O que difere do protótipo
- **13 telas na área «O Painel», não 11; 915 textos, não 639.** Depois do protótipo entraram a tela da fonte do ranking com IA (F99, 191 textos) e a de Funções (F93, 45); cada uma ganhou a sua tela na lista, na ordem do menu do Painel; a própria F101 somou 32 textos.
- **«Ver mais N» traz N linhas.** No protótipo o botão dizia 30 e trazia 60.
- **O arquivo de textos (.md)** segue na ordem do dicionário, uma seção por área do dicionário; a ordem nova de Textos não muda o arquivo, e um arquivo baixado antes continua valendo.
- **No celular, a linha sob o título some em Textos**, como o protótipo desenha (nas outras seções do Painel ela continua).
- **Textos abre em «Criar»**, a primeira tela da lista, quando o endereço não diz a tela (antes, «Álbuns», a primeira do dicionário).

## Peso da publicação
O Painel fica fora da conta (só o administrador o baixa). A rota do Painel passou a chamar a porta do leitor do site que soma um dicionário à reserva, e os arquivos que ela divide com o site ficaram 37 bytes maiores: o script principal foi de 207.452 para 207.464 B e o que vem depois da primeira tela de 280.697 para 280.722 B. Os tetos foram refeitos pela regra do arquivo (o medido mais 150 B): `scripts/bundle-budget.json`, nota `//f101`.

## Banco e servidor
Nenhuma regra nova, nenhuma rota nova. Os textos do Painel publicados vão para os mesmos documentos `published/texts_en` e `published/texts_pt`, dentro do limite de 6.000 chaves que a regra já aceita.

## Test plan
| Requisito | O que prova | Onde |
|---|---|---|
| REQ-01 | As áreas e as telas na ordem de leitura; a tela que o mapa não conhece não some; a lista no lugar das pílulas, com o total e o que aguarda; a área dobrada; o cabeçalho da tela; 30 linhas e «Ver mais»; «só os que aguardam você» e a busca em todas as telas, agrupadas por tela, com a aprovação por tela; a folha do celular | `test/screens/admin/TextsOrganized.test.tsx`; `test/screens/admin/adapter.test.ts` |
| REQ-01 | O que Textos já fazia segue: os dois idiomas lado a lado, aprovar um, os selecionados e todos, salvar, confirmar, o conflito, descartar | `test/screens/admin/TextsPanel.test.tsx` |
| REQ-02 | Toda parte de uma chave `admin.*` tem tela; toda tela do Painel tem nome nos dois idiomas; os textos do Painel nascem aprovados; um deles se edita, salva e vai ao documento publicado | `test/screens/admin/TextsOrganized.test.tsx`; `test/screens/admin/panelCode.test.ts` |
| REQ-02 | O Painel fala o que foi publicado para um texto dele; para quem visita o site a chave segue desconhecida | `test/services/content/panelTextsPublished.test.js`; `test/screens/admin/adapter.test.ts` |
| REQ-03 | A lista dos textos com tela própria é a das chaves que as três telas editam; a linha manda para a dona, sem «Editar»; a aprovação fica em Textos; a busca os acha; a nota de quem é o quê | `test/screens/admin/TextsOrganized.test.tsx` |
| REQ-01 a REQ-03 | No navegador, no site construído, em 1280 e 390, Chromium e WebKit: os estados do protótipo aprovado | `reports/evidence/F101/texts/proof.mjs` e `browser-proof.txt` |
