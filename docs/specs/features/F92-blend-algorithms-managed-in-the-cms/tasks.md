# Tasks — Feature F92: Algoritmos de mistura criados e gerenciados no CMS · Plan: [[plan]]
**Approved**: pendente

## Pre-Implementation
- [x] FEITO: conversa com o MJRP: o que são «deep cuts» e «menos ouvidas» (decidido em 2026-11-22: «Sigamos sua recomendação»; as regras estão no REQ-04)
- [x] FEITO: proposta de arquitetura (`mjrp-designing-architecture`): `design/proposals/f82-cms/architecture-proposal.md` (criar por blocos, um motor, o catálogo), com a crítica separada · evidência: o arquivo na `main`
- [x] FEITO: rodada de desenho: a seção de receitas do Painel e o construtor, no protótipo aprovado como direção (`design/proposals/f82-cms/prototype.html`) · evidência: o arquivo na `main`
- [ ] o MJRP aceita a ADR-0024 · waiting:: human — só ele aceita uma ADR da rota dele · action:: ler a ADR-0024 e carimbá-la no commit dele
- [x] o MJRP publica as regras que fecham a escrita de convidados em `spotify_enrichment/` · waiting:: human — `firestore.rules` é dele e nenhum pipeline o publica (constituição V.5) · action:: publicar as regras no console do Firebase, depois de a TASK-09 passar · evidência: `docs/log.md` de 2026-11-24 10:44 (o MJRP publicou as regras: só o administrador grava a popularidade do Spotify)
- [x] o MJRP põe a F92 na «Priorizada» (depois do CMS, F82) · evidência: commit carimbado `51856f8` (2026-11-23, «Ordem: F87 > F90 > F91 > F92 > F93 > F94»)

## Implementation

### Fatia 0 · Alicerce
- [x] TASK-04 o caso do emulador que lista a escrita de convidados em `spotify_enrichment/` como exceção declarada, numa lista que só encolhe, dentro do teste das regras da F82 (TASK-05); a exceção some quando a TASK-09 fecha a escrita · implements:: REQ-08 · model:: opus

### Fatia 3 · Receitas: aparecer e configurar (esperam a F82 fatia 1, a linha do React em produção e o kit)
- [x] TASK-05 o catálogo de receitas (código mais `published/recipes`, num modelo só, executando sempre pelo motor) e a tela de Blend e o painel de gerar de novo desenhando o catálogo, com o selo «recomendada» como texto único; a leitura sob demanda com prazo de 3 s e as receitas do código como reserva · implements:: REQ-02, REQ-03, REQ-07 · model:: opus — feito no ramo `claude/f92-recipes-in-the-panel`: `published/recipes` lido pela tela de Blend e pelo «gerar de novo» (3 s, o código como reserva); o rascunho das regras de `published/recipes` com o seu caso no emulador (o MJRP publica as regras)
- [x] TASK-06 a seção de receitas do Painel: aparecer ou esconder, ordem (arrastar e setas), a recomendada, a aparência, os ingredientes e os valores de partida, nome e descrição nos dois idiomas · implements:: REQ-01, REQ-02 · model:: sonnet — feito como o protótipo v1 (a recomendada não se esconde; o selo da equilibrada «EQUILIBRADA»)

### Fatia 4 · Receitas por blocos (esperam a fatia 3 e a escrita de convidados fechada)
- [x] TASK-07 o motor de seleção por ranking generalizado com sentido, pular, pegar e exclusão; as três receitas «Top N» como definições fixas no mesmo vocabulário; o validador da definição em `shared/content` com os limites do REQ-06; o teste de equivalência de cada «Top N» com a sua forma em blocos (a diferença da regra «sem dado fora» listada e levada ao MJRP) · implements:: REQ-05, REQ-06 · model:: opus
- [x] TASK-08 o construtor de receita por blocos no Painel, com a prévia num álbum de exemplo, a receita nova nascendo escondida, e os ids nunca reaproveitados · implements:: REQ-01, REQ-07, REQ-09 · model:: sonnet — feito: «Em branco» ou «Uma cópia de», os limites (pular 0–10, pegar 1–10, pular + pegar até 15), a prévia pelo motor único
- [x] TASK-02 as receitas «Deep cuts» (fonte Spotify, do topo, pular 3, pegar 3) e «As menos ouvidas» (fonte Spotify, do fim, pular 0, pegar 3), faixa sem dado nunca conta, escondidas · implements:: REQ-04 · model:: sonnet — feito VISÍVEIS (desvio do REQ-04 decidido em 2026-11-24: o dono quer as duas no ar e o Painel que esconde ainda não existe; `docs/log.md`)
- [x] TASK-09 fechar a escrita de convidados em `spotify_enrichment/`: decidir quem passa a gravar a popularidade (o servidor ou só a conta que enriquece), mudar o código que grava e escrever o rascunho da regra em `firestore.rules`; o teste do catálogo de blocos passa a falhar se a exceção da TASK-04 existir · implements:: REQ-08 · model:: opus
- [x] TASK-10 o controle deslizante de «Deep cuts» na tela de Blend: pular as 3+X mais populares, dentro dos limites do REQ-06 · implements:: REQ-10
- [x] TASK-11 a proposta de arquitetura dos algoritmos próprios com IA (fonte do ranking), a crítica separada, a decisão do MJRP, depois a construção · implements:: REQ-11 · feito pela F99 (a fonte de ranking própria, criada conversando com a IA): a proposta e a crítica separada (`reports/audits/2026-11-25-mjrpalbumblender-v0-architecture-critique-f99.md`), a decisão do MJRP (`docs/log.md` 2026-11-25 10:07, «Sim, sim, sim para a fonte com IA») e a construção (F99, TASK-01a a TASK-04, na `main`); o que ainda falta da fonte com IA está nas tarefas abertas da F99
- [x] TASK-12 a regra única de faixa sem dado e de desempate (a outra fonte, depois a ordem no álbum) no motor, valendo para as «Top N» e as de blocos; o corpus de referência refeito, com a diferença listada · implements:: REQ-12 — feito: `selectByBlocks` (as chaves de desempate), o corpus dourado refeito e a lista em `reports/evidence/F92/golden-core-changed-by-REQ-12.txt`
- [x] TASK-13 a exclusão das faixas mais longas (REQ-13): o limite no validador único, nas regras do banco, no motor e no construtor do Painel, com testes dos limites e do caso L ≤ S · implements:: REQ-13 — feito: `maxSeconds` (0 a 1800) no validador único, no motor e no construtor; as regras do banco não conferem os blocos, então não mudaram
- [x] TASK-14 a prévia do construtor numa série de exemplo (REQ-14): vários álbuns, por álbum o que entra, é pulado ou fica fora, e o total da playlist (faixas, duração) · implements:: REQ-14 — feito: a prévia numa série de exemplo de três álbuns, por álbum e com a playlist que sai, pelo motor único

## Verification
- [ ] TASK-03 a prova: a equivalência das «Top N», os limites, as duas receitas novas na amostra fixa, uma playlist guardada que não muda ao esconder ou redefinir uma receita, e no navegador a tela de Blend com receitas escondidas, reordenadas e a recomendada trocada, a 1440 e 393 px · implements:: REQ-01, REQ-02, REQ-03, REQ-04, REQ-05, REQ-06, REQ-07, REQ-09 · model:: sonnet

## Documentation
- [ ] `docs/specs/behavior.md` (a tela de Blend configurável e as receitas), `data-model.md` (`published/recipes`), `info-arch.md`, `arch.md` (o catálogo e o motor único)
