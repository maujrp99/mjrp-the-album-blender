---
type: ux-audit
feature: [UAT-353]
subject: "F80 · reconferência visual independente do conserto da caixa em CSS da página de entrada: o disco vizinho não atravessa mais a capa que sobe (UAT-353), ramo claude/f80-fix-uat-353 em 0c63f93"
date: "2026-12-01 01:53"
moment: delivery
judged: "o site montado do ramo (0c63f93) × o da base d65b241, montados pelo juiz de cópias limpas e servidos em 127.0.0.1 pelo roteiro dele; referência: o «o que deveria acontecer» das issues UAT-353, UAT-352, UAT-351 e UAT-237 e a caixa em 3D da própria página; Chromium, pt-BR; caixa em CSS com `?nogl` (movimento ligado) e com «reduzir movimento», a 1280 × 800 e a 1440 × 900, e o celular a 390; as 14 passagens entre as oito histórias com o movimento segurado em 31 instantes; a caixa em 3D a 1280"
who_judged: separate-agent
verdict: pass
p0: 0
p1: 0
p2: 0
human_decisions: 0
duration_s: 1825
status: closed
---

# Reconferência visual independente · F80 · conserto da caixa em CSS (UAT-353)

**Veredito: passa (pass), 0 P0 · 0 P1 · 0 P2.** No site montado do ramo, nenhum disco passa mais por cima da capa que sobe, em nenhum instante de nenhuma passagem, a 1280 e a 1440. Parada, a caixa é a mesma da base, pixel a pixel. A espera de 90 ms não aparece como travada nos quadros. Nenhum defeito novo.

**Sobre o tempo:** cerca de 1825 s (com duas montagens na fila da máquina e uma segunda rodada de medidas), bem acima do teto da skill. O pedido cobria duas larguras, dois modos, o celular, o movimento inteiro e a caixa em 3D; quem pediu decide se vale como está.

**Como medi:** roteiro próprio (`reports/evidence/F80/recheck-uat353/judge353.mjs`), sem código de quem consertou. Cada disco é pintado de uma cor só dele, o que sobe de magenta e a tábua de azul; a página é fotografada inteira e só com o disco que sobe, e os pixels são contados: quanto da capa que sobe está atrás de um disco **de trás** na fila (o defeito), de um disco da frente (permitido), da tábua. O movimento foi parado de dois jeitos, um conferindo o outro: as transições da página seguradas em instantes exatos, e o relógio de animação do navegador 20 vezes mais lento, com a página fotografada andando.

**Uma correção de método, que vale para as medidas anteriores:** a primeira rodada tirava a sombra dos discos ao pintar (como o roteiro do juiz da UAT-352 e a prova de quem consertou). As cores reais mostravam mais cruzamento do que essa conta: o navegador ordena e corta os planos com a sombra junto. Refiz tudo com a sombra ligada; os números abaixo são dessa rodada. Na base o defeito é maior do que a issue registrou: de 30 a 240 ms (não de 90 a 180), até 58% da capa (não 44%).

## A issue reconferida

| Issue | Era (base d65b241) | Agora (ramo) | Evidência |
|---|---|---|---|
| UAT-353 | Ao chegar em «Álbuns» (vindo de «Criar» ou de «Blend») e em «Inventário» (vindo de «Playlists»), um disco de trás cobre a capa que sobe dos 30 aos 240 ms: até 57,8% da capa a 1280 e 53,0% a 1440 em «Álbuns», 43,9% e 46,9% em «Inventário»; faixa de até 49.642 px | **Consertado.** 0% e 0 px de faixa nos 31 instantes (de 0 a 850 ms) das 14 passagens, a 1280 e a 1440; 0% também em 18 instantes mais finos entre 84 e 160 ms, em volta do fim da espera. Em cores reais, a diferença entre a página e a capa sozinha, descontado o que é disco da frente e tábua, fica em 0,3% ou menos em «Criar» → «Álbuns» a 1280 | `reports/evidence/F80/recheck-uat353/zoom-1280-criar-to-albuns-90-to-240ms.jpg`, `zoom-1280-playlists-to-inventario-90-to-240ms.jpg`, `zoom-1440-criar-to-albuns-90-to-240ms.jpg`, `held-instants-main.txt`, `held-instants-branch.txt`, `held-instants-fine-84-to-160ms-branch.txt` |

Com o relógio lento e a página andando (1280, cerca de 180 fotos por passagem): na base, 58,5% em «Álbuns» e 43,8% em «Inventário»; no ramo, 0 px de faixa e no máximo 1,8% perto dos 91 ms. Esse 1,8% é do método, não da tela: as duas fotos de cada instante saem com cerca de 5 ms de diferença, justo quando a capa arranca; com o movimento segurado nos mesmos instantes dá 0%. `reports/evidence/F80/recheck-uat353/slowed-clock-as-it-runs-main.txt`, `slowed-clock-as-it-runs-branch.txt`

A linha da UAT-353 no `docs/specs/uat.md` recebeu `recheck independente` (issue aberta por agente).

## O que não regrediu

