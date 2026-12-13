---
title: Cânone de design
aliases: [design-canon, canone de design, cânone de UX, cânone de UI, ux canon, design canon]
summary: as fontes elevadas que fundamentam UX, UI, conteúdo explicativo, copy de site e comunicação escrita no MJRP — organizadas em onze disciplinas com regras de ID estável que as skills citam em vez de recitar
tags: [harness, design, ux, comunicacao, kernel]
status: vivo
atualizado: 2026-12-11
fontes: [few-information-dashboard-design, tufte-visual-display, knaflic-storytelling-with-data, wexler-big-book-of-dashboards, shneiderman-the-eyes-have-it, nngroup-dashboards-preattentive, smashing-dashboard-decluttering, a11y-collective-accessible-charts, sigma-color-blindness, 925studios-whoop-breakdown, sahha-readiness-scores, nielsen-ten-heuristics, krug-dont-make-me-think, cooper-about-face, yablonski-laws-of-ux, google-apple-m3-hig, w3c-wcag-2-2, gigerenzer-risk-communication, case-calm-technology, cdc-clear-communication-index, andrews-info-we-trust, design-council-double-diamond-knapp-sprint, baghai-three-horizons, tmap-crud-test, kaplan-nngroup-empty-states, larson-czerwinski-web-page-design, zaphiris-shneiderman-norman-expandable-indexes, nielsen-nngroup-progressive-disclosure, nngroup-flat-vs-deep-hierarchies, baymard-truncation-design, nngroup-accordions-complex-content, baymard-pagination-infinite-scroll-load-more, munzner-marks-and-channels, nngroup-scrolling-and-attention, han-nacenta-heatmap-digits, nngroup-infinite-scrolling, atlassian-elevation, carbon-accordion, carbon-color-layering, govuk-accordion, govuk-pagination, rosenfeld-morville-arango-information-architecture, morkes-nielsen-concise-scannable-objective, redish-letting-go-of-the-words, moran-nngroup-tone-of-voice-dimensions, mailchimp-voice-and-tone, handley-everybody-writes, dunford-obviously-awesome, cialdini-influence, w3c-wai-images-tutorial, iso-24495-1-plain-language, brasil-cdc-publicidade, ftc-endorsement-guides, vandehei-allen-schwartz-smart-brevity, sullivan-simply-said, berger-magic-words]
---
<!-- kernel do MJRP Harness · versão 2026-12-12 · fonte 5963f9164 · cópia derivada: não edite aqui — edite no harness e rode `new_project.py --refresh-kernel` -->

## Definition
O **cânone de design** é o corpo de referência externo que fundamenta as regras de UX, UI e
conteúdo explicativo do MJRP — 56 fontes fichadas em `docs/wiki/sources/`, organizadas em onze
disciplinas (a IA, arquitetura da informação, e a CW, copy de site, desde 2026-11-07; a CM, comunicação escrita, desde 2026-12-03), cada regra com um **ID estável** que as skills de design citam em vez de recitar.
A barra de qualidade não vem do gosto do agente: vem daqui. É **referência inicial, não teto** —
o cânone cresce com o que os projetos-filho descobrem (ver § *Como o cânone evolui*).

> **Por que existe (19/09/2026).** O MJRP, no `mjrp-health-control`: *"hoje acredito que as
> skills mjrp quanto a UX e UI são bem pobres"*. A auditoria de lá (`ux-audit.md`, 36 princípios
> contra as telas) provou que o julgamento é possível — e mostrou que recitar o princípio dentro
> da auditoria incha o documento. Os princípios moram aqui; a auditoria, a skill e o spec **citam
> o ID**.

## What it is

### Como ler as regras

Cada regra tem três partes: **ID** (estável — nunca se renumera; regra retirada fica marcada
*retirada*, o número não é reusado), **a regra** escrita como teste (pass/fail, não direção) e o
**tipo**:

- **produção** — a skill produtora aplica no momento de desenhar; teria mudado o código se
  existisse. É o que `mjrp-designing-ui` e `mjrp-defining-design-systems`
  carregam como checklist.
- **julgamento** — não dá para impor na produção; só se pega na crítica. É o que só a
  `mjrp-critiquing-ux-ui` verifica.

A `mjrp-critiquing-ux-ui` verifica os dois tipos. A fonte de cada regra é a ficha em `docs/wiki/sources/`;
o *porquê* mora lá e nesta página, nunca na skill.

### HI · Hierarquia

| ID | Regra (testável) | Tipo | Fonte |
|---|---|---|---|
| **HI-01** | O maior elemento da tela é o veredito ou a métrica principal — nunca o rótulo de categoria, a marca ou a navegação. Tamanho = importância. | produção | Few; Knaflic; 925 Studios |
| **HI-02** | Toda tela abre com a resposta (BLUF/answer-first): um veredito ou número no topo, antes de qualquer gráfico ou tile. | produção | Knaflic; Wexler; CDC (mensagem principal primeiro) |
| **HI-03** | Marca do produto e categoria têm posição fixa e discreta em todas as telas; não competem com o conteúdo. | produção | Krug (billboard, convenção); Cooper (postura) |
| **HI-04** | Só comprimento e posição 2D codificam quantidade com precisão; cor, área e ângulo são cue secundário — nunca o único canal de magnitude. | produção | NN/g preattentive; Tufte |
| **HI-05** | A atenção é dirigida com um atributo pré-atentivo por vez (cor de destaque única, tamanho ou posição); dois destaques competindo = nenhum destaque. | julgamento | Knaflic; NN/g; Few |
| **HI-06** | Há um elemento de destaque claro por tela (Von Restorff); se tudo é destaque, a regra falha. | julgamento | Yablonski |
| **HI-07** | Cada nível de aninhamento difere do nível-pai em **pelo menos dois canais visuais**, entre: recuo, tamanho ou peso da tipografia, filete ou borda, e degrau de tom. O tom só conta como canal quando o design system não lhe dá outro significado (se o tom é o papel do card, ele não marca nível). Nunca só o matiz. | produção | Munzner (canais separáveis); Carbon (camadas por degrau de luminosidade); Atlassian (o tom também sinaliza estado); Krug (aninhamento = contenção visual); NN/g preattentive e WCAG 1.4.1 (matiz sozinho não basta) · dois canais: decisão da casa — MJRP 2026-10-18 |
| **HI-08** | O `design-system.md` declara, por tema, a **proporção de cor recomendada**, com a cor principal no topo — a que o humano declarou — e a fonte da escolha (data e decisão). Ao lado, como **fato**, vem a medida do protótipo aprovado: cada pixel da página inteira levado à cor mais próxima da paleta, em 1440 e em 390 px. A proporção é recomendação para peça nova, conferida com o humano antes de construir; a medida nunca vira meta, e nenhuma das duas reprova ou muda uma tela já aprovada. **Dois eixos que não se misturam** (emenda de 2026-11-07, F214): o **papel** (a ordem de destaque, a principal primeiro) e a **área** (quanto da tela cada cor ocupa), declarados em linhas separadas, por tema. A cor principal não é necessariamente a de maior área: a base neutra de leitura costuma ser a maior, e uma cor de apoio mais escura pesa mais ao olho (Itten) e fica com menos área que a principal. Teste: a cor principal da proporção escrita é a que o humano declarou, a ordem de destaque não foi lida como ordem de área, e nenhuma tela aprovada foi mudada para chegar à proporção. | produção | Origem do formato: a proporção 60-30-10 do design de interiores, com variantes de quatro níveis (como 70/20/5/5), o Material (cor por papel, sem percentuais) e Itten (proporção pelo brilho de cada cor) — referências de fora, ainda sem ficha; o cânone só tinha o acento, em HI-05 e HI-06 · a recomendação como intenção do humano, separada da medida do aprovado: decisão do MJRP 2026-11-06 (MJRPpersonal) |

### DE · Densidade

| ID | Regra (testável) | Tipo | Fonte |
|---|---|---|---|
| **DE-01** | A visão de monitorar cabe em ~1 viewport, sem rolar; profundidade é *details-on-demand*, não scroll. O primeiro viewport responde à pergunta da tela. Com todos os grupos abertos ("Expandir tudo") e cada "Ver mais" fechado, a visão de um card ou aba de monitoramento não passa da altura que o projeto declara no `design-system.md`; sem declaração, vale a referência de ~3 viewports a 1440×900. | produção | Few (single screen, at a glance); Shneiderman; NN/g scrolling 2018 (a atenção cai depois da terceira tela) · a referência de ~3 viewports: decisão da casa — MJRP 2026-10-18 |
| **DE-02** | Todo pixel que não é dado nem estrutura necessária é removido: gridlines pesadas, bordas, fundos, 3D, ícones decorativos. | produção | Tufte (data-ink); Few (non-data pixels); Smashing |
| **DE-03** | Decluttering não é simplificar o conteúdo: remove-se ruído, não informação. Uma tela pode ser densa e limpa. | julgamento | Smashing; Tufte (elegância) |
| **DE-04** | Nenhuma escolha com mais de ~7 opções visíveis sem agrupamento; nenhum menu ou conjunto de ações sem hierarquia (Hick, Miller). | produção | Yablonski; Krug |
| **DE-05** | Produto multi-domínio começa **overview-first**: uma tela de visão geral com um card por domínio (com sparkline/estado), depois zoom e filtro, depois detalhe. | produção | Shneiderman (mantra); Wexler |
| **DE-06** | Ao adicionar dado novo, abre-se uma porta nova (tela/aba) — não se empilha no mesmo tile. | produção | 925 Studios; Cooper (excise) |
| **DE-07** | Lista longa mostra as primeiras N linhas e um **"Ver mais"** que traz o resto. O projeto declara N no `design-system.md`; sem declaração: 6–10 para lista curta de valores, 10–30 para linhas, e nunca se esconde menos de 2 itens. Um nível novo de aninhamento só existe quando agrupa por um atributo real (juiz, dono, status) — nunca para esconder o tamanho de uma lista. O "Ver mais" é explícito, não rolagem infinita; "Expandir tudo" e a busca continuam funcionando. A contagem do que resta é opcional. | produção | Shneiderman (details-on-demand); Baymard 2014 (truncar com 6–10 valores; nunca um só); Baymard 2016 e NN/g infinite scrolling 2022 ("carregar mais" para achar e comparar); GOV.UK pagination (rolagem infinita e teclado); NN/g accordions 2014 (custo de interação) · N, faixas e "Ver mais" sem contagem: decisão da casa — MJRP 2026-10-18 |
| **DE-08** | Itens julgados em duas dimensões (item × juiz, projeto × status) aparecem como **matriz, mapa de calor ou small multiples** — não como listas aninhadas. Na matriz a célula carrega ícone e palavra além do tom (AH-02); só o tom não basta. | produção | Tufte (small multiples); Munzner (a posição é o canal mais eficaz); Han e Nacenta 2020 (mapa de calor com dígitos acerta mais que só com cor); Sigma (heatmap precisa de número ou rótulo); Shneiderman (dado multidimensional) · a matriz no lugar de lista aninhada é inferência dessas fontes — nenhuma compara os dois: pendente — decisão do MJRP 2026-10-18 (incidente v4.10) |
| **DE-09** | O projeto declara no `design-system.md` quantos níveis uma estrutura aninhada tem; sem declaração: no máximo **3 níveis visíveis** (o container — o card ou a aba — é o nível 0) e **2 níveis de divulgação**, contando o recolher do próprio container como o 1º (o card recolhe e um grupo dentro dele recolhe; um terceiro recolhível dentro do grupo passa da referência). | produção | Zaphiris, Shneiderman e Norman 2002 (profundidade 4 é pior; 2 e 3 aceitáveis); NN/g progressive disclosure 2006 (mais de 2 níveis de divulgação, baixa usabilidade); GOV.UK accordion (mais estrito: nenhum acordeão dentro de acordeão, 1 nível, em página de conteúdo — o projeto declara onde está); Carbon accordion (aninhado = árvore) · limite de 2 e 3: decisão da casa — MJRP 2026-10-18 (Larson e Czerwinski 1998 acharam a profundidade média melhor que a mais rasa: o limite é teto, não meta) |

### CO · Conteúdo explicativo

