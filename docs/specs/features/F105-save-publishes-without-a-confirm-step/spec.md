---
status: In Progress
lane: fast
solution_type: feature
imports: ["[[S-74-grow-and-manage-the-blend-algorithms-from-the-cms]]"]
planned_for: "[[ROADMAP#^REL-41]]"
---
# Feature F105: O Salvar do Painel põe no ar direto, sem o passo de confirmar

## Summary
**A feature:** Em todas as seções do Painel (Textos, Caixa de Álbuns, Receitas da Mistura, Identidade e marca, Ícone e aba, Topo e menu, Texto em arquivo, Funções), o Salvar põe no ar na hora, sem o quadro «… vão ao ar agora» com «Pôr no ar» e «Voltar». Depois, uma mensagem curta confirma: «Salvo e no ar», com o resumo do que mudou.

**Por quê:** Palavras do MJRP (2026-11-30), sobre o quadro de confirmação das receitas: «precisamos remover esse step da UX, Salva deveria ser necessário, no máximo com uma mensagem de confirmacao para publicacao no ar pode ser?»; à pergunta «em todas as seções ou só em Receitas?», «em todas».

**Como saber que funcionou:** Os requisitos do spec se cumprem, no site: Em toda seção do Painel, Salvar publica na hora, sem passo de confirmação; o conflito com outro aparelho e a recusa de um texto inválido continuam parando o salvar. Depois de salvar, a seção mostra «Salvo e no ar» com o resumo do que mudou (o que o quadro de confirmação dizia antes).

## Requirements
- [REQ-01] Em toda seção do Painel, Salvar publica na hora, sem passo de confirmação; o conflito com outro aparelho e a recusa de um texto inválido continuam parando o salvar · fixes S-74
- [REQ-02] Depois de salvar, a seção mostra «Salvo e no ar» com o resumo do que mudou (o que o quadro de confirmação dizia antes) · fixes S-74
