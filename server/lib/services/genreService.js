/**
 * genreService - the genres of an album for the inventory (F111; Wikipedia first since F124), as a typed result of lib/outcome.js.
 *
 * Wikipedia first (F124: the «Genre» of the album's infobox, the names the MJRP's map of genres is written in); when Wikipedia has no
 * such album, or does not answer, Discogs (genres and styles, two levels: Rock / Prog Rock), by the same identity rule as the
 * value of the CD; Apple Music when Discogs does not find the album, is switched off for who asks,
 * or fails (one genre, broad: Rock, Alternative). The answer says which one it came from:
 *
 *   found      `data` is { genres: string[], styles: string[], source: 'reference' | 'first' | 'second', catalog, reference }
 *              where `source` is 'reference' for Wikipedia, 'first' for Discogs and 'second' for Apple Music (the app's code names
 *              none: F93), and `reference` says what happened at Wikipedia: 'found' | 'not_found' | 'failed'
 *              where `catalog` says what happened at Discogs, the first catalogue: 'found' | 'not_found' | 'off' | 'failed' | 'not_asked'
 *   not_found  none found the album; `data` is { catalog, reference }
 *   failure    invalid_request; or, when Discogs failed and Apple Music could not answer either, the
 *              failure of Discogs (upstream_busy with its wait, upstream_timeout, ...)
 *
 * Unlike a price, a genre is catalogue data: the app keeps it in the item. Nothing is kept here.
 */
const { success, failure, UpstreamError } = require('../outcome')
const { createBudget } = require('../timeBudget')
const { loadAlbumIdentity } = require('../albumIdentity')

/** One album request: up to two requests to Discogs, one a second, then Apple Music. */
const GENRE_BUDGET_MS = 20000
/** Wikipedia's part: a search and up to three pages, a fifth of a second apart. */
const REFERENCE_BUDGET_MS = 8000
const REFERENCE = 'reference'
const MAX_TEXT = 300
const APPLE_STOREFRONT = 'us'
/** The sources of an answer: Discogs, the first catalogue asked; Apple Music, the second. */
const FIRST = 'first'
const SECOND = 'second'
const APPLE_SEARCH_LIMIT = 10
/** Apple Music adds «Music» to every album: it says nothing of the album. */
const NOT_A_GENRE = new Set(['music'])

const isText = (value) => typeof value === 'string' && value.trim().length > 0 && value.length <= MAX_TEXT
const isReleaseId = (value) => Number.isInteger(value) && value > 0
const isAppleId = (value) => typeof value === 'string' && /^\d{1,20}$/.test(value)

const given = (value) => value !== undefined && value !== null
const isYear = (value) => typeof value === 'number' || typeof value === 'string'

/** The optional fields the app may send, each kept only when it is usable. */
function extrasOf (body) {
  const appleId = given(body.appleMusicId) ? String(body.appleMusicId) : null
  return {
    ...(isYear(body.year) && { year: body.year }),
    ...(isReleaseId(body.releaseId) && { releaseId: body.releaseId }),
    ...(appleId && isAppleId(appleId) && { appleMusicId: appleId })
  }
}

/** What the app sent; null when it is unusable. */
function albumOf (body) {
  if (!body || !isText(body.artist) || !isText(body.title)) return null
  if (given(body.releaseId) && !isReleaseId(body.releaseId)) return null
  return { artist: body.artist.trim(), title: body.title.trim(), ...extrasOf(body) }
}

/**
 * The genres Apple Music gives an album, without «Music», in the order given.
 * @param {string[]} genreNames - the album's `attributes.genreNames`
 * @returns {string[]}
 */
function appleGenresOf (genreNames) {
  const names = (Array.isArray(genreNames) ? genreNames : []).filter(name => typeof name === 'string').map(name => name.trim())
  return [...new Set(names.filter(name => name && !NOT_A_GENRE.has(name.toLowerCase())))]
}

/**
 * @param {Object} deps
 * @param {{ askGenres: Function }} [deps.reference] - lib/wikipedia/wikipediaGenres.js (F124); none: Discogs first, as in F111
 * @param {{ askGenres: Function }} deps.discogs - lib/valueSources/discogsSource.js
 * @param {{ searchAlbums: Function, albumById: Function }} deps.apple - lib/appleMusic/catalogClient.js
 * @param {{ valueSources: Function }} deps.switches - valueService: { discogs: 'on' | 'off' | 'unknown' } for who asks
 * @param {Function} [deps.loadIdentity]
 * @param {Function} [deps.newBudget]
 * @param {Object} [deps.logger]
 */