| ID | Regra (testável) | Tipo | Fonte |
|---|---|---|---|
| **CO-01** | Toda métrica não-óbvia tem definição de uma linha, em linguagem simples, ao lado da métrica — não em glossário separado. | produção | CDC (letramento é do emissor); Andrews |
| **CO-02** | Todo gráfico incomum tem um "como ler" de uma a duas linhas. | produção | Andrews (anotação como guia); Knaflic |
| **CO-03** | O conteúdo explicativo fica **acima** do gráfico ou do número que explica, nunca abaixo nem em tooltip apenas (regra do MJRP, 19/09). | produção | MJRP (health-control Wave 2); CDC (mensagem principal primeiro) |
| **CO-04** | Nenhum número sem referência: baseline, meta, Δ ou micro-tendência (sparkline) ao lado do valor. Número puro é achado. Sparkline é uma *forma* da referência, não regra própria (decisão 21/09, teste da `ux-critic`). Quando a vista mostra só parte do universo que o filtro casa (um mapa em que só alguns itens têm lugar), a tela mostra os dois números, diz por quê e aponta o caminho para ver os outros; total que diz um número enquanto a tela mostra outro, sem explicar, é achado. | produção | Wexler (KPI com contexto); Few (bullet graph); RC-03 (classe de referência) · o subconjunto da vista: MJRPpersonal 2026-11-06 («2 na floresta · 18 acesos»), emenda de 2026-11-07 |
| **CO-05** | Todo número diz o que fazer ou o que significa (CDC item 16): "X — abaixo da sua média; nada a fazer" vale; "X" sozinho não. | produção | CDC; Gigerenzer |
| **CO-06** | Voz ativa, uma ideia por frase, palavra do dia a dia; jargão só com definição inline. | produção | CDC; Krug (omit needless words) |
| **CO-07** | Anotação de insight (o que este gráfico mostra de relevante) aparece no próprio gráfico, não só no texto ao redor. | julgamento | Knaflic; Andrews |
| **CO-08** | O explicativo (CO-01/02/03) tem peso visual de **guia de leitura**, não de rodapé: rótulo/eyebrow, fundo ou borda, cor de texto plena (não *muted*) — o bastante para ser lido antes do gráfico, nunca maior que o veredito (HI-05/06). Explicativo em cor de nota, sem rótulo e sem separação do fundo é achado. | produção | Knaflic (anotação precisa de proeminência); NN/g (hierarquia dirige a leitura); MJRP (health-control R23c, 21/09) |
| **CO-09** | Texto feito para uma pessoa ler: um assunto por parágrafo; linha em branco entre blocos; cada rótulo (`**Campo**: valor`) em sua linha própria; itens numa lista, com a fonte ao lado de cada um que cita algo. Texto corrido quebrado à mão continua um parágrafo só. | julgamento | MJRP (UAT-485, 2026-11-04: a ADR lida grudada; F177) |
| **CO-10** | Texto com `text-transform: uppercase` (ou caixa alta digitada) que contém um nome de marca com caixa própria deixa o nome fora da transformação. Teste: a marca aparece na grafia oficial em toda tela, também dentro de rótulo em caixa alta. | produção | MJRPpersonal 2026-11-06 (pedido do MJRP: «com K maiúsculo, nao está maiusculo em todos os lugares»; «FOUNDER · ZenKraft ENTERPRISES»); sem fonte externa |

### CW · Copy de site

O texto que apresenta e vende um site: posicionamento, prova, chamada, descrição de serviço e de projeto, texto alternativo.
Complementa o CO (o texto que explica um dado na tela); a skill que produz é a `mjrp-copywriting`. As fontes estão no
`README.md` das fichas, § *Fichas do copy de site*.

| ID | Regra (testável) | Tipo | Fonte |
|---|---|---|---|
| **CW-01** | Cada linha de copy proposta abre dizendo que tipo de texto é, onde aparece e quem a lê, antes das opções (o texto alternativo diz que só o leitor de tela o lê). | produção | Redish (conteúdo é conversa com quem lê); ISO 24495-1 (relevante); MJRP (S-216: não entendeu propostas sem isso) |
| **CW-02** | Título, subtítulo e descrições de serviço respondem à mesma frase de posicionamento — para quem, contra que alternativa real, com que atributo único, entregando que valor. Opção que serve a qualquer empresa é achado. | produção | Dunford (as alternativas reais antes da categoria e do slogan) |
| **CW-03** | Nenhuma afirmação de superioridade sem fato: «o melhor», «líder», «inovador», «excelência», «soluções completas» saem; o fato que as sustentaria entra no lugar. | produção | Morkes e Nielsen (o texto promocional perde em quase toda medida); Mailchimp (cortar o exagero); Handley |
| **CW-04** | A mensagem principal vem primeiro, numa frase; uma ideia por frase; o título e a chamada carregam a palavra que o visitante procura. | produção | Morkes e Nielsen (conciso e escaneável); Redish (comece pela mensagem-chave); ISO 24495-1 (encontrável) |
| **CW-05** | Toda prova (número, cliente, resultado, prêmio) tem o dado que a sustenta, guardado e mostrado a quem aprova; sem ele, a afirmação sai do texto e vira pergunta. Número que o dono disse não valer mais não entra, nem arredondado. | produção | CDC arts. 36 e 38 (o dado guardado; o ônus da prova é de quem anuncia); FTC 16 CFR 255.2 (sustentação); Handley |
| **CW-06** | Depoimento é a opinião real de quem o deu, nas palavras dela quando aparece como citação; resultado fora do comum não se apresenta como o esperado; a competência de quem endossa é a verdadeira. | produção | FTC 16 CFR 255.1–255.3; Cialdini (prova social e autoridade verdadeiras) |
| **CW-07** | Persuasão só com o que existe: prova social, autoridade e escassez apontam um fato verdadeiro; urgência, escassez ou omissão que induz a erro são achado. | julgamento | Cialdini (o uso honesto aponta, o desonesto fabrica); CDC art. 37 (enganosa também por omissão) |
| **CW-08** | A voz é uma por marca e constante; o tom muda com o estado de quem lê. A proposta declara a voz e de onde a leu — nas quatro dimensões (formal↔casual, sério↔engraçado, respeitoso↔irreverente, objetivo↔entusiasmado) e com palavras de antitom quando o projeto as tiver. | produção | Moran (NN/g); Mailchimp (voz constante, tom que muda); Handley (a voz definida de propósito) |
| **CW-09** | A chamada diz a ação e o que a pessoa ganha; o texto de um link faz sentido sozinho ou com o contexto imediato — «clique aqui» e «saiba mais» sozinhos são achado. | produção | WCAG 2.4.4 (propósito do link no contexto); Redish (o link diz para onde vai) |
| **CW-10** | O texto alternativo segue o tipo da imagem: informativa → o significado, numa frase curta; decorativa ou repetida no texto ao lado → vazio (`alt=""`); funcional → a ação ou o destino; com texto → o texto; complexa → uma frase e a informação completa na página. Sem «imagem de». | produção | W3C WAI Images Tutorial e a árvore de decisão; WCAG 1.1.1 |
| **CW-11** | O texto alternativo é escrito olhando a imagem que a página publica, e diz «dados de exemplo» só quando os dados são inventados; dado pessoal real exposto numa imagem é pergunta ao dono, salvo se ele já aprovou mostrá-lo. | produção | W3C WAI (transmitir o que a imagem mostra); MJRP (F204, rodada real: 3 de 6 textos descreviam outra tela) |
| **CW-12** | Linguagem simples se mede pelo uso — o leitor acha, entende e consegue agir —, nunca por fórmula de legibilidade. | julgamento | ISO 24495-1; CDC Clear Communication Index |
| **CW-13** | Um nome (antigo empregador, cliente, quem recomendou) só entra no texto quando o dono pode citá-lo: sem acordo de confidencialidade ou de saída que o impeça, e a recomendação pública, nunca a mensagem privada. Sem saber, a opção evita o nome e a linha pergunta. | produção | FTC 16 CFR 255.1 (o endosso é de quem o deu, como ele o deu); decisão do agente, revisável pelo MJRP (nenhuma ficha cobre a confidencialidade) |

### CM · Comunicação escrita

O texto que uma pessoa lê para saber, decidir ou agir: a página do site, a proposta comercial, o post, a apresentação ou aula,
o e-mail a cliente, o relatório que o MJRP lê e, na Parte B, a resposta do agente no chat. É o framework de comunicação MJRP
v2, aprovado pelo MJRP em 2026-12-03 (`reports/research/2026-12-02-mjrp-communication-framework-v2.md`, que guarda a pesquisa,
os exemplos e as divergências resolvidas). Complementa o CO (o texto que explica um dado na tela) e o CW (o copy de site): onde
uma linha CM e uma CO ou CW dizem a mesma coisa, a linha CM cita a outra em vez de repetir.

**As fontes** são três livros, fichados em `docs/wiki/sources/` (§ *Fichas da comunicação escrita* do `README.md`): **SB** =
*Smart Brevity*, citado pelo capítulo e pela página do PDF da edição brasileira; **SS** = *Simply Said*, pela seção do guia;
**PM** = *Palavras Mágicas* (*Magic Words*), pela seção do guia. **As regras do MJRP mandam sobre os livros**; onde divergem, a
regra e a data vão na linha. **Os números das fontes são sinal, não teto** (a regra WW-41 do MJRP, sem limites numéricos
artificiais; o próprio SB chama a fórmula de fio condutor, cap. 2, p. 31): o único teto numérico que é regra é o dele, as 8
linhas do chat (CM-12).

**Como as skills citam:** pelo código e pelo nome, sem copiar o texto: «a coisa principal primeiro (CM-03)». A
`mjrp-writing-for-mjrp` aplica a Parte B ao chat e as linhas CM-01 a CM-08 ao que o MJRP lê como documento; a `mjrp-great-communicators` usa as linhas CM-01 a CM-08 como rubrica; a
`mjrp-copywriting`, a Parte A junto com o CW. **Não confundir** com as notas de conformidade `CM-NNNN`, de quatro dígitos, da
pasta `mjrp-scripts/migrations/`: as linhas desta disciplina têm dois.

#### Parte A · Os oito princípios

CM-01 a CM-08 são os oito princípios do framework; o checklist do framework (§ A.4) é a soma dos testes desta tabela.

