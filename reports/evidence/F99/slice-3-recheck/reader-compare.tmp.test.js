import { it, expect } from 'vitest'
import * as A from '/ROOT/public/js/services/content/oldReader.tmp.js'
import * as B from '/ROOT/public/js/services/content/publishedContentReader.js'
const mem = () => { const m = {}; return { getItem: k => m[k] ?? null, setItem: (k, v) => { m[k] = v }, removeItem: k => { delete m[k] } } }
const missing = async () => ({ exists: false })
const cases = {
  published_mixed: async () => ({ exists: true, data: { switches: { a: true, b: false } } }),
  not_found: missing,
  throws: async () => { throw new Error('offline') },
  bad_doc: async () => ({ exists: true, data: { switches: 'x' } }),
}
const seedCopy = s => s.setItem('mjrp.cms.site', JSON.stringify({ at: Date.now(), switches: { a: true, b: false } }))
it('same values and source in every case', async () => {
  const out = {}
  for (const [name, readSite] of Object.entries(cases)) for (const withCopy of [false, true]) {
    const row = {}
    for (const [tag, M] of [['old', A], ['new', B]]) {
      const storage = mem(); if (withCopy) seedCopy(storage)
      const r = M.createPublishedContentReader({ repository: { readSite, readTexts: missing }, storage, english: {}, getLocale: () => 'pt', onLocaleChange: () => () => {}, applyTexts: () => {} })
      const copyOnly = r.switches() // before start
      await r.start().done
      const s = r.switches(); const st = r.state('pt')
      row[tag] = { before: { values: copyOnly.values, source: copyOnly.source }, values: s.values, source: s.source, textState: { source: st.source, reason: st.reason }, ...(tag === 'new' ? { newFields: { reason: s.reason, rejected: s.rejected } } : {}) }
    }
    const same = JSON.stringify(row.old.values) === JSON.stringify(row.new.values) && row.old.source === row.new.source && JSON.stringify(row.old.textState) === JSON.stringify(row.new.textState) && JSON.stringify(row.old.before) === JSON.stringify(row.new.before)
    out[name + (withCopy ? ' +copy' : '')] = { same, ...row }
    expect(same, name + withCopy).toBe(true)
  }
  console.log('RESULT ' + JSON.stringify(out))
})
