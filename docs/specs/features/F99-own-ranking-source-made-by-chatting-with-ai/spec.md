---
status: In Progress
lane: standard
complexity: 2
criticality: 1
solution_type: feature
imports: ["[[S-81-create-a-ranking-source-by-chatting-with-ai]]"]
planned_for: "[[ROADMAP#^REL-41]]"
---
# Feature F99: Fonte de ranking própria, criada conversando com a IA
**Approved**: pendente. Em esboço, esperando o MJRP (o protótipo, a crítica da proposta de arquitetura e as três decisões dele).

## Summary
**A feature:** Uma tela nova e limpa no Painel: à esquerda, um chat em que o dono descreve em palavras a fonte do ranking que quer; à direita, a prévia dessa fonte aplicada a uma série de exemplo. A IA propõe a definição; nada liga sem a prévia e sem os testes. Sai do construtor de blocos (F92) o botão «Uma fonte própria, criada com IA · depois», que passa a abrir esta tela.

**Por quê:** O MJRP: a criação de verdade é a fonte do ranking (S-74), e o construtor de blocos já está cheio demais para ter a IA dentro. Palavras dele (2026-11-24): «acho que a tela tá muito cheia pra  ter a parte de ía ali, deveríamos ter uma tela nova e limpa só cum campo de chat pra gerar a receita com IA, por exempo, todo o lado esq do print, vira um chat e todo o lado direito o preview»

**Como saber que funcionou:** O dono descreve uma fonte no chat, vê a prévia numa série mudar, salva, e gera uma playlist com ela na Mistura.

## Problem Statement
Hoje só existem as fontes fixas (Spotify, BestEverAlbums, combinada, a nota dele). Criar uma fonte como a «equilibrada» pede código.

## Requirements
- [REQ-01] Uma tela própria no Painel para criar uma fonte de ranking: à esquerda, só um chat; à direita, só a prévia. Palavras do MJRP (2026-11-24): «acho que a tela tá muito cheia pra  ter a parte de ía ali, deveríamos ter uma tela nova e limpa só cum campo de chat pra gerar a receita com IA, por exempo, todo o lado esq do print, vira um chat e todo o lado direito o preview» · fixes S-81
- [REQ-02] A prévia aplica a fonte proposta a uma série de exemplo (vários álbuns): por álbum, a ordem das faixas e o porquê; atualiza a cada proposta da IA · fixes S-81
- [REQ-03] A IA propõe a fonte como dados numa linguagem fechada, nunca como código, conferida por um validador só antes de chegar à prévia (a forma vai à proposta de arquitetura, criticada antes de construir) · fixes S-81
- [REQ-04] No construtor de receitas (F92), «Uma fonte própria, criada com IA» abre esta tela; a fonte salva aparece como fonte do ranking no construtor · fixes S-81

## Observable States
Os do protótipo aprovado, em `docs/specs/info-arch.md` § «Estados · fonte própria com IA (F99)», com o que a construção mudou em § «O que a construção mudou · fonte própria com IA (F99)»; e, na Mistura, `docs/specs/behavior.md` ^blend-own-source-unavailable.

## Out of Scope
Sinais que o app ainda não tem (por exemplo, as reproduções da biblioteca do Apple Music): cada um é uma feature à parte.

## Open Questions
- ~~As três decisões da proposta de arquitetura (§ 9)~~ — decididas pelo MJRP em 2026-11-25 10:07 («Sim, sim, sim para a fonte com IA»): (1) a fonte é dados numa linguagem fechada, não código, com o caminho de hoje para o que não couber; (2) só os sinais que o app já tem (posição no álbum, duração, a nota dele); sinais novos viram features à parte; (3) a primeira fatia é sem tela: a linguagem, o validador, o intérprete e o teste dourado da «equilibrada».
- ~~A nota do dono como sinal (`ownRank`): de quem gera ou de quem criou a fonte?~~ — decidida pelo MJRP em 2026-11-25 10:42 («manter assim»): é o ranking de quem gera; está na ADR-0025 e a prévia do Painel diz isso.
- A lista de sinais da linguagem são os sete que o app já tem (a decisão 2 lida como «nenhum sinal novo»), porque a «equilibrada» precisa dos de aclamados e do Spotify: decisão do agente, revisável.
