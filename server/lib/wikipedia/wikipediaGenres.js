/**
 * wikipediaGenres - the genres the English Wikipedia gives an album, from the «Genre» of its infobox (F124).
 *
 * Two kinds of request to the MediaWiki API of en.wikipedia.org, no key:
 *   1. a search for «<title> <artist> album», the first few pages;
 *   2. the first section of a page (where the infobox is), for at most MAX_PAGES of them.
 * A page counts only when it is an «Infobox album» whose artist and title the identity rule accepts
 * (shared/albumIdentity.js, the same rule as Discogs and Apple Music). Its genres are the names of the
 * «genre» field, in the order written, without references, comments and list templates.
 *
 *   askGenres(album) → { outcome: 'found', genres: string[], page: string } | { outcome: 'not_found' }
 *   throws UpstreamError when Wikipedia does not answer (lib/outcome.js)
 */
const axios = require('axios')
const { upstreamErrorFrom, UpstreamError } = require('../outcome')
const { createPoliteQueue, PaceError } = require('../politeQueue')
const { loadAlbumIdentity } = require('../albumIdentity')
const { version: SERVER_VERSION } = require('../../package.json')

const API = 'https://en.wikipedia.org/w/api.php'
/** Wikimedia asks every client for a name that says what it is. */
const USER_AGENT = `AlbumBlender/${SERVER_VERSION} (album genres; +https://mjrp-playlist-generator.web.app)`
const SEARCH_LIMIT = 5
const MAX_PAGES = 3
const REQUEST_MS = 6000
const NAME = 'Wikipedia'

/**
 * The pace with Wikipedia, per instance of the server: one request at a time, a fifth of a second between two. Wikimedia sets no
 * fixed limit for reading its API one request after the other, but refuses a client that asks too fast («too many requests», 429).
 * Decided by the agent on 2026-12-20.
 */
const WIKIPEDIA_PACE = Object.freeze({
  concurrency: 1,
  minIntervalMs: 200,
  backoff: Object.freeze({ baseMs: 30000, factor: 2, maxMs: 120000 }),
  maxAttempts: 1, // a refusal sends the album to the next catalogue; it is not asked again here
  maxRetryAfterMs: 5 * 60 * 1000
})

/** Wikipedia said «too many requests»: a 429, or a page of text where the API's JSON should be. */
const busyOfWikipedia = (err) => (err && err.response && err.response.status === 429 ? { retryAfterMs: null } : null)

/** The queue of the running server: one for every request to Wikipedia of this instance. */
const wikipediaPace = createPoliteQueue({ ...WIKIPEDIA_PACE, busyOf: busyOfWikipedia })

/** The template call that starts at `from` (at its «{{»), up to its matching «}}»; the rest of the text when it is not closed. */
function templateAt (text, from) {
  let depth = 0
  for (let i = from; i < text.length - 1; i++) {
    const two = text.slice(i, i + 2)
    if (two === '{{') { depth++; i++ } else if (two === '}}') { depth--; i++; if (depth === 0) return text.slice(from, i + 1) }
  }
  return text.slice(from)
}

/** The parts of a template's body, split at the «|» of its own level (not inside a nested template or link). */
function partsOf (body) {
  const parts = []
  let depth = 0
  let part = ''
  for (let i = 0; i < body.length; i++) {
    const two = body.slice(i, i + 2)
    const opens = two === '{{' || two === '[['
    const closes = (two === '}}' || two === ']]') && depth > 0
    if (opens || closes) { depth += opens ? 1 : -1; part += two; i++; continue }
    if (body[i] === '|' && depth === 0) { parts.push(part); part = '' } else part += body[i]
  }
  parts.push(part)
  return parts
}

/** The fields of a template call: { name: value } in lower case names. */
function fieldsOf (template) {
  const fields = {}
  for (const one of partsOf(template.slice(2, -2)).slice(1)) {
    const at = one.indexOf('=')
    if (at > 0) fields[one.slice(0, at).trim().toLowerCase()] = one.slice(at + 1).trim()
  }
  return fields
}

