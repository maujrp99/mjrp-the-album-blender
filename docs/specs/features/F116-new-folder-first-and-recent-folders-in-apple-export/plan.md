# Plan — Feature F116 · Spec: [[spec]]

**Approved**: via rápida; fechada a pedido do MJRP em 2026-12-26 («Pode por favor atualizar tudo e fechar»), depois do merge na main.

Via rápida, mudança pequena, só no passo da pasta do Apple Music.

## Architecture Approach
Modelo (`models/appleFolderChoice.js`) e tela (`ui/AppleFolderStep.tsx`); nenhum serviço, store ou dado do servidor muda.

## Technical Design
- `readRecent` / `rememberRecent`: a lista de nomes recentes no `localStorage` (`mjrp_apple_music_folder_recent`, no máximo 8, a última primeiro, sem repetir ignorando caixa), com try/catch como a escolha por série.
- `orderFolders({ folders, seriesName, recent })`: tira a pasta da série e separa as recentes que a biblioteca ainda tem, na ordem de uso, do resto, na ordem da biblioteca.
- `AppleFolderStep`: a linha «New folder» sobe para o topo; `exportNow` chama `rememberRecent` quando há pasta.

## Dependencies
Nenhuma nova.

## Documents Consulted
`docs/specs/behavior.md` § `^playlists-apple-folder`; spec da F90.

O passo retroativo, declarado em 2026-12-26:

- `docs/specs/constitution.md`: sem mudança.
- `docs/specs/behavior.md`: atualizado.
- `docs/specs/info-arch.md`: atualizado (em 2026-12-26).
- `docs/specs/arch.md`: sem mudança.
- `docs/specs/data-model.md`: atualizado.
- `docs/specs/tech-stack.md`: sem mudança.
- `docs/specs/design-system.md`: sem mudança.
- `docs/wiki/` (a wiki do projeto): sem mudança.

## Risks & Considerations
- As provas de paridade com a janela antiga (`exportWindowFromMain.json`, `playlistsFromMain.json`) mudam nas páginas que mostram a lista: a única diferença é a linha «New folder» no topo do radiogroup (18 e 2 páginas), anotada no cabeçalho de cada teste.
- O foco por teclado segue a ordem do DOM: Tab entra pela primeira linha («New folder»); a escolhida continua a da série.
