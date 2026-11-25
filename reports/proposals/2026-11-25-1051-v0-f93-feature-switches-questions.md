---
format: proposal-batch@1
batch: 2026-11-25-1051-v0-f93-feature-switches-questions
title: Album Blender V0 · Interruptores de funções (F93) — duas perguntas
asked_at: 2026-11-25 10:51
question: O que você decide para os interruptores de funções?
effect: o agente do V0 aplica cada resposta na F93 (spec, NFR-03, tarefas) antes de construí-la; a F93 vem depois da fonte com IA (F99) e do admin com identidade (F100)
---
### D-01 · Uma função desligada não deixa rastro
Pergunta: Você aceita a regra de que uma função desligada pelo interruptor some de todas as telas e o código dela nem é carregado?
Contexto: Você perguntou em 2026-11-22 se a ideia de tirar funções de produção facilmente pedia componentização e modularização. Eu respondi que sim e escrevi essa resposta como uma regra para todas as funções com interruptor: desligada, ela não mostra botão, aviso nem espaço vazio, e o código dela não chega ao navegador. Ganho: desligar é limpo e seguro, e um teste prova. Custo: cada função com interruptor precisa viver num módulo próprio, atrás de uma porta única; o Discogs, por exemplo, precisa ser separado do resto do inventário (cerca de 8 arquivos).
Base: forte — é a resposta à sua pergunta; a proposta de arquitetura da F82 e a crítica dela já a usam
- a) Sim, a regra vale para todas as funções com interruptor (Recomendado)
- b) Sim, mas só esconder da tela; carregar o código pode
- c) Não; cada função decide
→ respondida em 2026-11-25 11:30
  - a
→ aplicada em 2026-11-25 11:32: o NFR-03 deixa de ser proposta do agente e vale para todas as funções com interruptor (texto do NFR-03 e tarefa da F93); a fatia 2 da F93 segue com ele

### D-02 · Ligar o valor do Discogs no console
Pergunta: Quando você quer ligar a chave dos valores do Discogs no console do Firebase?
Contexto: Os valores e onde comprar CDs, do Discogs, ficam atrás de duas travas: uma chave no conteúdo publicado e uma variável no servidor. Só você mexe no console e no servidor; eu não gravo lá. Ligar antes de o interruptor existir não muda nada na tela. Ganho de esperar: você liga uma vez só, com o passo a passo e o interruptor já no Painel.
Base: média — a ordem depende da construção da F93
- a) Depois que a F93 estiver no ar; você me manda o passo a passo nessa hora (Recomendado)
- b) Agora, pelo console: criar a chave `discogsValues` no documento de conteúdo e conferir a variável `DISCOGS_VALUES` no serviço
→ respondida em 2026-11-25 11:30
  - a
→ aplicada em 2026-11-25 11:32: a chave do Discogs fica para depois que a F93 estiver no ar; o agente manda o passo a passo nessa hora (tarefa da F93)