- **Caixa parada (UAT-352, UAT-351, UAT-237), 1280 e 1440, com `?nogl` e com «reduzir movimento»:** todo disco no mesmo lugar, pose e empilhamento da base nas 8 histórias (ao décimo de pixel), e 0 pixel de caixa diferente entre a base e o ramo (de 1,4 milhão pintados por largura). No ramo: a capa erguida tem no máximo 3,5% escondidos (limite 15%; «Inventário» a 1280: 2,4% por disco da frente); 0 px² de disco tombado ao lado ou embaixo da tábua; nenhuma faixa sobre a capa. `reports/evidence/F80/recheck-uat353/settled-main-vs-branch.txt`, `settled-branch.txt`
- **Em movimento:** 0 px² de disco tombado ao lado ou embaixo da tábua em todos os instantes, nos dois lados.
- **«Reduzir movimento»:** nada espera. Dois quadros depois da rolagem o disco puxado já está no lugar final nas 12 histórias que puxam disco (1280 e 1440), com 0 animação rodando; a espera escrita no disco (`90ms, 0s`) vale `0s` para o navegador.
- **Celular a 390** (`?nogl` e «reduzir movimento»): discos e tábua iguais aos da base, 0 pixel de caixa diferente. A caixa do celular não puxa disco nem anima entre as histórias (0 transição nas 14 passagens, na rodada sem sombra), então a espera nunca entra.
- **Caixa em 3D a 1280 (UAT-289):** a cena 3D entra nos dois lados e a pose é a mesma em «Criar», «Blend», «Playlists» e «Inventário». O arquivo montado da cena 3D é igual ao da base, fora o nome do arquivo que ele importa. A UAT-289 é do MJRP: não fechei, só confirmei que este ramo não mexe nela. `reports/evidence/F80/recheck-uat353/pair-3d-1280-criar-blend-playlists-inventario.jpg`
- **Sem rolagem lateral e sem erro de página** em nenhum caso. **Os testes do conserto** (`test/splash/splash.test.js`, 34 testes) passam no ramo, pela fila da máquina.

## A espera de 90 ms lê como travada?

Não, pelos quadros. O caminho da capa que sobe é o mesmo da base, 90 ms depois (o topo dela está nos mesmos pixels aos 105 ms do ramo e aos 15 ms da base) e termina aos 790 ms em vez de 700. Enquanto ela espera, os vizinhos já andam: em «Criar» → «Álbuns» o topo do vizinho sobe 86 px nesses 90 ms; em «Abertura» → «Criar» os dois discos da frente tombam 46 e 56 px. O que se vê é uma ordem (os da frente abrem, o disco sobe), não uma parada. `reports/evidence/F80/recheck-uat353/moving-1280-criar-to-albuns.jpg`, `zoom-1280-abertura-to-criar-0-to-180ms.jpg`

**Limite desta resposta:** julguei por quadros parados e pelos tempos, não vendo a animação correr a 60 quadros por segundo. O olho do MJRP decide.

## Ressalvas para o olho do MJRP (sem issue)

1. **Voltar no meio do movimento:** se a página volta para a história anterior com a troca pela metade, o disco que vinha descendo para no ar por 90 ms antes de subir de novo (na base ele inverte na hora). Medido com o relógio lento, voltando aos 150 ms: o topo fica parado em 188 px dos 163 aos 255 ms. Não vi cruzamento novo nesses casos; num deles o ramo fica melhor que a base. Só acontece com rolagem rápida de vai e volta. `reports/evidence/F80/recheck-uat353/turn-back-mid-move-branch.txt`, `turn-back-mid-move-main.txt`
2. **UAT-354 confirmada, igual nos dois lados:** de «Álbuns» de volta para «Criar», o disco de trás fica na frente da capa que desce dos 90 aos 240 ms, na base e no ramo (pelo olho, nas folhas; não medi em pixels). Não é deste conserto e continua aberta. `reports/evidence/F80/recheck-uat353/zoom-coming-down-1280-albuns-back-to-criar.jpg`
3. Na volta de «Vire o lado» para «Blend» aparece um vão na capa erguida enquanto os dois lados trocam, igual na base e no ramo. Já estava anotado na reconferência da UAT-352.

## O que não foi conferido, e por quê

- **WebKit:** o WebKit do Playwright não desenha 3D em CSS (a caixa sai plana, pela prova de quem consertou), então não serve para este defeito; não rodei. **O Safari de verdade, o Firefox e um Chrome com placa de vídeo real** não foram conferidos: a ordem de desenho dos planos pode variar entre eles.
- **O sensor visual do projeto não rodou**, pelo mesmo motivo da reconferência anterior: a caixa em CSS do protótipo aprovado é de antes do giro em diagonal. A comparação medida foi base × ramo.
- **Inglês**, outras larguras de computador (900 a 1100, 1366, 1920) e uma caixa publicada com outra quantidade de discos. O teste de unidade do conserto cobre 12, 14, 15 e 20 discos num modelo; no navegador só os 14.
- Nada foi publicado, clicado nem digitado. Apple, Spotify e o Firebase de produção ficam barrados pelo roteiro; nenhum pedido a eles chegou a sair.

## Como rodar de novo

`PW=<pasta com node_modules/playwright> DIST=<site montado> SIDE=<main|branch> OUT=<pasta> MODE=<held|slow|reverse|settled|3d> node reports/evidence/F80/recheck-uat353/judge353.mjs`
`GRID=84,88,...` troca os instantes segurados; `NOSHADOW=1` repete a conta sem sombra; `cmp-settled.mjs` e `cmp-crate.mjs` comparam a caixa parada dos dois lados; `sheet353.mjs` monta as folhas.
