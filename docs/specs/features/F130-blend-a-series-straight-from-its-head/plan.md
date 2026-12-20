# Plan — Feature F130 · Spec: [[spec]]

**Approved**: via rápida — o MJRP julga a tela.

## Architecture Approach
O desenho do liquidificador entra em `utils/iconShapes.js` como dado (o mesmo caminho dos outros ícones Lucide). `SeriesGroups` ganha a ação opcional `blend`, que `Albums.tsx` liga a `navigate('/blend?seriesId=…')`; a folha do celular (`PhoneSheets.tsx`) ganha `onBlend`. Na Mistura, `BlendVisit.start` marca `toRecipe` quando acha a série do endereço, e o `useToRecipe` de `Blend.tsx` rola a janela até a seção da receita uma vez, lendo a página (sem mudar a marcação).

## Dependencies
Nenhuma nova (o desenho foi copiado do `lucide-static` 1.94.0).

## Documents Consulted
`docs/specs/behavior.md` § Álbuns e § Mistura; `test/screens/albums/Albums.sameAsBefore.test.tsx` (a forma canônica `canonFold`).

## Risks & Considerations
- As provas de paridade F83: a folha da série ganhou uma linha (tirada na forma canônica; o cenário passa a tocar «Edit» pela posição dele) e a Mistura não mudou de marcação.

## Test plan
| REQ | Caso | Teste |
|---|---|---|
| REQ-01 | o ícone desenha os seis caminhos do Lucide | `test/ui/Icon.test.tsx` |
| REQ-02 | o botão em cada cabeça, primeiro, chama `blend(id)`; sem a ação, não aparece; a folha do celular | `test/screens/albums/SeriesGroups.fold.test.tsx`, `test/screens/albums/Albums.sameAsBefore.test.tsx`; no navegador, `reports/evidence/F130/blend-series-proof.mjs` |
| REQ-03 | a série no endereço rola uma vez até a receita; sem série, não rola | `test/screens/blend/Blend.fromSeries.test.tsx`; no navegador, o topo da seção a 88 px |
