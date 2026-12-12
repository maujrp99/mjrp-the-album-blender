# Plan — Feature F95: Os álbuns da página de entrada como curadoria do The Album Blender · Spec: [[spec]]
**Approved**: not a gate (o contrato tem `gates: []`)

## Architecture Approach
Via rápida (o MJRP, 2026-11-23: «tudo em fast lane.»); este plano é o que foi construído (passo retroativo de 2026-12-01). O nome está escolhido («Na caixa do The Album Blender») e o celular é da F96: o deslize da caixa se constrói lá, uma vez. Aqui fica o computador (o selo ou rótulo junto da caixa), as datas ou notas se o MJRP as quiser, e a ligação com o CMS.

O que é sabido (conferido na `main` em 2026-11-23): os álbuns da página de entrada vêm de um arquivo de dados fixo (`public/splash/covers.js`), com um conjunto fictício e um real escolhido no build; a escolha dos álbuns pelo CMS está registrada na F82 (REQ-03 e REQ-11). No protótipo, o selo usa o lugar que a página já tem para o rótulo dos álbuns fictícios, no canto da caixa; os dois nunca aparecem juntos.

## Technical Design
Como foi construído (commits `5813f61`, `188011d`, `937f10f`; publicado com `f435580`):
- **O selo no computador:** `stageTagHtml` em `public/splash/covers.js` escreve «Na caixa do The Album Blender» no lugar do rótulo dos álbuns fictícios, só com o conjunto real; a mesma chave de texto da fileira do celular (`shelf.title`, `public/splash/copy.js`).
- **A caixa publicada:** `public/splash/publishedCrate.js` lê `published/crate` depois de a página carregar, uma leitura REST sem o SDK do Firebase, prazo de 3 s; cada álbum passa por `shared/content/crate.js`, o validador que o Painel também usa; troca os álbuns da caixa e da fileira do celular; o conjunto fixo fica quando nada é publicado ou a leitura falha.
- **O Painel:** a seção «Caixa» (F82 TASK-04), com `shared/data/PublishedCrateRepository.js` (o valor anterior em `cmsWork/save_crate`) e a regra `validCrateRecord` em `firestore.rules`, provada no emulador.

## Dependencies
F80 (a página de entrada, onde a indicação aparece); F96 (o celular: o deslize da caixa); F82 REQ-03 e REQ-11 (a escolha dos álbuns no CMS), se a resposta for esperar o CMS; F81 (o site em mais de uma língua), para o texto do nome.

## Documents Consulted
`public/splash/covers.js` e `public/splash.html` (`main`, só leitura); `docs/specs/features/F80-splash-page-for-album-lovers/spec.md`; `docs/specs/features/F82-admin-with-the-cms-kit/spec.md` (REQ-03, REQ-11); `docs/specs/features/F96-entry-page-in-swipes-on-the-phone/spec.md`; S-62; `docs/wiki/harness/pdlc-loops.md` (a via rápida); no ramo `wip/f95-blender-curation-prototype`: `design/proposals/f95-blender-curation/proposal.md`.

Declaração dos documentos (passo retroativo, 2026-12-01):
- `info-arch.md` — atualizado: `^f95-crate-seal`, `^f95-published-crate` e o protótipo aprovado (com a F96)
- `design-system.md` — atualizado: o selo da curadoria (§ Página de entrada no celular (F96) e a curadoria (F95))
- `behavior.md` — atualizado: `^entry-published-crate` (a leitura da caixa publicada)
- `data-model.md` — atualizado: § Crate (`published/crate`)
- `arch.md` — sem mudança (a página segue sem o SDK do Firebase; a leitura pública já é a da ADR-0024)
- `tech-stack.md` — sem mudança
- `constitution.md` — sem mudança
- `wiki` — sem mudança

## Risks & Considerations
- Um nome com prazo («da semana») é uma promessa: o nome escolhido não promete; uma data na caixa («desde tal dia») volta a prometer, e envelhece mal se ninguém troca.
- O que a S-62 garante não pode quebrar: leitura sem script, «reduzir movimento», o crédito das capas reais.
- O padrão do build são as capas fictícias; a indicação só faz sentido com álbuns reais (S-62: capa real só com a palavra do MJRP).
- Duas features mexem na mesma caixa (esta e a F96): quem constrói primeiro define a peça, e a outra a reaproveita.

## Test plan
> Derivado dos REQ e dos `verified_by` do `spec.md`, escrito no conform de 2026-12-12 14:40; só reúne os testes que já existem, nenhum caso novo.

| REQ | Caso de teste | Critério / estado | Camada | Automatizado? |
|---|---|---|---|---|
| REQ-01 | sem teste declarado no `verified_by` do spec (a verificação é a prova no navegador ou a revisão, ver `tasks.md`) | — | — | não |
| REQ-02 | sem teste declarado no `verified_by` do spec (a verificação é a prova no navegador ou a revisão, ver `tasks.md`) | — | — | não |
| REQ-03 | sem teste declarado no `verified_by` do spec (a verificação é a prova no navegador ou a revisão, ver `tasks.md`) | — | — | não |
| REQ-04 | sem teste declarado no `verified_by` do spec (a verificação é a prova no navegador ou a revisão, ver `tasks.md`) | — | — | não |
