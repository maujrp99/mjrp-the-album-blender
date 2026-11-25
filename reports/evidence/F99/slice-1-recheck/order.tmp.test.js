import { it } from 'vitest'
import fs from 'node:fs'
import { createRankingStrategy } from '/ROOT/public/js/ranking/index.js'
import { BALANCED_GOLDEN_SAMPLE, ownAlbums } from '/SAMPLE'
it('dump', () => {
  const s = createRankingStrategy('balanced')
  const out = [...BALANCED_GOLDEN_SAMPLE, ...ownAlbums].map(a => [a.id, s.rank(a).map(t => `${t.origIndex ?? ''}|${t.id ?? ''}|${t.title}|${t._rank}`)])
  fs.writeFileSync('/OUT', JSON.stringify(out))
})
