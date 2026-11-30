---
status: Draft
lane: standard
solution_type: feature
imports: ["[[S-74-grow-and-manage-the-blend-algorithms-from-the-cms]]"]
planned_for: "[[ROADMAP#^REL-41]]"
---
# Feature F106: Ingredientes e temperos — a receita dividida entre a base e os ajustes

## Summary
**A feature:** As seis perguntas de uma receita se dividem pela regra «base e ajuste». **Ingredientes**, a base que toda receita precisa: qual fonte de ranqueamento, qual prioridade (topo ou fim: as melhores ou as piores, as mais ou as menos populares, as mais ou as pior avaliadas), quantas faixas pular e quantas selecionar. **Temperos**, os ajustes opcionais, que começam em «qualquer»: a duração das faixas, o agrupamento, a estrutura da playlist e a duração total. A divisão vale na tela de Mistura (o que a pessoa ajusta), em «Configurar» e no construtor de blocos, e a regra está escrita em negrito no cabeçalho da seção Receitas da Mistura do Painel. Os textos de cada pergunta seguem a fonte e a prioridade da receita (numa receita do fim, «as menos ouvidas», nunca «Top»), e o valor de partida segue o bloco.

**Por quê:** Palavras do MJRP (2026-11-30): as seis perguntas («Qual fonte de ranqueamento utilizar? Qual prioridade utilizar, Top or Bottom? … Quantas faixas pular? Quantas faixas selecionar? Qual duração das faixas selecionar? Qual o agrupamento utilizar»); «Os blocos de hoje deve prover ao admin e usuário responder essas perguntas, esses são os ingredientes/temperos da playlist … podemos fazer uma analogia e separar entre ingredientes e temperos?»; «duração das faixas pra mim poderia ser tempero?»; «gosto da regra "«base e ajuste»:" e ela deveria estar escrita em negrito no Header da seção Receitas da mistura». E, antes, sobre a receita «As menos ouvidas»: «o texto nao deveria ser top nem Escolha quantas das melhores faixas pegar de cada álbum».

## Requirements
- [REQ-01] O cabeçalho da seção Receitas da Mistura traz, em negrito, a regra «base e ajuste»: o que são ingredientes e o que são temperos · fixes S-74
- [REQ-02] A tela de Mistura, «Configurar» e o construtor de blocos agrupam as perguntas em Ingredientes (fonte, prioridade, pular, selecionar) e Temperos (duração das faixas, agrupamento, estrutura, duração total) · fixes S-74
- [REQ-03] O texto de cada pergunta segue a fonte e a prioridade da receita (as mais ou as menos populares, as mais ou as pior avaliadas, as do seu ranking), sem «Top» numa receita do fim; o valor de partida de um ingrediente segue o bloco da receita · fixes S-74

## Notas da rodada de protótipo (2026-11-30)
Protótipo e comparador em `design/proposals/f106-ingredients-and-seasonings/` (`compare.html`); a descrição está em `docs/specs/info-arch.md` § Ingredientes e temperos, a regra «base e ajuste» (F106). Duas instruções do MJRP no meio da rodada mudam o que os requisitos pedem; ficam aqui com as palavras dele, para a escrita dos requisitos:
- **Dois passos na tela de Mistura.** «ingredientes e temperos deveriam estar separados na tela do blend, não devem ser o mesmo passo». O protótipo desenha Ingredientes no passo 3, Temperos num passo novo, o 4, e «Misture!» no 5 (REQ-02).
- **Os rótulos das seis perguntas são as palavras dele**, sem mudar: «Qual fonte de ranqueamento utilizar?» · «Qual prioridade utilizar, Top or Bottom? (melhores ou piores, mais populares ou menos populares, mais bem avaliadas ou pior avaliadas.)» · «Quantas faixas pular?» · «Quantas faixas selecionar?» · «Qual duração das faixas selecionar? Qualquer, curtas ou longas» · «Qual o agrupamento utilizar». A tela de Mistura e «Configurar» mantêm a pergunta e põem embaixo a linha da receita («Quantas das menos ouvidas por álbum»), que é o que o REQ-03 pede.