| ID | Nome | Regra (testável) | Tipo | Fonte |
|---|---|---|---|---|
| **CM-01** | Leitor primeiro, nas palavras dele | Antes de escrever, uma linha para si: «<quem lê, pelo cargo> precisa <saber, decidir ou fazer> <o quê>». O texto usa os termos que o leitor usa (os da entrevista, do depoimento, da mensagem dele) e se diferencia em um ponto. «Você» vai no ganho e no papel do leitor; na falha, o sujeito é o fato («o número diverge»), nunca «você errou». Teste: a linha existe, e o título leva a palavra que o leitor procura, não a função interna. | produção | SB cap. 4, p. 43–45 (uma pessoa com nome, rosto e cargo, que define a voz e os dados); SS §1 (informar é ser útil a quem ouve); PM §6.1 (a terminologia do cliente), §6.2 (a diferenciação ótima), §8.1 (o «você» acusatório gera defesa) |
| **CM-02** | A oferta antes do texto | Antes da primeira linha para quem compra, a **folha de oferta** (sinal: até ~15 linhas): o leitor pelo cargo, a única coisa, o ganho (tempo, sentimento ou dinheiro), o diferencial contra a alternativa real e as provas, cada item com a fonte do dono ou «(em aberto)». O texto sai da folha; item em aberto vira pergunta, nunca texto. Escreve-se na ordem inversa da leitura: a recomendação e o ganho primeiro, o gancho por último; a linha que o leitor vê antes da que ele não vê. Teste: todo ganho, tema, público e prova do texto está na folha, com fonte. | produção | SS §2 (o roteiro persuasivo e a engenharia reversa: recomendação e benefícios antes do gancho); SB cap. 4, p. 43–45, cap. 7, p. 67 e cap. 23, p. 172 (quem lê, o que há de novo e por que importa, antes de escrever); a auditoria da `mjrp-copywriting` de 2026-12-02 (das 11 linhas recomendadas para o site profissional, 0 publicadas como estavam) · a frase de posicionamento que a folha carrega: CW-02 |
| **CM-03** | A coisa principal primeiro | Título, assunto ou manchete com ~6 palavras (o assunto de e-mail com ~60 caracteres). A única coisa abre o texto numa frase afirmativa, alvo de ~10 palavras e nunca mais de uma dúzia; quando o pedido é o motivo do texto, ele é a primeira frase. Para achar a frase: escrever a única coisa antes de tudo, ou escrever tudo e resumir no topo. Teste: sendo a única frase lida, ela basta; quem escreveu leria se não fosse seu; quem leu resume a ideia. | produção | SB cap. 4, p. 45 (o teste do amigo) e p. 50 (a única coisa antes de tudo, em menos de uma dúzia de palavras, afirmação e não pergunta); cap. 5, p. 57 (resumir no topo); cap. 6, p. 60–63 (~60 caracteres, até seis palavras, «você leria se não fosse seu?»); cap. 7, p. 67–72 (o lide); cap. 14, p. 114 (o BLUF); cap. 15, p. 119 (a notícia ou o pedido na primeira frase); SS §2 (a mensagem-chave em menos de 10 palavras) · já no cânone: HI-02 (a tela abre com a resposta), CW-04 (na página) |
| **CM-04** | Por que importa: o ganho, e o custo onde há decisão | Logo depois da primeira frase, uma ou duas frases do porquê na moeda do leitor (tempo, sentimento ou dinheiro), sem repetir o lide. Na proposta e no e-mail a cliente entra o custo (preço, prazo, o que o cliente faz), seguido de «Recomendo X porque Y»; na página, o ganho, e o custo aparece na chamada (o que a pessoa faz e o que leva). O rótulo **«Por que importa:»** em negrito é de e-mail, newsletter e relatório; na página fica a função (o subtítulo), sem o rótulo. Teste: a segunda frase diz o porquê sem repetir o lide; havendo decisão do leitor, o custo está lá. | produção | SB cap. 8, p. 75–77 (o porquê logo após a primeira frase, em uma ou duas, sem redundância, perguntando o que vai mudar); SS §2, bloco 3 (o ganho em Tempo, Sentimento ou Dinheiro); PM, introdução («recomendo» rende 32% mais adesão que «gosto»; o «porque» de Langer, de 60% para mais de 90%) · o custo: regra do MJRP de 2026-11-21 10:21 (ganho, custo, recomendação) |
| **CM-05** | Curto, não raso | Corta-se o que o leitor não usa para agir; o detalhe vai para **«Para ir mais fundo»** (link, anexo, caso completo). **Uma versão, não um cardápio:** quem escreve entrega a melhor; a alternativa, só se difere na substância (ângulo, oferta), numa linha com o que ganha e o que perde. Depois do lide, os itens em ordem de importância. Depois de cortar, a **revisão final**: precisão (o fato cortado volta), coesão (a transição que faz falta volta), humanidade (o texto ainda tem voz). Sinais, não tetos: frase média de ~17 palavras; parágrafo de 2–3 frases, uma ideia; três itens ou mais viram lista; negrito no que precisa saltar; o e-mail cabe na tela do celular; conceito, arquitetura ou alternativa ganham um diagrama antes do parágrafo. Teste: a revisão final foi feita e não há segunda versão completa sem pedido. | produção | SB cap. 1, p. 21 («curto, não raso»: não omita fatos nem detalhes importantes); cap. 2, p. 29 (a tela do celular); cap. 5, p. 55 (o excesso de opções entre os quatro culpados) e p. 57 (ordem de importância); cap. 9, p. 79–81 («Para ir mais fundo», tópicos a partir de três, negrito, duas ou três frases por parágrafo); cap. 12, p. 100 (quem escreve escolhe, como o chef diante do bufê); cap. 18, p. 139–140 (imagem no lugar de texto); cap. 23, p. 175 (as últimas revisões); SS §5 (17 palavras por frase; parágrafo de até ¼ de página) · já no cânone: CO-09 (um assunto por parágrafo) · não contradiz a MP-01: ali a latitude é de gosto visual e as opções espalham um eixo nomeado; no texto, a alternativa entra só quando difere na substância |
| **CM-06** | Palavra concreta, frase ativa, tom pela oferta | Quem faz vem antes do que faz; verbo no lugar do substantivo («analisar», não «proceder à análise»); palavra que se vê (objeto, número, nome da coisa) no lugar da abstrata; sem palavra-zero («atualmente», «é importante notar que», «com o objetivo de»), sem jargão interno, sem sigla sem nome, sem título engraçadinho ou enigmático. Abstração só na frase de visão ou de investimento, seguida de um fato. O grau de emoção segue a oferta: palavra cognitiva («preciso», «robusto») na utilitária (consultoria, gestão, finanças, obras, saúde como ferramenta); emotiva só na hedônica (entretenimento, música, lazer); a página que mistura as duas decide por linha. Em proposta, página e e-mail, dois «você» para cada «eu» ou «nós» (sinal). | produção | SB cap. 6, p. 62 (voz ativa sempre; nada de engraçadinho, irônico ou enigmático); cap. 10, p. 85–89 (sujeito, verbo, objeto; palavra forte é a que se vê; voz ativa); SS §5 (palavras-zero; o agente antes da ação; o verbo sepultado em -ção e -mento; a proporção você/eu); PM §4.1–4.2 (concreto no operacional, abstrato na visão e no investimento) e §5.2 (a matriz utilitário × hedônico; bem-estar não está entre as hedônicas) · já no cânone: CO-06 (voz ativa, uma ideia por frase, palavra do dia a dia) |
| **CM-07** | Certeza na medida da prova | Nada sem fonte do dono: ganho, tema, público, resultado ou número que nenhuma fonte dele traz não entra no texto; vira pergunta. O verificado vai sem ressalva; o não verificado é dito uma vez, no início, como hipótese. Fora: a ressalva de enchimento («eu acho», «talvez», «possivelmente»), o verbo nebuloso que descreve o que acontece («pode», «deveria», «teria»: diga se está planejado, analisado, esperado) e o intensificador («obviamente», «claramente», «indiscutivelmente»). Linguagem enfática (drama, promessa, superlativo) é sinal de risco: vira o fato que a sustentaria, ou sai. Capacidade no presente («a mentoria aplica…»); prova no passado, com período e fonte, **depois** do ganho que sustenta, nunca na abertura. Opinião marcada no começo da frase («Minha leitura:»). Quando o resultado depende do leitor, diz-se o que o serviço faz, no presente; se for preciso prometer, «pode», nunca «vai». | produção | A regra do MJRP de 2026-12-01 08:40 («SEM INVENTAR»: o não verificado vai como hipótese), que manda sobre o PM §2.1 e §8.1 (o categórico com advérbio); do PM ficam §2.2 (o presente generaliza), §2.3 (a ressalva no começo da frase preserva a autoridade) e §7.2 (drama e promessa enfática predizem inadimplência); SB cap. 7, p. 72 (cortar advérbios e palavras fracas), cap. 10, p. 88 (os verbos nebulosos), cap. 21, p. 162 (não seja falso); SS §2, bloco 1 (nunca abrir com arrogância) e blocos 3–6 (o benefício, depois a comprovação); a regra do MJRP de 2026-11-03 23:41 (recomendar marcando que é opinião) · já no cânone: CW-03 e CW-05 (na página) |
| **CM-08** | Feche com a ação de quem lê | O texto termina no que o leitor faz e no que leva. Página: a chamada diz a ação e o ganho (CW-09). Proposta e e-mail: quem faz o quê até quando, e o pedido categórico. Apresentação: o último slide é o pedido. Contato frio: oferece algo (uma ideia, um dado) ou pede um conselho antes de pedir tempo. Chamada com substantivo de identidade («Seja…») só como alternativa, com o motivo, nunca a padrão (risco de clichê). | produção | SS §2, bloco 8 («Quem fará O quê e Quando»); SB cap. 16, p. 128–129 (decisões e responsáveis no fim), cap. 18, p. 140 (o pedido categórico é o slide final), cap. 19, p. 143 (oferecer algo em vez de pedir); PM §3.1 (quem pede conselho parece mais competente), §1.1 e §8.3 (a identidade na chamada) · já no cânone: CW-09 |

#### Parte A · O formato e a fala

| ID | Nome | Regra (testável) | Tipo | Fonte |
|---|---|---|---|---|
| **CM-09** | O formato decide a abertura, o meio e o fecho | Cada formato abre, segue e fecha como a tabela abaixo; o que ela não diz segue CM-01 a CM-08. Teste: o texto abre e fecha como a linha do seu formato. | produção | as linhas da tabela, cada uma com a sua fonte |
| **CM-10** | Quando o texto vira fala ou conversa | Na fala e na conversa valem os casos da lista abaixo; fora deles, o texto escrito segue CM-01 a CM-08, e a repetição, que é da fala, não entra no texto. | julgamento | os itens da lista, cada um com a sua fonte |

| Formato | Abre com | No meio | Fecha com | Sinais |
|---|---|---|---|---|
| **Página do site** | título de ~6 palavras; subtítulo com o ganho (a função do «por que importa», sem o rótulo) | hierarquia visual: o conceito forte primeiro, o supérfluo fora; a prova depois do ganho; «para ir mais fundo» no caso completo | a chamada: a ação e o ganho | o tom pelo tipo da oferta, linha a linha; sem emoji (decisão do framework); hierarquia por escala, cor e contraste (SB cap. 20, p. 151–152) |
| **Proposta comercial** | a recomendação numa frase | o roteiro persuasivo do SS §2: ganho, provas com período, custo, «Recomendo X porque Y» | quem faz o quê até quando; as decisões numeradas | ~1.200 palavras é teto emprestado da newsletter (SB cap. 13, p. 105), sinal; sem emoji; o checklist verbal do PM §8.3 |
| **Post** | a única coisa: um dado ou uma notícia | só essa coisa; o dado no lugar do adjetivo | algo oferecido, não pedido (SB cap. 19, p. 143) | emoji tolerado como sinal, nunca no lugar da palavra (SB cap. 11) |
| **Apresentação ou aula** | a grande ideia em ~6 palavras | 3 a 5 argumentos; uma mensagem por slide, lida em 3 segundos; ~20 palavras por slide; ~6 slides; imagem no lugar de texto | o pedido categórico, que é o último slide | SB cap. 14, p. 113; cap. 18, p. 139–140 |
| **E-mail a cliente** | assunto de ~60 caracteres; o pedido ou a notícia na primeira frase | **«Por que importa:»** em negrito; tópicos; negrito no número ou no nome | quem faz o quê até quando | cabe na tela do celular; dois «você» por «eu» (SB cap. 6, p. 60; cap. 15, p. 119; SS §5) |
| **Relatório que o MJRP lê** | a conclusão numa frase | **«Por que importa:»**; o resto em ordem de importância; código sempre com o nome (CM-14) | o que depende dele, numerado | a Parte B vale para os nomes |

Os casos de CM-10:

- **Pitch, aula, palestra:** um gancho de uma frase pode vir antes (uma história real e curta); a recomendação logo depois, nunca no fim. Anuncie a única coisa a lembrar e repita a grande ideia no fecho (SS §2, blocos 1–2; SB cap. 2, p. 31; cap. 17, p. 133–134).
- **Gráfico:** leia o título, diga o tipo, defina os eixos, destaque o dado (o roteiro RIDE, SS §3).
- **Objeção:** antes de responder, confirme o entendimento numa frase (a Declaração de Você, SS §4). Só na objeção ou na divergência; no resto, direto.
- **Cliente irritado, por escrito ou em pessoa:** a primeira frase nomeia a preocupação (não a raiva) e o conserto; depois, uma escolha curta («Detalho o custo agora ou o prazo primeiro?»). Nunca diga ao outro que ele está com raiva (SS §4).
- **O erro de quem escreve com o cliente:** a primeira frase diz o erro e o conserto, sem justificativa (SB cap. 4, p. 45–46; cap. 21, p. 163).
- **Feedback a quem se forma:** a questão específica primeiro; o reconhecimento depois, numa frase, sem acolchoar (SS §6, etapas 1 e 4; SB cap. 4, p. 46).
- **Reunião:** o objetivo numa frase, o porquê na segunda, as decisões a tomar; nos 2 minutos finais, conclusões e donos; o resumo por e-mail no mesmo dia (SB cap. 16, p. 127–129).
- **Perguntas:** aberta e neutra para diagnosticar («Quais desvios apareceram?»); «o que poderíamos…» para abrir opções; a de seguimento, sobre o que a pessoa acabou de dizer, para criar vínculo (PM §1.3, §3.2, §3.3).
- **Antes de uma conversa tensa:** fale consigo na terceira pessoa; para o limite que se sustenta, «não quero» no lugar de «não posso» (PM §1.4, §1.2).