/** The infobox of an album in the wikitext of a page, as its fields; null when the page has none. */
function albumInfobox (wikitext) {
  const at = String(wikitext || '').search(/\{\{\s*infobox album/i)
  return at < 0 ? null : fieldsOf(templateAt(wikitext, at))
}

/** A field as plain text: links as their words, no references, comments or markup. */
function plain (value) {
  return String(value || '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<ref[^>]*\/>/gi, '')
    .replace(/<ref[\s\S]*?<\/ref>/gi, '')
    .replace(/\{\{\s*(?:nowrap|nobr)\s*\|([^{}]*)\}\}/gi, '$1')
    .replace(/\{\{\s*(?:hlist|flatlist|flat list|ubl|unbulleted list|plainlist|plain list|bulleted list|cslist)\s*\|?/gi, '')
    .replace(/\{\{[^{}]*\}\}/g, '')
    .replace(/\}\}/g, '')
    .replace(/\[\[(?:[^|\]]*\|)?([^\]]*)\]\]/g, '$1')
    .replace(/'''?/g, '')
    .replace(/<br\s*\/?>/gi, ',')
    .replace(/<[^>]+>/g, '')
}

/**
 * The genres of the «genre» field, in the order written: one name for each item of the list.
 * @param {string} value - the field as written in the wikitext
 * @returns {string[]}
 */
function genresOfField (value) {
  const names = plain(value).split(/[,\n*|·•;]/).map(name => name.replace(/\s+/g, ' ').trim()).filter(name => name && name.length <= 60)
  const seen = new Set()
  return names.filter(name => { const k = name.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true })
    .map(name => name.charAt(0).toUpperCase() + name.slice(1))
}

/** The title of a page without its «(album)», «(Fiona Apple album)», as the album's own title. */
const albumTitleOf = (page) => String(page).replace(/\s*\([^)]*\balbum\)\s*$/i, '').trim()

const SEARCH_WORDS = 8
const fold = (text) => String(text).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim()

/**
 * The title to compare with the one asked: Wikipedia names an album with a very long title by its start and «...» (Fiona Apple,
 * «When the Pawn...»); when the title asked starts with those words, the page is under the title asked.
 */
function titleToCompare (title, asked) {
  const stem = String(title).match(/^(.*?)(?:\.\.\.|…)\s*$/)
  return stem && fold(stem[1]) && fold(asked).startsWith(fold(stem[1])) ? asked : title
}

/** What is searched: the start of the title (a title of a hundred words finds nothing), the artist and «album». */
const searchOf = (album) => `${album.title.split(/\s+/).slice(0, SEARCH_WORDS).join(' ')} ${album.artist} album`

/**
 * @param {Object} [deps]
 * @param {Function} [deps.get] - axios.get
 * @param {Function} [deps.loadIdentity]
 */
function createWikipediaGenres ({ get = axios.get, loadIdentity = loadAlbumIdentity, pace = wikipediaPace } = {}) {
  async function once (params, deadlineAt) {
    const left = Number.isFinite(deadlineAt) ? deadlineAt - Date.now() : REQUEST_MS
    if (left <= 0) throw new UpstreamError('upstream_timeout', `${NAME}: no time left`)
    const answer = await get(API, {
      params: { format: 'json', formatversion: 2, ...params },
      headers: { 'User-Agent': USER_AGENT, 'Api-User-Agent': USER_AGENT },
      timeout: Math.min(REQUEST_MS, left)
    })
    if (!answer.data || typeof answer.data !== 'object') throw new UpstreamError('upstream_busy', `${NAME}: no JSON in the answer`)
    return answer.data
  }

  async function ask (params, deadlineAt) {
    try {
      return await pace.run(() => once(params, deadlineAt), { deadlineAt })
    } catch (err) {
      if (err instanceof PaceError) throw new UpstreamError(err.reason === 'busy' ? 'upstream_busy' : 'upstream_timeout', `${NAME}: ${err.message}`, { retryAfterMs: err.retryAfterMs })
      throw upstreamErrorFrom(err, NAME)
    }
  }

  async function pagesFor (album, deadlineAt) {
    const data = await ask({ action: 'query', list: 'search', srsearch: searchOf(album), srlimit: SEARCH_LIMIT, srprop: '' }, deadlineAt)
    return (data.query?.search || []).map(hit => hit.title).filter(Boolean)
  }

  async function infoboxOf (page, deadlineAt) {
    const data = await ask({ action: 'parse', page, prop: 'wikitext', section: 0, redirects: 1 }, deadlineAt)
    const wikitext = data.parse?.wikitext
    return albumInfobox(typeof wikitext === 'string' ? wikitext : wikitext?.['*'])
  }

  /**
   * @param {{ artist: string, title: string, year?: number|string }} album
   * @param {{ deadlineAt?: number }} [options]
   */
  async function askGenres (album, { deadlineAt = Infinity } = {}) {
    const identity = await loadIdentity()
    const pages = await pagesFor(album, deadlineAt)
    const candidates = []
    for (const page of pages) {
      // the search names more pages than are worth reading: only those the identity rule could accept by their title
      if (candidates.length >= MAX_PAGES) break
      const quick = identity.pickAlbum(album, [page], () => [{ artist: album.artist, title: titleToCompare(albumTitleOf(page), album.title), year: '' }])
      if (!quick.found) continue
      const box = await infoboxOf(page, deadlineAt)
      if (box) candidates.push({ page, box })
    }
    const picked = identity.pickAlbum(album, candidates, ({ page, box }) => [{
      artist: plain(box.artist).trim(), title: titleToCompare(plain(box.name).trim() || albumTitleOf(page), album.title), year: (plain(box.released).match(/\b(19|20)\d\d\b/) || [''])[0]
    }])
    const genres = picked.found ? genresOfField(picked.candidate.box.genre) : []
    return genres.length > 0 ? { outcome: 'found', genres, page: picked.candidate.page } : { outcome: 'not_found' }
  }

  return { name: NAME, askGenres }
}

module.exports = { createWikipediaGenres, albumInfobox, genresOfField, plain, WIKIPEDIA_PACE }
