// Old reader (merge-base) x new reader (branch): same inputs, same switches values/source; only the new fields are extra.
const A = await import('/private/tmp/claude-501/base-7e1d7b5/public/js/services/content/publishedContentReader.js')
const B = await import(process.cwd() + '/public/js/services/content/publishedContentReader.js')
const mem = (init = {}) => { const m = { ...init }; return { getItem: k => m[k] ?? null, setItem: (k, v) => { m[k] = v }, removeItem: k => { delete m[k] }, _m: m } }
const cases = {
  published_mixed: { readSite: async () => ({ exists: true, data: { switches: { a: true, b: false } } }) },
  not_found: { readSite: async () => ({ exists: false }) },
  throws: { readSite: async () => { throw new Error('offline') } },
  bad_doc: { readSite: async () => ({ exists: true, data: { switches: 'x' } }) },
  hangs: { readSite: () => new Promise(() => {}) },
}
const out = {}
for (const [name, site] of Object.entries(cases)) for (const withCopy of [false, true]) {
  const row = {}
  for (const [tag, M] of [['old', A], ['new', B]]) {
    const storage = mem(withCopy ? { } : {})
    const repository = { ...site, readDocs: async () => ({ exists: false }), readText: async () => ({ exists: false }), read: async () => ({ exists: false }) }
    const deps = { repository, storage, english: {}, getLanguage: () => 'pt', now: () => 1000, deadlineMs: 50, setTimeout, clearTimeout }
    const r = M.createPublishedContentReader(deps)
    if (withCopy) storage.setItem && Object.keys(storage._m).length === 0 && null
    try { await Promise.race([r.start?.(), new Promise(res => setTimeout(res, 400))]) } catch (e) { row[tag] = 'start threw ' + e.message; continue }
    const s = r.switches(); row[tag] = { values: s.values, source: s.source, extra: tag === 'new' ? { reason: s.reason, rejected: s.rejected } : undefined }
  }
  out[name + (withCopy ? '+copy' : '')] = { same: JSON.stringify(row.old?.values) === JSON.stringify(row.new?.values) && row.old?.source === row.new?.source, ...row }
}
console.log(JSON.stringify(out, null, 1))