#### Parte B · O chat com o MJRP

Tudo da Parte A vale no chat, menos o que é de leitor de fora (o título, a proporção você/eu, a chamada). O que é só do chat
está abaixo; a `mjrp-writing-for-mjrp` é quem o aplica e o hook de fim de resposta (`communication_check.py`) quem o mede.

| ID | Nome | Regra (testável) | Tipo | Fonte |
|---|---|---|---|---|
| **CM-11** | A primeira frase é a resposta | A primeira frase é a resposta ou o que mudou, em ~12 palavras (sinal). Nada antes dela: nem «Ótima pergunta», «Claro!», «Perfeito», «Entendi», nem «Vou…» ou «Deixa eu…». | produção | SB cap. 6, p. 60; cap. 7, p. 67; a regra WW-03 do MJRP (pergunta em análise recebe só a resposta) · aplica CM-03 |
| **CM-12** | Até 8 linhas na tela | A resposta cabe em 8 linhas de prosa (o teto do MJRP, o único numérico que é regra). O bloco de comando, o bloco «Em aberto com você» e o bloco `text` com o texto que ele pediu para colar saem da conta. O comando para rodar em outra pasta nunca vai num bloco com o botão de rodar. | produção | o teto das 8 linhas do MJRP (a `mjrp-writing-for-mjrp`, passo 2) e a regra de 2026-12-01 16:31 (o comando para outra pasta) · o bloco `text` fora da conta: framework v2, aprovado em 2026-12-03 (o hook o isenta pela F391) · a linha é a da tela do Mac, 160 caracteres, e a resposta vem nas duas primeiras linhas: decisão do MJRP de 2026-12-03 07:32 («2. manter»; o hook mede assim, `SCREEN_WIDTH = 160`) |
| **CM-13** | Sem novidade, silêncio | Evento sem nada para o MJRP não gera mensagem nem repete o bloco «Em aberto com você». | produção | regra do MJRP de 2026-11-21 13:20; SB cap. 9, p. 81 (muitas vezes a melhor comunicação é o silêncio) |
| **CM-14** | Nenhum identificador sozinho | Todo código (feature, issue, regra, commit, ADR) vai com o nome em palavras comuns ao lado, na mesma frase, e nunca só o nome sem o código. Vale também para o relatório que ele lê. | produção | regra do MJRP de 2026-10-25 18:44; `AGENTS.md` (identificador nunca sozinho) |
| **CM-15** | A decisão: ganho, custo, recomendação | Toda decisão que vai a ele traz o ganho, o custo e «Recomendo X porque Y»; a decisão de custo ou de risco vai sozinha, uma por vez. | produção | regra do MJRP de 2026-11-21 10:21 · aplica CM-04 |
| **CM-16** | A certeza no chat | O verificado vai sem ressalva; o que não se conferiu é dito no início («Não conferi no iPhone»), nunca diluído em «acho» ou «provavelmente». | produção | aplica CM-07 (a regra «SEM INVENTAR», 2026-12-01 08:40) |
| **CM-17** | Quando ele corrige | A primeira frase diz o erro e o conserto, sem justificar; a correção se anota no `## Ways of Working` sem anunciar. | produção | SB cap. 4, p. 45–46 (o pedido de desculpas direto); `AGENTS.md` (anotar sem anunciar) |
| **CM-18** | O fecho «Em aberto com você» | Numerado, até 3 itens, do mais antigo para o mais novo (a ordem do MJRP vence a de importância do livro, que vale no corpo); só o que ele pode fazer agora; nada de projeto filho; nada de trabalho futuro. Quando a decisão é o motivo da resposta, ela é o lide e o bloco é o índice. Quando o agente segue trabalhando, uma linha do que vem. | produção | as regras do MJRP de 2026-11-21 (repetir o que segue aberto) e de 2026-11-28 14:32 (sempre numerado); `AGENTS.md` (o orquestrador não leva ao MJRP pendência de filho) |
| **CM-19** | Direto, sem confirmar o entendimento | Não se confirma o entendimento antes de responder; o pedido composto ou que virou recebe o brief (a `mjrp-structuring-requests`, que transforma o pedido em brief). A decisão vai no bloco numerado; o AskUserQuestion fica para a dúvida sobre o pedido. | produção | `AGENTS.md` (estruture o pedido); a regra WW-02 do MJRP cede ao bloco, mais novo · a Declaração de Você (SS §4) fica para a objeção (CM-10) |

#### O que a máquina pode avisar

Tudo como **aviso**, nunca como trava: vira regra de sensor só com incidente medido (o espírito da ADR-0002, os critérios do
doctor). O dono de cada sinal é a feature da skill que o mede.

| Sinal | Linha | Onde |
|---|---|---|
| Folha de oferta ausente; item «(em aberto)» usado no texto | CM-02 | `copy_proposal_check.py`, o juiz da proposta de copy (F393) |
| Título, assunto ou manchete acima de ~6 palavras ou ~60 caracteres; primeira frase acima de 12 palavras; frase média acima de ~17 | CM-03, CM-05 | o juiz de copy (F393); o hook do chat para a primeira frase (F391) |
| Ressalva, verbo nebuloso, intensificador fora de aspas e fora da opinião marcada no começo da frase; palavra-zero; passiva e substantivação (aviso fraco) | CM-06, CM-07 | o juiz de copy (F393); o hook do chat para ressalva e intensificador (F391) |
| Proporção «você»/«eu» abaixo de 2:1 em proposta, e-mail e página | CM-06 | o juiz de copy (F393) |
| Prova sem período; descrição que abre com número | CM-07 | o juiz de copy (F393) |
| Emoji em página, proposta ou e-mail a cliente | CM-09 | o juiz de copy (F393) |
| Preâmbulo; mais de 8 linhas; sigla sem nome; bloco «Em aberto» não numerado | CM-11, CM-12, CM-14, CM-18 | `communication_check.py`, o hook de fim de resposta (F391) |

**Exige julgamento:** se a única coisa é a certa; se o porquê fala a moeda do leitor; quanto contexto basta; se o corte tirou
precisão; a calibragem da certeza; o tom pela oferta; onde cabe uma frase abstrata.

**As medidas** (do framework v2): na Parte A, a **adoção**, linhas publicadas sem reescrita ÷ linhas recomendadas (0 de 11 na
linha de base, medida da F393); na Parte B, a **taxa de respostas acima de 8 linhas** (furos ÷ respostas medidas), 7 dias depois
contra 7 antes (medida da F391).

### CP · Composição

| ID | Regra (testável) | Tipo | Fonte |
|---|---|---|---|
| **CP-01** | Mesmo esqueleto para o mesmo tipo de tela: todos os domínios/seções do mesmo nível usam o mesmo template (zonas, ordem, componentes). | produção | Wexler (consistência entre views); Nielsen H4 |
| **CP-02** | Uma pergunta por tela: a tela responde a uma pergunta declarável em uma frase; se responde a duas, são duas telas. | produção | Wexler (scenario-driven); 925 Studios |
| **CP-03** | Sequência de leitura segue o olho (topo-esquerda → baixo-direita em LTR); o mais importante ocupa o quadrante de entrada. | produção | Few; Krug (scan) |
| **CP-04** | Elementos relacionados agrupados por proximidade e alinhamento; relação que precisa de linha ou caixa para existir é relação mal composta. Exemplo: num bloco de número grande com explicação, o número, a explicação e o título do grupo dividem o mesmo eixo de alinhamento; número centralizado com a explicação à esquerda falha. | produção | Few; Tufte · o exemplo: MJRPpersonal 2026-11-06 (decisão do MJRP entre três prévias: «Número e texto no centro») |
| **CP-05** | Small multiples para comparar séries do mesmo tipo — não um gráfico com 8 linhas. | produção | Tufte |
| **CP-06** | Convenção de plataforma antes de invenção: navegação, gestos, alvos e estados seguem Material/HIG; desvio é decisão registrada, não default. | produção | Google/Apple; Krug; Jakob's Law |
| **CP-07** | Fundo escuro ou claro é decisão com função declarada (contexto de uso, paleta), não estética; o design system registra o porquê. | julgamento | 925 Studios; palette-library |
| **CP-08** | Tipografia usa a escala e os papéis declarados no `design-system.md` (por exemplo display, headline, title, body, label) e poucas famílias; nenhum tamanho ou família fora deles. A razão da escala é convenção, não regra. Teste: cada tamanho e família da tela mapeia a um papel declarado. | produção | Apple HIG Typography (limitar famílias; hierarquia por peso, tamanho e cor); material-web Typography (papéis como tokens) · `visual-foundations.md` § Escala |
| **CP-09** | Um título de display declara os grupos de palavras que não se separam (`white-space: nowrap` por grupo) e quebra só entre eles. O tamanho do display não é reduzido para caber numa linha. Teste: nenhuma linha quebra dentro de um grupo e o tamanho nunca cai abaixo do declarado no CP-08 para caber. | produção | CP-08 (escala declarada) · os grupos inquebráveis: MJRPpersonal 2026-11-06 (o MJRP desfez a fonte menor no computador: «acho que vamos ter que quebrar mesmo») |
| **CP-10** | Toda tela usa os controles do catálogo `controls.md` (linha reordenável, grupo recolhível, links da barra, botão de ícone, campo, área de texto, seletor, checkbox, interruptor, segmentado, chip de filtro, chip de etiqueta, abas de pasta, faixa de aviso, botões), com a anatomia, os estados e o teclado de lá e os tokens do design system do projeto; nenhum controle inventa o próprio canto ou a própria forma. Teste: cada controle da tela mapeia a um controle do catálogo, e o canto dele é o token declarado (controle 8 px, etiqueta 4 px, pílula só em avatar e selo de contagem). | produção | CP-01 (mesmo esqueleto) e CP-06 (convenção de plataforma) · o padrão do MAUCTUS Video Curator Center e o Mauctus Glass · MJRP 2026-12-11: «precisamos ter um padrao só para todos os sites de cada elemento aqui ... prefiro o padrao do VCC em todas»; o canto: «prefiro 8px para os botoes e 4 px para etiquetas» |

### IN · Interação

