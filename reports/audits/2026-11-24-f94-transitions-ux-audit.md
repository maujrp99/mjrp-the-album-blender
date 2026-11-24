---
type: ux-audit
subject: "F94 · transições entre as telas, protótipo v1 e comparador (Referência + A · Consolidar, B · Elevar, C · Transformar)"
project: MJRP_AlbumsBalancedPlaylists_v0
moment: discovery
judged: "2026-11-24 19:28"
who_judged: change-of-hat
verdict: passes
p0: 0
p1: 0
p2: 1
human_decisions: 0
status: closed
---

# UX audit — F94, transições entre as telas · 2026-11-24 19:28

> Momento: Discovery · Gênero: fluxo (navegação e interação)
> Objeto: `design/proposals/f94-transitions/prototype-v1.html` e `compare.html`, rodados num navegador real (Chromium do painel) · Viewports: 1280×800 e 390×844, normal, 5× mais lento e «reduzir movimento» · Cânone: `docs/wiki/harness/design-canon.md`
> Quem julgou: mesmo agente, troca de chapéu declarada

## Veredito
Passa (P0: 0). Pode ir ao MJRP para escolher uma das maneiras; a aprovação é dele. A primeira passada achou um P1 e um P2, consertados na mesma rodada; a nova passada rodou só os checks deles.

## Achados
| # | ID | Sev | Âncora | Evidência | Check de aceite (S/N) | Esforço/Impacto | Antes → Depois | Skill dona |
|---|---|---|---|---|---|---|---|---|
| 1 | MP-01 | P1 · **consertado** | `prototype-v1.html` SPEC; `compare.html` VERSIONS | as três maneiras estavam num eixo nomeado («quanto movimento») mas sem o nome por intenção nem a régua toca / preserva / arrisca | Cada maneira se chama Consolidar, Elevar ou Transformar e tem a régua? **S** (rechecado) | baixo / médio | «A · Só esmaecer» → «A · Consolidar: só esmaecer», com a régua no protótipo e em «Como se move» | mjrp-designing-ui |
| 2 | IN-06 | P2 · **consertado** | cenários do protótipo | o REQ-04 cita o aviso de versão nova; o protótipo só mostrava «Sem conexão» | Existe o caso «Versão nova publicada», com o texto de hoje entrando na família da maneira? **S** (rechecado) | baixo / baixo | sem o caso → caso «Versão nova publicada: Álbuns → Mistura» | mjrp-designing-ui |
| 3 | versions-and-previews § «It opens light» | P2 · aceito com razão | `compare.html` draw() | as quatro colunas montam ao abrir (o contrato pede uma ou duas vivas) | O comparador diz por que monta as quatro? **S** (info-arch, Decisões do agente) | — | mantido: o movimento só se compara com as quatro tocando juntas; são quatro, não dezenas | mjrp-designing-ui |

## O que está bom, manter
- Um eixo só, com a tela de hoje como «Referência» ao lado e as quatro colunas tocando juntas; durações e curvas declaradas, com o diagrama numerado por etapa.
- A espera usa uma marca da casa (o equalizador em movimento = esperando) mais o texto «Carregando…» (AH-02: o movimento não é o único sinal; com «reduzir movimento» o texto fica).
- Nenhuma animação prende a tela: um toque novo ou uma falha encerram a animação em curso (conferido: dois toques seguidos terminam no Acervo, opacidade 1, uma tela só; «Tentar de novo» volta à tela).
- «Reduzir movimento» conferido: zero animações rodando, esqueleto presente.
- As telas reproduzem as de hoje (menu F88, barra de baixo com ícones, títulos e textos dos dicionários); «álbuns», nunca «discos»; «The Album Blender» por extenso.
- Foco visível âmbar, alvos de 44 px, diálogos com `aria-modal`, Esc fecha, o leitor de tela ouve a tela nova.

## Próximos checks (Discovery)
1. Depois da escolha do MJRP: a maneira escolhida no celular de verdade (iPhone), somada ao gesto de voltar do Safari (lacuna no info-arch).
2. Na construção: a reserva sem transições de vista (C cai na A) e o `prefers-reduced-motion` do sistema.

## Fora do cânone (candidatos)
- Nenhum ID cobre movimento de navegação (duração, curva, continuidade). Fontes: Material Design (*fade through*, destinos do mesmo nível) e Chrome for Developers (View Transitions); usadas como referência no info-arch. Candidato não aberto: uma regra só se repetir em outro projeto.