function createGenreService ({
  reference = null, discogs, apple, switches, loadIdentity = loadAlbumIdentity, logger = console,
  newBudget = () => createBudget({ ms: GENRE_BUDGET_MS }), newReferenceBudget = () => createBudget({ ms: REFERENCE_BUDGET_MS })
}) {
  /** Wikipedia: { outcome: 'found', genres } | { outcome: 'not_found' } | { outcome: 'failed' }; never a failure of the answer. */
  async function fromReference (album) {
    if (!reference) return { outcome: 'not_asked' }
    const budget = newReferenceBudget()
    try {
      const answer = await budget.race(reference.askGenres(album, { deadlineAt: budget.deadlineAt }), 'Wikipedia')
      return answer.outcome === 'found' ? { outcome: 'found', genres: answer.genres } : { outcome: 'not_found' }
    } catch (err) {
      if (!(err instanceof UpstreamError)) throw err
      logger.warn(`[Genre] Wikipedia failed: ${err.message}`)
      return { outcome: 'failed' }
    }
  }

  async function discogsOn (user) {
    const answer = await switches.valueSources(user)
    return Boolean(answer && answer.ok && answer.data && answer.data.discogs === 'on')
  }

  /** Discogs: { outcome: 'found', genres, styles } | { outcome: 'not_found' } | { outcome: 'failed', error } */
  async function fromDiscogs (album, budget) {
    try {
      const answer = await budget.race(discogs.askGenres(album, { deadlineAt: budget.deadlineAt }), 'Discogs')
      if (answer.outcome === 'found') return { outcome: 'found', genres: answer.genres, styles: answer.styles }
      return { outcome: answer.outcome === 'not_configured' ? 'off' : 'not_found' }
    } catch (err) {
      if (!(err instanceof UpstreamError)) throw err
      logger.warn(`[Genre] Discogs failed: ${err.message}`)
      return { outcome: 'failed', error: err }
    }
  }

  /** The Apple Music album that is the one asked for: by its id, or by a search the identity rule picks from. */
  async function appleAlbum (album) {
    if (album.appleMusicId) {
      const byId = await apple.albumById(album.appleMusicId, { storefront: APPLE_STOREFRONT })
      if (!byId.ok) return byId
      if (byId.albums.length > 0) return { ok: true, album: byId.albums[0] }
    }
    const searched = await apple.searchAlbums(`${album.artist} ${album.title}`, { storefront: APPLE_STOREFRONT, limit: APPLE_SEARCH_LIMIT })
    if (!searched.ok) return searched
    const identity = await loadIdentity()
    const picked = identity.pickAlbum(album, searched.albums, (one) => [{
      artist: one?.attributes?.artistName || '', title: one?.attributes?.name || '', year: String(one?.attributes?.releaseDate || '').slice(0, 4)
    }])
    return { ok: true, album: picked.found ? picked.candidate : null }
  }

  /** Apple Music: { outcome: 'found', genres } | { outcome: 'not_found' } | { outcome: 'failed' } */
  async function fromApple (album) {
    const answer = await appleAlbum(album)
    if (!answer.ok) return { outcome: 'failed' }
    const genres = appleGenresOf(answer.album?.attributes?.genreNames)
    return genres.length > 0 ? { outcome: 'found', genres } : { outcome: 'not_found' }
  }

  /**
   * @param {Object} body - { artist, title, year?, releaseId?, appleMusicId? }
   * @param {{ uid: string, anonymous: boolean }|null} user
   * @returns {Promise<Object>} a result of lib/outcome.js
   */
  async function albumGenres (body, user) {
    const album = albumOf(body)
    if (!album) return failure('invalid_request')

    const referenceRead = await fromReference(album)
    if (referenceRead.outcome === 'found') {
      return success({ genres: referenceRead.genres, styles: [], source: REFERENCE, catalog: 'not_asked', reference: 'found' }, 'found')
    }
    const told = reference ? { reference: referenceRead.outcome } : {}

    const discogsRead = (await discogsOn(user)) ? await fromDiscogs(album, newBudget()) : { outcome: 'off' }
    if (discogsRead.outcome === 'found') {
      return success({ genres: discogsRead.genres, styles: discogsRead.styles, source: FIRST, catalog: 'found', ...told }, 'found')
    }

    const appleRead = await fromApple(album)
    if (appleRead.outcome === 'found') {
      return success({ genres: appleRead.genres, styles: [], source: SECOND, catalog: discogsRead.outcome, ...told }, 'found')
    }
    if (discogsRead.outcome === 'failed') {
      const err = discogsRead.error
      return failure(err.code, { retryAfterSeconds: err.retryAfterMs > 0 ? Math.ceil(err.retryAfterMs / 1000) : null })
    }
    if (appleRead.outcome === 'failed') return failure('upstream_failed')
    return success({ catalog: discogsRead.outcome, ...told }, 'not_found')
  }

  return { albumGenres }
}

module.exports = { createGenreService, appleGenresOf, GENRE_BUDGET_MS, REFERENCE_BUDGET_MS }