| ID | Regra (testável) | Tipo | Fonte |
|---|---|---|---|
| **IN-01** | Overview → zoom & filter → details-on-demand: a interação segue o mantra; detalhe nunca esconde o contexto de onde veio. Do detalhe, a volta (o link de volta ou o voltar do navegador) reabre o contexto do jeito que estava: a mesma escolha, a mesma forma de ver e o mesmo zoom. O estado viaja no endereço, e o link de volta só aceita destino do próprio site. | produção | Shneiderman · a volta que preserva o estado: MJRPpersonal 2026-11-06 (pedido do MJRP: «qdo clicar no livro poder voltar para a constelação com a seleção feita»), emenda de 2026-11-07 |
| **IN-02** | Período/tempo tem controle direto: presets + navegação ‹/› + range; nenhum filtro só por tooltip. | produção | Shneiderman (zoom e filtro como controle direto); Cooper (modeless) |
| **IN-03** | Alvo de toque ≥ 44×44 pt (HIG) / 48×48 dp (Material); WCAG 2.5.8 mínimo 24×24. | produção | Google/Apple; WCAG 2.2 |
| **IN-04** | Resposta < 400 ms ou feedback de progresso visível (Doherty); status do sistema sempre visível (Nielsen H1). | produção | Yablonski; Nielsen |
| **IN-05** | Toda ação destrutiva tem desfazer ou confirmação proporcional ao dano (Nielsen H3, H5); nenhum "delete" a um clique sem saída. | produção | Nielsen; Cooper (forgiveness) |
| **IN-06** | Estados vazio, carregando, erro e offline existem e dizem o que fazer — tela sem estado vazio desenhado é achado. | produção | Nielsen H1, H9; Cooper |
| **IN-07** | Interatividade custa acessibilidade: o estático é o default; interação é camada adicional que não remove o acesso ao dado. | julgamento | A11Y Collective |
| **IN-08** | O fim do fluxo é desenhado com cuidado (Peak-End): a última tela confirma, resume e aponta o próximo passo. | julgamento | Yablonski |
| **IN-09** | Toda entidade que o usuário mantém tem, no protótipo, onde **criar, ver, editar e excluir/inativar** — ou a ausência é decisão escrita. Teste: a matriz entidade × operação (entidades do `data-model.md`) sem célula vazia sem motivo. | produção | TMAP (teste CRUD); Kaplan/NN/g |
| **IN-10** | O protótipo mostra o **primeiro uso com o sistema vazio** — o caminho de "zero" até "pronto para o dia a dia", cada vazio apontando a ação que o preenche. Dado de exemplo pronto esconde esse caminho. | produção | Kaplan/NN/g |
| **IN-11** | Um link ou botão cujo rótulo nomeia um subconjunto («Ver os 21 resumos abertos») abre a lista com o filtro já aplicado e visível. Teste: o clique chega à lista só com o subconjunto prometido; abrir a lista inteira falha. | produção | CO-05 (o número diz o que fazer; aqui a ação prometida chega cumprida) · MJRPpersonal 2026-11-06 (ressalva do MJRP à sinopse: «qdo clico pra ver os 21 livros ele volta pra estante mas sem os 21 livros com resumo estarem selecionados») |
| **IN-12** | **Num grafo ou num mapa**, com filtro ativo, o que não casa recua (opacidade de 10% ou menos) sem mudar de lugar. Numa lista, num quadro ou em grupos de cards, o filtro esconde o que não casa e sobe os grupos com resultado, com «N de M» no cabeçalho, e os grupos vazios ficam recolhidos numa linha no fim — rolar para achar o resultado é o defeito. Num grafo, todo nome sem nenhum item aceso e toda linha que chega a um item apagado recuam junto. Teste: não sobra aceso um rótulo ou uma linha que não leva a nada aceso, e nenhum item muda de posição ao filtrar. | produção | DE-03 (remove-se ruído, não informação) · o efeito em cascata do filtro e a constância de posição, para o mapa mental não se perder: MJRPpersonal 2026-11-06 (pedido do MJRP: «seria legal “apagar” tudo que nao for selecionado, hj parece que atua somente no nós») · restrito a grafo e mapa: vccenter 2026-12-07 (decisão do MJRP no v24: «qdo vc filtra, vc deveria mover pra cima os videos filtrados nas categorias e nao simplesmente “desabilitar o restante”») |
| **IN-13** | Num mapa com níveis, a 100% de zoom só os rótulos do primeiro nível aparecem; cada nível mais fundo aparece a partir de um limiar de zoom declarado. Nomes e linhas mantêm o tamanho na tela e os pontos crescem devagar. Teste: a 100%, rótulos de dois níveis não competem. | produção | IN-01 (overview first); DE-04 (agrupar antes de listar) · o zoom semântico: Perlin e Fox 1993 (Pad), referência de fora ainda sem ficha · MJRPpersonal 2026-11-06 (pedido do MJRP: as categorias primeiro, as subcategorias com o zoom) |
| **IN-14** | Num mapa ou gráfico embutido numa página que rola, a roda do mouse sem modificador não é capturada: a página rola. O zoom fica com a pinça, Ctrl ou ⌘ com a roda, botões e duplo clique, e uma legenda no canto diz isso. Teste: rolar com a roda sobre o mapa rola a página. | produção | CP-06 (convenção de plataforma) · a referência de fora é o `gestureHandling: 'cooperative'` da Google Maps JavaScript API, ainda sem ficha |
| **IN-15** | Um grafo com centenas de pontos não aparece em tela de celular: vira a lista dos mesmos grupos, que abre e fecha, e o item tocado abre a mesma ficha numa folha de baixo (padrão **grafo em lista com folha de baixo**). Teste: no celular não existe o grafo em miniatura sem como tocar um ponto de 44 pt. | produção | IN-03 (alvo de 44 pt); IN-07 (o estático é o padrão) · MJRPpersonal 2026-11-06 (a Constelação, no mesmo modelo do mapa da wiki do Control Center) |
| **IN-16** | Ao arrastar um item numa lista ou num Kanban: o item sobe e um espaço marcado mostra onde cai; os vizinhos deslizam para abrir o espaço (técnica FLIP) em vez de saltar; o número de ordem pulsa ao mudar; Esc desfaz; no toque é preciso segurar antes de arrastar. Existe sempre a alternativa sem arrastar (↑, ↓ e «Mover para»). Teste: sem a alternativa, ou com vizinhos que saltam, falha. | produção | AH-04 (teclado); WCAG 2.2 SC 2.5.7 (Dragging Movements) · FLIP (Paul Lewis) e as diretrizes do Pragmatic drag and drop (Atlassian): referências de fora ainda sem ficha · MJRPpersonal 2026-11-06 (pedido do MJRP: dar «efeito que está empurrando pra cima e pra baixo os items») |
| **IN-17** | Todo movimento tem um propósito nomeado: confirmar a ação da pessoa, mostrar o que mudou (abrir, expandir, trocar de lugar), prever o resultado de um arrasto ou guiar a atenção uma vez. Movimento só decorativo é achado, e com «reduzir movimento» do sistema ligado o não essencial para. Teste: cada animação da tela diz qual dos propósitos cumpre; com `prefers-reduced-motion` a tela continua inteira e legível. | produção | Laubheimer, NN/g 2020 (retorno sutil, com moderação; sequestrar a atenção é padrão escuro); WCAG 2.3.3 (`visual-foundations.md` § Movimento) · catálogo de efeitos: `visual-foundations.md` § Movimento · protótipos do MJRP Questions Pool, 2026-12-03 |
| **IN-18** | Conteúdo que se move sozinho (letreiro, carrossel que avança, elemento que flutua) por mais de 5 s ao lado de outro conteúdo tem como pausar, parar ou esconder; texto que se lê para usar (uma pergunta, um número, uma instrução) nunca se move sozinho. Teste: nada com texto de uso anda sem ação da pessoa; o que anda tem controle visível. | produção | WCAG 2.2.2 Pause, Stop, Hide (nível A; os 5 s e o conteúdo em paralelo são do critério) · texto de uso parado: decisão da casa, MJRP 2026-12-03 (o letreiro ficou fora do Questions Pool por isso) |
| **IN-19** | A rolagem da página nunca muda de direção nem de ritmo (sem scrolljacking). Um efeito de rolagem (cartões que se empilham, paralaxe) usa a rolagem nativa — de um quadro próprio quando há lista abaixo — e mantém a direção vertical; seção que vira rolagem horizontal ao rolar para baixo é achado. Teste: a roda e o trackpad movem a página 1:1, e o efeito acaba onde o quadro acaba. | produção | Paul, NN/g 2023 (Scrolljacking 101: perde controle e tarefa; não trocar a direção; pouco texto no trecho) · o quadro próprio: inferência da casa, MJRP 2026-12-03 |
| **IN-20** | O que aparece ou cresce ao passar o mouse (cards que se expandem, revelação ao lado) também aparece com foco de teclado e com clique ou toque, e o estado escolhido fica até a próxima escolha — não some quando o ponteiro sai. Teste: a tela inteira funciona sem mouse e num celular. | produção | WCAG 2.1.1 Teclado; WCAG 2.5.x (ponteiro, `2023-w3c-wcag-2-2.md`) · o estado que fica: decisão da casa, MJRP 2026-12-03 (Pass Over do Questions Pool) |
| **IN-21** | Toda ação por arrasto (mandar o cartão para o fundo da pilha, reordenar) tem a mesma ação por um clique ou toque, e o arrasto mostra durante o gesto onde o item vai parar. Teste: a pilha funciona só com cliques. | produção | WCAG 2.5.7 Dragging Movements (AA); Laubheimer, NN/g 2020 (prever o resultado do arrasto) · complementa IN-16 |
| **IN-22** | **Vídeo de fundo: quando usar.** Vídeo de fundo é o vídeo que roda sozinho, mudo e em loop atrás do conteúdo de uma página (como o topo, o *hero*, da lamalama.com): dá clima e marca na primeira impressão e não informa nada. Por isso: evitar em telas de uso contínuo (lista, formulário, painel), onde o movimento disputa atenção com a tarefa; cabe bem em landing, página narrativa, login, onboarding, estado vazio e capa de seção. É sempre mudo; tem botão de pausa visível; com «reduzir movimento» do sistema ligado, mostra só a imagem parada (o pôster); o texto por cima passa no contraste no pior quadro do vídeo, com degradê ou vidro por trás. Teste: com `prefers-reduced-motion` a página fica inteira e legível; a pausa funciona por teclado; o contraste medido no pior quadro passa. | produção | WCAG 2.2.2 Pause, Stop, Hide e WCAG 2.3.3 Animation from Interactions (`2023-w3c-wcag-2-2.md`); IN-17, IN-18 · pedido do MJRP 2026-12-10 (referências: lamalama.com; demos Velorah, Mindloop e Cosmos da sitesplaced, https://demo-cosmos.sitesplaced.com/); «evitar», não proibir: decisão do MJRP 2026-12-10 |
| **IN-23** | **Vídeo de fundo: como entregar.** O vídeo de fundo é o arquivo mais pesado da página, e quem está no celular paga por ele: não pode atrasar a página nem estourar o plano de dados de quem visita. O projeto entrega o vídeo em dois formatos (MP4 H.264, que toca em todo navegador, e WebM, menor), uma versão menor para o celular e um pôster leve, que aparece antes e é o que conta na velocidade percebida (LCP); o vídeo abaixo da dobra só carrega quando entra na tela; o servidor entrega com cache longo e em pedaços (range request), que o Safari exige. Peso, resolução e duração **não são fixados aqui**: cada projeto decide pelo público, pela rede provável e pelo tipo de página, e declara os valores no seu `design-system.md`; sem valor declarado, pergunta-se ao MJRP antes de entregar. Teste: o projeto declarou os valores e o vídeo cumpre; existem os dois formatos, a versão do celular e o pôster. | produção | web.dev, *Video performance* (sem orçamento numérico; autoplay baixa mesmo fora da tela; o primeiro quadro é candidato a LCP); DebugBear, *Optimize video LCP* (o pôster é o LCP; pôster menor que o vídeo); HTTP Archive, Web Almanac 2025 *Page Weight* (home mediana de 2,56 MB no celular): referências de fora ainda sem ficha, conferidas em 2026-12-10 · nenhum número cravado: decisão do MJRP 2026-12-10 |

### AH · Acessibilidade e honestidade

| ID | Regra (testável) | Tipo | Fonte |
|---|---|---|---|
| **AH-01** | Contraste ≥ 4.5:1 texto normal, ≥ 3:1 texto grande e componentes de UI (WCAG 1.4.3, 1.4.11). | julgamento | WCAG 2.2; A11Y Collective |
| **AH-02** | Cor nunca é o único diferenciador: rótulo direto, padrão ou forma como redundância (WCAG 1.4.1). Paleta categórica testada para daltonismo. | julgamento | Sigma; A11Y Collective; WCAG |
| **AH-03** | Todo gráfico tem alternativa textual em três níveis: alt de uma frase, resumo do que mostra, tabela de dados acessível. | produção | A11Y Collective; WCAG 1.1.1 |
| **AH-04** | Tudo alcançável por teclado, foco visível, ordem de foco = ordem visual (WCAG 2.1.1, 2.4.7, 2.4.3). | julgamento | WCAG 2.2 |
| **AH-05** | Integridade gráfica: a variação visual é proporcional à variação do dado (lie factor ≈ 1); eixo começa em zero para barras; nenhum 3D. | julgamento | Tufte; NN/g |
| **AH-06** | Precisão honesta: casas decimais limitadas pela qualidade do dado, não pela planilha; incerteza declarada em palavras simples. | produção | Gigerenzer; Andrews |
| **AH-07** | Score composto mostra os fatores, não só a nota; janela, escala e pergunta que ele responde são explícitas. | produção | Sahha; Gigerenzer |
| **AH-08** | Uma cor, um conceito, em todo o produto (consistência semântica); a mesma cor não significa duas coisas. | produção | Sigma; Wexler |
| **AH-09** | Toda cor de superfície, texto, acento e status vem de um papel declarado no `design-system.md`, não de valor solto; a mesma cor não faz dois papéis (separador como texto, rótulo secundário como fundo). Teste: nenhuma cor na tela sem papel nomeado. | produção | Apple HIG Color (cor por papel); `visual-foundations.md` § Papéis |
| **AH-10** | Em modo claro e escuro cada papel de cor mantém o mesmo significado e passa em AH-01; o escuro não é a inversão do claro e não se justifica como ganho de legibilidade. Teste: o par de capturas tem os mesmos papéis e contraste medido ≥ 4.5:1 nas duas aparências. | julgamento | WCAG 1.4.3; Apple HIG Dark Mode; Piepenbrock 2013; Sethi e Ziat 2023 (`visual-foundations.md` § Modo escuro) |
| **AH-11** | Texto aguenta o uso: na web amplia a 200% sem perder conteúdo ou função e reflui a 320 px CSS de largura (tabela de dados e diagrama isentos); em app nativo nenhum texto fica abaixo do mínimo da plataforma (iOS e iPadOS 11 pt, macOS 10 pt). | julgamento | WCAG 1.4.4 e 1.4.10; Apple HIG Typography |
| **AH-12** | Texto corrido (três ou mais linhas) tem linha de até ~80 caracteres e entrelinha ≥ 1,5; nível AAA do WCAG, adotado como piso de legibilidade, não como ótimo comprovado. Nenhum texto corrido usa `text-align: justify` (abre vãos desiguais numa coluna estreita, e a web não garante a hifenização); a frase que é uma ideia só fica num parágrafo, sem `<br>` dentro, com `text-wrap: pretty`. | julgamento | WCAG 1.4.8; Butterick, *Practical Typography* («Justified text»: só com hifenização); evidência de linha curta ou longa é mista (Ling e van Schaik 2006: `visual-foundations.md` § Legibilidade) · piso: decisão do agente, revisável pelo MJRP · sem justificado e sem quebra manual: MJRPpersonal 2026-11-06 (o MJRP recusou a quebra manual: «achei que com a quebra ficaria mellhor [...] mas ficou pior»), emenda de 2026-11-07 |

### RC · Comunicação de risco e calm technology

| ID | Regra (testável) | Tipo | Fonte |
|---|---|---|---|
| **RC-01** | Risco em frequência natural ("3 em cada 100"), com denominador fixo e explícito, antes de qualquer percentual. | produção | Gigerenzer |
| **RC-02** | Nunca variação relativa sem a base absoluta ao lado ("+30%" → "de 2 para 3 em cada 1.000"). | produção | Gigerenzer |
| **RC-03** | Classe de referência sempre visível: por pessoa, por dia, por medição — número sem classe é ambíguo por construção. | produção | Gigerenzer |
| **RC-04** | Nenhum resultado apresentado como certeza: margem de erro e falso positivo/negativo fazem parte do valor, não do rodapé. | julgamento | Gigerenzer (ilusão de certeza) |
| **RC-05** | Comparação de opções com trade-off usa o padrão *fact box*: benefícios e danos lado a lado, números absolutos, mesma escala. | produção | Gigerenzer / Harding Center |
| **RC-06** | A tecnologia pede a menor quantidade de atenção possível: o normal vive na periferia; só a exceção vem ao centro. | produção | Case (princípios I, III) |
| **RC-07** | Informar **e** acalmar: alerta é proporcional ao dano e reversível; nenhum alarme para o que não pede ação. Contra a sobrecarga de notificação. | julgamento | Case (princípio II); Gigerenzer |
| **RC-08** | Funciona mesmo quando falha: sem dado, a tela diz o que falta e o que ainda vale, em vez de tela vazia ou número zerado. | produção | Case (princípio VI); Nielsen H9 |
| **RC-09** | Tom não-clínico em dado de saúde: linguagem de bem-estar, sem vermelho/alarme por default; cor de alerta reservada ao que exige ação. | produção | Case; 925 Studios; palette-library (Zen/Calma) |

### IA · Arquitetura da informação

Os quatro sistemas de Rosenfeld, Morville e Arango (organização, rotulagem, navegação e busca) e o tripé de onde nasce cada decisão — contexto, conteúdo e usuários. As regras julgam o `info-arch.md` e a tela que ele descreve. São todas de produção: a `mjrp-designing-ui` as escreve no `info-arch.md`, e a `mjrp-critiquing-ux-ui` as confere.

| ID | Regra (testável) | Tipo | Fonte |
|---|---|---|---|
| **IA-01** | Cada seção do Sitemap do `info-arch.md` declara o seu **esquema de organização** — exato (alfabético, cronológico, geográfico) ou ambíguo (por assunto, tarefa ou público) — e qual, um por nível. Teste: nenhuma seção do Sitemap sem esquema nomeado, e nenhum nível com dois esquemas misturados. | produção | Rosenfeld, Morville e Arango 2015 (sistemas de organização) · onde apareceu: a estante do MJRPpersonal (categoria, estágio, ordem de leitura) |
| **IA-02** | Um conceito tem **um rótulo só** em todas as telas e em todos os idiomas do produto — no menu, nos títulos, nos botões e nos links. O `info-arch.md` mantém a lista dos rótulos. Teste: nenhum conceito com dois nomes («Depoimentos» no menu e «Recomendações» no admin) e nenhum rótulo de tela fora da lista. | produção | Rosenfeld, Morville e Arango 2015 (sistemas de rotulagem); CO-06 (palavra do dia a dia) · MJRPpersonal 2026-11-07 (decisão do MJRP: «Remover», nunca «Tirar») |
| **IA-03** | Cada modelo de página declara a navegação **global, local e contextual**. O projeto declara no `info-arch.md` a partir de quantas páginas a navegação **suplementar** (mapa do site, índice ou busca) passa a ser exigida; sem a declaração, a decisão de ter ou não ter uma fica escrita, com o motivo. Teste: nenhum modelo sem as três; nenhum produto sem a decisão sobre a suplementar. | produção | Rosenfeld, Morville e Arango 2015 (sistemas de navegação) · onde apareceu: o rodapé completo e a faixa das etapas nas páginas de caso do MJRPpersonal · o limiar declarado pelo projeto, não fixado aqui: o livro não dá número |
| **IA-04** | Um produto com busca declara no `info-arch.md` **o que entra no índice, a forma do resultado e o estado sem resultado** (que diz o que fazer, IN-06). Teste: as três declarações existem para cada busca do produto. | produção | Rosenfeld, Morville e Arango 2015 (sistemas de busca) · onde apareceu: a busca do Jardim no MJRPpersonal |
| **IA-05** | As categorias e subcategorias vêm de um **mapa declarado**; um sinônimo leva ao termo do mapa. Teste: nenhuma categoria na tela fora do mapa, e a busca por um sinônimo chega ao termo do mapa. | produção | Rosenfeld, Morville e Arango 2015 (vocabulários controlados, ligados à rotulagem) · onde apareceu: a regra do MJRP de só usar as subcategorias dos mapas dele (MJRPpersonal) |

### MP · Método de produção

As disciplinas acima julgam **o artefato** (a CM também a resposta do agente no chat). Esta julga **como ele foi produzido**: as regras de produção
e o checklist são filtros convergentes — matam a opção ruim, não geram a boa. Onde o gosto do humano é o
insumo que decide, entregar uma opção só lê como rigidez (achado do `mjrp-health-control`, 21/09/2026).

| ID | Regra (testável) | Tipo | Fonte |
|---|---|---|---|
| **MP-01** | **Divergir antes de convergir.** Onde a decisão de tratamento visual ou de estrutura tem latitude (mais de uma solução defensável, e o humano decide pelo gosto), a skill produtora entrega **três opções** espalhadas sobre **um eixo nomeado**, igualmente acabadas, com a âncora no meio (o sistema como projetado), nomeadas por intenção — **Consolidar / Elevar / Transformar** — e cada uma com a régua *toca / preserva / arrisca*. O humano escolhe; só a escolhida segue para o checklist e o gate. Sem latitude (tela fechada por template e tokens), uma opção só — três seria teatro. **A forma muda com o momento** (emenda de 2026-11-07, F214): na **primeira rodada do redesenho** de uma tela que o humano já usa, o eixo é a ambição, com **dois** níveis, Elevar e Transformar, e a **tela de hoje** como âncora («Referência», no lugar do «sistema como projetado»), sem perguntar o tamanho; Consolidar entra só quando apertar o que existe responde ao pedido. Num **elemento novo** dentro de uma direção já escolhida, os **três** níveis. Numa **dúvida visual** dentro do nível escolhido, **duas ou três prévias** num eixo. Variantes soltas, sem eixo nomeado, falham em todos os casos. | produção | Design Council (Double Diamond); Knapp (*Sprint*); Baghai, Coley e White (três horizontes) |

Os três níveis, por intenção (do parecer):

    Consolidar
        apertar o que já existe · toca o mínimo · risco quase nulo

    Elevar (a âncora)
        o sistema como projetado · risco baixo

    Transformar
        reenquadrar · toca estrutura ou identidade · arrisca contraste ou calma, exige teste

Cada opção entregue preenche a própria régua de uma linha — o que **toca**, o que **preserva**, o que
**arrisca** — e é a régua, não o nome, que garante que quem produz e quem julga leiam o nível do mesmo jeito.

O extremo Transformar se ancora em fonte (regra viva das skills: buscar antes de assumir), não em
invenção solta.

## O que é opinião de gênero ou de contexto

> **A regra de leitura:** o cânone vale para dashboard, formulário, fluxo e documento. O que só
> vale num gênero é regra de projeto — mora na `constitution.md` ou no `design-system.md` dele.

| O que a fonte diz | Por que não é universal |
|---|---|
| **"Cabe em 1 viewport"** (Few, DE-01) | é regra de *monitoramento*; exploração, leitura longa e formulário rolam por natureza |
| **Fundo escuro** (WHOOP) | opinião de produto; o gênero e a paleta decidem (CP-07) |
| **Um número resume tudo** (WHOOP, Sahha) | funciona em wearable; em finanças ou obra o composto esconde o fator que importa (AH-07 já corrige) |
| **Estático é o default** (A11Y Collective, IN-07) | vale para gráfico publicado; ferramenta de análise é interativa por definição — a regra vira "acessível *também* estático" |
| **Frequências naturais** (Gigerenzer, RC-01) | obrigatório em saúde e finanças; num dashboard de latência, "p95 = 240 ms" é a forma certa |
| **Convenções de 2000** (Krug: web desktop) | o *princípio* (não me faça pensar) é universal; os exemplos de navegação são datados |
| **Postura sovereign/transient** (Cooper) | pré-mobile; em app de bolso a postura muda por contexto, não por produto |
| **Os números da escrita** (SB: 6 palavras, 60 caracteres, 1.200 palavras; SS: 17 palavras por frase, 2 «você» por «eu») | são a prática de uma redação e de uma consultoria; viram sinal, não teto (CM, regra WW-41 do MJRP) — o único teto é o das 8 linhas do chat (CM-12) |

## Como o cânone evolui

O cânone é **referência inicial, não limitante** (MJRP, 19/09/2026). Três mecanismos:

1. **Busca antes de assumir.** Toda skill de design carrega a regra: *quando a necessidade do
   projeto não estiver coberta por um ID daqui, buscar na web se existe fonte elevada para ela
   antes de decidir por conta própria* — e registrar o que achou, inclusive o que decidiu não
   usar (mesma disciplina do tools-catalog). Fonte nova que sustenta regra nova vira ficha em
   `docs/wiki/sources/` e regra com ID aqui. **E a skill também muda** (emenda do MJRP, 19/09): se o
   contexto do projeto revelou conceitos ou regras que ajudam de verdade, a skill se refina com a
   `mjrp-crafting-skills` — o cânone guarda o *o que é*; a skill incorpora o *como* que o projeto
   ensinou. Skill viva aprende nos dois lugares.
2. **Retroalimentação dos projetos-filho.** Achado de UX/UI num projeto-filho entra pela pasta
   `reports/harness-feedback/` dele; o sensor do harness traz para o intake (EP-90 do `prd.md`);
   o que vira regra sobe com o antes/depois como evidência. As cinco primeiras regras assim
   (HI-01, HI-02, DE-05, CO-04, CO-01/CO-03) vieram do `mjrp-health-control`.
3. **Regra retirada não some.** Fica marcada *retirada*, com data e motivo, no `## History`; o
   ID não é reusado — a auditoria antiga que o citava continua legível.

## How MJRP uses it

- **Esta página é do kernel** — vai carimbada para dentro de todo projeto em
  `docs/wiki/harness/`, e o I5 do `doctor` confere que chegou e que o carimbo não envelheceu.
- **Lê-se sob demanda.** Quem vai desenhar uma tela, escrever o texto dela ou julgá-la abre;
  as skills de design citam o ID e mandam ler daqui. Nenhuma sessão carrega o cânone inteiro.
- **As skills que citam:** `mjrp-designing-ui` (Explorar e Desenhar — a tela e a descrição dela: HI, DE, CP, IN, MP-01, a arquitetura da informação no `info-arch.md`: IA, e o
  texto da tela: CO, AH-06/07, RC), `mjrp-defining-design-systems` (Desenhar, sistema visual — AH-01/02/08, CP-07, HI-08), `mjrp-critiquing-ux-ui` (tudo, os dois tipos), `mjrp-infographic-designer` (CO, HI,
  AH no toolkit), `mjrp-copywriting` (o copy de site: CW, com CO-06 e AH-03, e a Parte A da CM), `mjrp-writing-for-mjrp` (tudo o que o MJRP lê: a Parte B da CM, CM-11 a CM-19, no chat; CM-01 a CM-08 no relatório e no documento), `mjrp-great-communicators` (os e-mails e pitches do MJRP: CM-01 a CM-10). As três passam a citar as linhas CM pelas F391, F392 e F393, a revisão de cada skill.
- **Quando o cânone e o projeto discordarem, o projeto decide** — desde que a decisão esteja
  escrita na `constitution.md` ou no `design-system.md` dele, e desde que não contrarie um
  princípio do `PRINCIPLES.md`.

## History

> A decisão mora na página do assunto que ela muda, com data (ADR-0008).
- **2026-12-11 20:15** · **O `controls.md` passa a carregar a família de ícones** (Lucide, traço 1,75, o mapa das ações), pedido do MJRP: «Aplique o seguinte para o harness para a iconizacao» (protótipo «Ícones Mauctus v1», <https://claude.ai/artifact/LMcCEVrkYVWVV1GdBczSWB>). Nenhum texto aceito do cânone muda e nenhuma regra nova nasce: o CP-10 (toda tela usa os controles de `controls.md`) já cobre o ícone, e quem o cobra é a verificação de controles da `mjrp-critiquing-ux-ui`.
- **2026-09-19 14:40** · **A página nasce do EP-07 (Discovery & Prototipação).** Brief aprovado
  pelo MJRP com três emendas: sem checkpoints (iterar depois); reescrever skill datada ou
  limitante está no escopo; o cânone é referência inicial — skills vivas, com regra de buscar na
  web o que não está aqui. 21 fontes fichadas em `docs/sources/` no mesmo turno; 51 regras em
  sete disciplinas; IDs estáveis. Entra no **kernel** por decisão dele (opção entre
  `docs/wiki/` e `docs/wiki/kernel/`). Fonte da estrutura: `design/proposals/design-skills-consolidation-proposal.md`
  v2 e o parecer do `mjrp-health-control` (`docs/harness-feedback/2026-09-19-design-skills.md`).

- **2026-09-21 15:49** · **Primeiro retorno do campo em 48 h.** Dois pareceres do `mjrp-health-control`
  (`docs/wiki/feedback-from-other-projects/2026-09-20-ux-critic-test-run.md` e
  `2026-09-21-co08-explicativo-peso-de-guia.md`): (1) a `mjrp-ux-critic`, rodada do zero por ID,
  redescobriu 12 dos 13 achados da auditoria manual — o cânone e o formato do juiz se sustentam;
  (2) **CO-08 entra** como regra de produção (explicativo com peso de guia) — o defeito só era pego
  no julgamento via HI-05/06, agora nasce certo; a alternativa "emendar CO-03" foi recusada porque
  CO-03 governa *onde* e CO-08 governa *quanto peso*. O gap do sparkline (A7) foi **subsumido em
  CO-04** (sparkline é forma da referência), sem ID novo — opção (a) do parecer.

- **2026-09-27 11:18** · **MP-01 entra: divergir antes de convergir.** Parecer do `mjrp-health-control`
  (`docs/wiki/feedback-from-other-projects/2026-09-21-design-skills-3-niveis-divergencia.md`): o MJRP achou as
  skills de design rígidas — uma resposta "certa" passada pelo checklist, onde a decisão era de gosto. A proposta em
  três níveis (Consolidar / Elevar / Transformar, nomes escolhidos por ele em 21/09) foi demonstrada no color-code
  por domínio e aprovada lá. **Decisão dele (27/09):** vira regra com ID no cânone, numa disciplina nova, MP (método
  de produção), em vez de cláusula na regra viva das skills — para a `mjrp-ux-critic` ter o ID a citar. Duas fichas
  novas: Double Diamond + *Sprint* (divergir/convergir) e os três horizontes (os nomes). As skills refinadas em 22/09
  tinham sido apagadas do Cowork por uma subida do repo; foram refeitas a partir do parecer.
- **2026-09-28 13:15** · **IN-09 e IN-10 entram — completude, não só qualidade do que está na tela.** Parecer do
  `mjrp-pedroso-construction-sw`: protótipo aprovado em três auditorias da `mjrp-ux-critic` sem onde
  criar uma obra; a passada de estrutura feita depois achou mais 12 lacunas. O cânone julgava o que
  está na tela e não perguntava o que falta nela. IN-09 (matriz entidade × operação, fonte TMAP) e
  IN-10 (primeiro uso com o sistema vazio, fonte Kaplan/NN/g); criação ausente de entidade central é
  P0 na critic. A 2c passa a exigir o `info-arch.md` com a matriz e as jornadas — inclusive sobre
  protótipo que já existia (Inception).

- **2026-10-07 20:29** · Onda E do PDLC em loops (`design/proposals/pdlc-loops-migration-plan.md`): a numeração antiga de fases deu lugar às etapas e ao contrato de [[pdlc-loops]] §11.
- **2026-10-18 12:45** · **Informação densa em vários níveis: HI-07, DE-07, DE-08 entram e DE-01 ganha um orçamento.**
  Incidente do protótipo v4.10 do Control Center: o card de conformidade aberto tinha 121 linhas e, com "Expandir tudo",
  8.985 px a 1440 (18.068 a 390); a crítica de UX marcou a sobrecarga como P1 (DE-01) mas não propôs forma visual
  nenhuma (`apps/control-center/reports/audits/2026-10-18-control-center-v410-ux-review.md`, achado 5). **Decisão do
  MJRP (18/10):** quando a tela tem muita informação em muitos níveis, as skills pensam em solução visual (contraste,
  hierarquia, codificação visual), em vez de listas mais longas e mais aninhamento; e **lista longa usa "Ver mais"** (as
  primeiras N, depois mais) em vez de criar níveis. Regras novas: **DE-07** ("Ver mais" com a contagem; nível novo só
  agrupa por atributo real), **HI-07** (cada nível difere do pai em dois canais visuais, nunca só o matiz), **DE-08**
  (duas dimensões = matriz, heatmap ou small multiples). **DE-01 emendada** com o orçamento medido: expandida, a visão de
  monitoramento fica em ~3 viewports a 1440 px. Fontes: as fichas existentes (Shneiderman, Yablonski, Krug, NN/g, Few,
  Tufte, Sigma); o que nenhuma ficha sustenta ficou marcado *pendente* na própria linha da regra — o limiar de dois canais,
  o orçamento de 3 viewports, "Ver mais" sobre rolagem infinita e a matriz como forma preferida — até haver ficha ou o
  MJRP decidir que a decisão basta. Referência de projeto: o desk de Reports do Control Center já mostra "as primeiras 40
  e Ver os n". As skills `mjrp-designing-ui` (passada de densidade, `reference/dense-information.md`) e
  `mjrp-critiquing-ux` (família de checks de densidade e hierarquia) citam os IDs.

- **2026-10-18 13:20** · **A informação densa, decidida número a número.** Depois do juiz (can-go com correções) e de uma pesquisa
  que trouxe 16 fichas (`docs/wiki/sources/`; cada citação e número reconferido na página), o MJRP decidiu os números, e esta
  entrada **substitui** a anterior nos pontos em que elas divergem. (1) **N** — cada projeto declara no `design-system.md`;
  referência do cânone: 6–10 para lista curta de valores, 10–30 para linhas (Baymard), nunca esconder menos de 2 itens.
  (2) **"Ver mais" sem a contagem** — "(n restantes)" sai do cânone; o projeto pode mostrar a contagem (o Reports do Control Center
  mostra "Ver os n"), mas o cânone não a exige. O argumento: o "Ver mais" explícito vale mais que a rolagem infinita porque o
  total continua à vista e "Expandir tudo" e a busca continuam funcionando (NN/g 2022, Baymard 2016, GOV.UK). (3) **Dois canais
  por nível** — decisão da casa; canais: recuo, tamanho ou peso da tipografia, filete ou borda, degrau de tom; **o tom só conta
  quando o design system não lhe dá outro significado** — no Control Center o tom é o papel do card (o Elevar), então ali
  são recuo, peso e filete; nunca só o matiz. (4) **Níveis** — o projeto declara, a partir da referência: no máximo 2 níveis de
  divulgação e 3 visíveis, com o container em 0 (regra nova **DE-09**; Zaphiris, Shneiderman e Norman 2002 — par revisado:
  profundidade 4 pior, 2 e 3 aceitáveis; NN/g 2006, opinião de especialista; GOV.UK e Carbon); contradição registrada: Larson e
  Czerwinski 1998 acharam a profundidade média melhor que a mais plana — o limite é teto, não meta; menos níveis onde se compara
  ou se lê tudo (orientação, não regra: NN/g accordions, GOV.UK). (5) **Altura** — o projeto declara; referência de ~3 viewports expandida a 1440×900 (âncora: NN/g 2018, 81% da
  atenção nas três primeiras telas, em páginas gerais, não de monitoramento); o primeiro viewport responder à pergunta da tela
  tem apoio. (6) **O gatilho** da passada de densidade e da família de checks é o mesmo nas duas skills: a tela estoura um limite
  que o projeto declarou (N, níveis, altura) ou mostra duas dimensões como listas aninhadas; sem declaração, valem as
  referências do cânone. O que continua *pendente*: a matriz no lugar de lista aninhada (DE-08) — as fontes dão o canal e o
  cuidado com a cor, nenhuma compara matriz com lista. As fichas de Yablonski e de Few saíram das fontes de DE-07 e HI-07 (não
  sustentavam o que a regra diz).

- **2026-10-18 13:45** · **DE-09 sem contradição.** O recolher do próprio container conta como o 1º nível de divulgação: a referência de 2 é "o card
  recolhe e um grupo dentro dele recolhe"; um terceiro recolhível dentro do grupo passa dela. A cláusula "divulgação dentro de
  divulgação não existe" saiu (contradizia o 2). O GOV.UK é mais estrito (nenhum acordeão dentro de acordeão, 1 nível) para página de
  conteúdo; o projeto declara onde está. "Menos níveis onde se compara ou se lê tudo" ficou como orientação, aqui.
- **2026-11-04 23:58** · **CO-09: texto para pessoa ler tem linha e parágrafo** (UAT-485, F177). O MJRP mostrou a gaveta da ADR com o cabeçalho grudado; a tela já desenha cada rótulo em sua linha. O que o cânone passa a exigir é a forma do texto que se escreve: um assunto por parágrafo, espaço entre blocos, lista para item. Sem sensor: um parágrafo por assunto é juízo, e a máquina só contaria linhas, o que não diz isso.

- **2026-11-04 12:33** · a cor e a tipografia não tinham regra testável → AH-09 a AH-12 e CP-08 (papéis de cor, modo escuro, ampliação e linha, escala tipográfica), cada uma com a fonte aberta em `visual-foundations.md` (F174). Nenhuma assenta em «cor = emoção», que fica na página como pesquisa e contexto.
- **2026-11-07 08:57** · **As lições de design do MJRPpersonal entram (F200).** Dois relatórios do projeto filho, lidos inteiros:
  `reports/harness-feedback/2026-11-06-mjrppersonal-personal-design-lessons.md` (30 lições, três comparadores de tela e a decisão do MJRP de 2026-11-03 a 06) e
  `reports/harness-feedback/2026-11-07-mjrppersonal-information-architecture-source.md` (Rosenfeld, Morville e Arango). **Entram:** HI-08 (proporção de cor como
  recomendação, a medida do aprovado como fato); CO-10 (marca em caixa alta); CP-09 (título que quebra entre grupos de palavras); IN-11 a IN-16 (o botão que nomeia um
  subconjunto, o filtro que apaga sem reorganizar, o zoom por camadas, a roda que rola a página, o grafo em lista no celular, o arrastar que mostra para onde vai);
  e a disciplina nova **IA** (IA-01 a IA-05), com a ficha `2015-rosenfeld-morville-arango-information-architecture.md`, que sobe a contagem para 42 fontes e nove
  disciplinas. **Emendas na mesma linha:** IN-01 (a volta preserva o estado), CO-04 (a vista que mostra só parte do universo mostra os dois números), CP-04
  (número e explicação no mesmo eixo), AH-12 (sem texto justificado nem quebra manual). **Decidido pelo agente, revisável pelo MJRP:** IA vira disciplina própria em
  vez de IDs espalhados em CO, CP e IN, porque as cinco regras vêm de uma fonte só e o `info-arch.md` as reúne; o limiar de páginas da IA-03 fica a cargo do projeto
  (o livro não dá número). As referências de fora das regras novas (Itten, FLIP, Pragmatic drag and drop, Google Maps, Perlin e Fox) estão marcadas *ainda sem ficha*.
  Fora do cânone, nas skills: a comparação de versões, a prévia, a revisão de texto e o vocabulário (`mjrp-designing-ui`), as checagens de manutenção do protótipo
  (`mjrp-critiquing-ux-ui`) e o registro de decisão de identidade no log (`mjrp-saving-context`).

- **2026-11-07 09:54** · **Nasce a disciplina CW · Copy de site** (F204, S-216). O MJRP devolveu a skill `mjrp-copywriting` antes do merge: «a 204 precisa mesmo ser devolvida e baseada em fontes externas, me diga quais foram». Onze fontes novas fichadas (Morkes e Nielsen, Redish, Moran, Mailchimp, Handley, Dunford, Cialdini, W3C WAI, ISO 24495-1, CDC arts. 36–38, FTC 16 CFR 255), mais a WCAG 2.2, o CDC Clear Communication Index e Krug, já fichados: doze regras, CW-01 a CW-12. A disciplina entra nesta página, e não num cânone de copy à parte, porque esta já viaja no kernel e um arquivo novo pediria mudar a lista do kernel (decidido pelo agente, revisável pelo MJRP). Sem sensor novo: a forma da proposta já tem juiz (`copy_proposal_check.py`, na skill), que cobra CW-01, CW-05, o tipo da imagem de CW-10 e o teto do texto alternativo.

- **2026-11-07 11:39** · **CW-13: citar um nome só quando se pode** (F204, revisão independente da skill, P1-6). A regra de nome que a `mjrp-copywriting` já trazia não tinha ID nem fonte; entra com a FTC (o endosso é de quem o deu) e, na parte da confidencialidade, como decisão do agente, revisável pelo MJRP. Os números do título da aba e da descrição para busca saem da skill: nenhuma fonte fichada os dá.

- **2026-11-07 14:15** · **Duas emendas da F214 (S-222): a MP-01 e a HI-08.** O how-to da sessão Designer do `MJRPpersonal`, aprovado pelo MJRP, trouxe duas lições que divergiam do cânone. **MP-01 × B5 (dois níveis de ambição):** não é contradição, é a forma que a MP-01 toma na primeira rodada de um redesenho — o humano pediu um redesenho, apertar o que existe raramente responde, e a tela de hoje, posta como «Referência», faz o papel da âncora; o padrão se repetiu fora do filho (a F205, as telas do iPhone, escolheu Transformar na primeira olhada). Os três níveis ficam para o elemento novo numa direção escolhida, e as prévias, para a dúvida visual. **HI-08 × A6 (proporção como recomendação), refinada pelo MJRP em 2026-11-07:** o papel e a área são eixos diferentes; a regra antiga lia a ordem de destaque como ordem de área («a minha cor principal é a vinho, é a primeira pra destaque e depois é navy, o prata é pra contrastar com ambas e o nevoa creio que seria o maior percentual da tela»). Itten continua *ainda sem ficha*. O porquê da rodada inteira está em [[design-round]]. Decidido pelo agente sobre o que o MJRP aprovou, revisável por ele.

- **2026-12-03 06:48** · **Nasce a disciplina CM · Comunicação escrita** (F390, S-263). O MJRP aprovou o framework de comunicação MJRP v2 («pode iniciar a revisão das 3 skills»; `reports/research/2026-12-02-mjrp-communication-framework-v2.md`), feito de três livros que ele trouxe — *Smart Brevity*, *Simply Said* e *Palavras Mágicas* — e das três auditorias das skills de comunicação de 2026-12-02. Os livros ganham ficha (`2022-vandehei-allen-schwartz-smart-brevity.md`, lido inteiro, página a página; `2016-sullivan-simply-said.md` e `2023-berger-magic-words.md`, lidos pelos guias em português, os livros não abertos), e a contagem sobe para 56 fontes e onze disciplinas. A Parte A do framework vira CM-01 a CM-08 (os oito princípios), CM-09 (o formato) e CM-10 (a fala); a Parte B, o chat com o MJRP, vira CM-11 a CM-19. **Decidido pelo agente, revisável pelo MJRP:** (1) a disciplina entra nesta página, e não numa página própria em `docs/wiki/kernel/ways-of-working/`, porque esta já viaja no kernel e um arquivo novo pediria mudar a lista do kernel (o mesmo motivo do CW); (2) a Parte B fica na mesma disciplina, com os números seguintes, porque ela é um delta da Parte A («tudo vale, menos o que é de leitor de fora») e porque a F391 pede que a `mjrp-communicating` cite «a linha CM» de cada passo; (3) as linhas CM citam CO-06, CO-09, HI-02 e CW-02 a CW-09 em vez de repetir o texto delas, e as linhas de copy que a F393 previa (CW-14 a CW-16: a prova no tempo certo, a emoção pela oferta, a oferta antes da linha) já estão em CM-07, CM-06 e CM-02, que a skill de copy cita; (4) duas atribuições do framework foram corrigidas na leitura do PDF: o «sem emoji na página» é decisão do framework, não do SB cap. 20 (que trata de hierarquia visual), e a repetição da grande ideia na fala está no SB cap. 17, p. 133–134. Sem sensor novo: os sinais que a máquina pode avisar ficam listados como aviso, com o dono de cada um (F391 e F393), no espírito da ADR-0002.
- **2026-12-03 07:40** · **A `mjrp-copywriting` cita o CM, sem linha CW nova** (F393, S-266, TASK-09). A skill de copy foi reescrita para partir da oferta do dono (a folha de oferta, nada sem fonte, a prova no passado depois do ganho, o tom pela oferta) e cita as linhas que a F390 já abriu: CM-02 (a oferta antes do texto), CM-07 (certeza na medida da prova), CM-06 (palavra concreta, tom pela oferta), e ainda CM-01, CM-03, CM-05 e CM-09. As linhas CW-14 a CW-16 que a F393 previa não nascem: o CM já as cobre. **Decidido pelo agente, revisável pelo MJRP:** nada do que a skill acrescenta pede linha nova — o selo pela oferta e a ordem das linhas são CM-02 e CM-05 aplicados ao copy; a regra de não esticar uma recomendação de cliente em público ou promessa é CM-07 aplicado à fonte, e fica como «como» da skill (`reference/offer-sheet.md`).
- **2026-12-03 12:09** · **Movimento entra no cânone: IN-17 a IN-21.** Pedido do MJRP («alimentar nosso design canon, com efeitos possíveis de uso») depois dos protótipos de efeito do MJRP Questions Pool (cards que se expandem, pilha, revelação ao passar o mouse, cartões que se empilham, leque flutuante; letreiro, rolagem horizontal sequestrada e paralaxe ficaram fora). Regras novas: propósito do movimento (IN-17), o que anda sozinho (IN-18), sem scrolljacking (IN-19), hover que também é foco e clique (IN-20), arrasto com alternativa (IN-21). Fichas novas: `2020-laubheimer-nngroup-animation-purpose.md`, `2023-paul-nngroup-scrolljacking-101.md`. O catálogo dos oito efeitos, com quando usar, fica em `visual-foundations.md` § Movimento.
- **2026-12-07 18:53** · **IN-12 vale só para grafo e mapa.** Na vccenter (v24), o MJRP decidiu que, numa lista ou num quadro de grupos, o filtro esconde o que não casa e sobe os grupos com resultado, com «N de M» e os vazios recolhidos no fim: esmaecer no lugar obrigava a rolar para achar o resultado. O recuo sem mudar de lugar continua no grafo e no mapa, onde a posição é a informação. A `mjrp-designing-ui` (SKILL.md e `reference/handing-over-to-build.md`) cita a regra nova.
- **2026-12-10 22:45** · **Vídeo de fundo entra no cânone: IN-22 e IN-23.** Pedido do MJRP de uma «receita» para heros e fundos em vídeo cinematográfico nos sites e produtos Mauctus (referências aprovadas: lamalama.com e as demos Velorah, Mindloop e Cosmos da sitesplaced; recusadas como estáticas: Snipd, Recall, Readwise, Linear, Raycast). IN-22 diz quando usar e o que o vídeo cumpre (mudo, pausa, só pôster com «reduzir movimento», contraste no pior quadro); por decisão dele, telas de uso contínuo são «evitar», não proibição. IN-23 diz como entregar (dois formatos, versão do celular, pôster leve, carga na entrada da tela, cache longo e range request) e, também por decisão dele, não crava peso, resolução nem duração: cada projeto declara os seus no `design-system.md`. Nenhuma das fontes conferidas (web.dev, DebugBear, Web Almanac) crava tamanho de vídeo. A receita executável (o como) fica na `mjrp-designing-ui`, que cita estas regras.
- **2026-12-11 17:51** · **CP-10: os controles vêm de `controls.md`.** O MJRP comparou as telas de Configurações do Video Curator e do Planner: «precisamos ter um padrao só para todos os sites de cada elemento aqui ... prefiro o padrao do VCC em todas»; perguntado o que faltava ao harness para os agentes seguirem os elementos de UI do VCC, «pode fazer». Nasce a página `controls.md` (o catálogo dos controles, do código do VCC com a forma do Mauctus Glass), que entra no kernel, e o CP-10 manda toda tela usá-la. No mesmo dia ele fixou o canto, para todos os projetos: «prefiro 8px para os botoes e 4 px para etiquetas e precisamos aplicar isso across the board, no harness, nos pro site e no planner, no vcc» — controle 8 px (botões, botões de ícone, campos, seletor, área de texto, filtros, segmentados), etiqueta 4 px, avatar e selo de contagem redondos; dentro de um contêiner, o canto dele menos cerca de 6 px, nunca abaixo de 8. O Mauctus Glass, no repositório dos sites, está sendo trocado de 10 para 8 px pelo próprio projeto.

## Related
[[engineering-canon]] · [[controls]] · [[palette-library]] · [[harness-elements]] · [[terms]] · [[harness-kaizen]] · [[doctor]]
