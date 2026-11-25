/**
 * recipeDefinition - a recipe of the blend made of blocks, and the one validator of it (F92, REQ-06; ADR-0024).
 *
 * The Painel, the rules and the site check a definition with this module. The blocks:
 *   source      where the ranking comes from: 'spotify' | 'bea' | 'combined' | 'user', or 'own:<id>', a ranking source the owner made
 *               (F99: its id in `published/sources`, shared/content/rankingSources.js; whether that source exists and is read is
 *               said when the recipe is used, not here: a recipe whose source is missing is unavailable, with a notice)
 *   direction   'top' (the most first) | 'bottom' (the least first)
 *   skip        how many tracks of each album to skip, 0 to 10
 *   take        how many tracks of each album to take, 1 to 10 (skip + take at most 15)
 *   minSeconds  a track shorter than this is left out, 0 to 300 (0: nothing is left out)
 *   maxSeconds  a track longer than this is left out, 0 to 1800 (0: nothing is left out); with both on, it is greater than minSeconds (REQ-13)
 *   grouping    the groupings of the menu but the shuffle (a recipe gives the same tracks every time)
 * Fixed, not blocks: a track with no data of the source never counts, and a tie is broken by the order of the track on the album.
 *
 * A definition out of the vocabulary or of the limits is refused WHOLE (nothing of it is used). Pure: no Firebase, no `fetch`, no global.
 */

export const RECIPE_SOURCES = Object.freeze(['spotify', 'bea', 'combined', 'user'])
/** The id of a ranking source the owner made, and how a recipe points to it: `own:<id>` (F99, REQ-04). */
export const OWN_SOURCE_ID = /^[a-z][a-z0-9-]{1,39}$/
export const OWN_SOURCE_PREFIX = 'own:'
export const ownSourceRef = (id) => `${OWN_SOURCE_PREFIX}${id}`
/** The id of the own source a recipe's `source` points to, or null when it is one of the fixed sources (or not a source at all). */
export const ownSourceIdOf = (source) => (typeof source === 'string' && source.startsWith(OWN_SOURCE_PREFIX) && OWN_SOURCE_ID.test(source.slice(OWN_SOURCE_PREFIX.length))
    ? source.slice(OWN_SOURCE_PREFIX.length)
    : null)
export const RECIPE_DIRECTIONS = Object.freeze(['top', 'bottom'])
export const RECIPE_GROUPINGS = Object.freeze(['by_album', 'flat_ranked', 'artist_rank', 'ranked_interleave'])

export const RECIPE_LIMITS = Object.freeze({
    skip: Object.freeze({ min: 0, max: 10 }),
    take: Object.freeze({ min: 1, max: 10 }),
    skipPlusTake: 15,
    minSeconds: Object.freeze({ min: 0, max: 300 }),
    maxSeconds: Object.freeze({ min: 0, max: 1800 })
})

export const RECIPE_DEFAULTS = Object.freeze({ source: 'spotify', direction: 'top', skip: 0, take: 3, minSeconds: 0, maxSeconds: 0, grouping: 'by_album' })

const WORDS = Object.freeze({ source: RECIPE_SOURCES, direction: RECIPE_DIRECTIONS, grouping: RECIPE_GROUPINGS })

export const REASON_NOT_A_MAP = 'not_a_map'
export const REASON_UNKNOWN_BLOCK = 'unknown_block'
export const REASON_NOT_IN_VOCABULARY = 'not_in_vocabulary'
export const REASON_NOT_WHOLE_NUMBER = 'not_whole_number'
export const REASON_OUT_OF_LIMITS = 'out_of_limits'

const isPlainMap = (value) => {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) return false
    const prototype = Object.getPrototypeOf(value)
    return prototype === Object.prototype || prototype === null
}

/** The reason a block is refused, or null. */
function reasonOf(block, value) {
    if (!Object.hasOwn(RECIPE_DEFAULTS, block)) return REASON_UNKNOWN_BLOCK
    if (block === 'source' && ownSourceIdOf(value) !== null) return null
    if (WORDS[block]) return WORDS[block].includes(value) ? null : REASON_NOT_IN_VOCABULARY
    if (!Number.isInteger(value)) return REASON_NOT_WHOLE_NUMBER
    const { min, max } = RECIPE_LIMITS[block]
    return value < min || value > max ? REASON_OUT_OF_LIMITS : null
}

/** A rule between two blocks that the definition breaks: skip + take over 15, or the longest kept not above the shortest (REQ-13). */
function crossedLimit({ skip, take, minSeconds, maxSeconds }) {
    if (skip + take > RECIPE_LIMITS.skipPlusTake) return 'skip+take'
    return minSeconds > 0 && maxSeconds > 0 && maxSeconds <= minSeconds ? 'maxSeconds>minSeconds' : null
}

/**
 * @param {unknown} input - the definition, as the CMS or the code writes it (a block left out takes its default)
 * @returns {{ ok: true, definition: typeof RECIPE_DEFAULTS } | { ok: false, errors: Array<{ field: string, reason: string }> }}
 */
export function validateRecipeDefinition(input) {
    if (!isPlainMap(input)) return { ok: false, errors: [{ field: 'definition', reason: REASON_NOT_A_MAP }] }
    const errors = Object.entries(input)
        .map(([field, value]) => ({ field, reason: reasonOf(field, value) }))
        .filter(error => error.reason !== null)
    if (errors.length) return { ok: false, errors }
    const definition = { ...RECIPE_DEFAULTS, ...input }
    const crossed = crossedLimit(definition)
    return crossed ? { ok: false, errors: [{ field: crossed, reason: REASON_OUT_OF_LIMITS }] } : { ok: true, definition }
}

/** The most a recipe may skip for a take: 10, or less when skip + take would pass 15. */
export const maxSkipFor = (take) => Math.min(RECIPE_LIMITS.skip.max, RECIPE_LIMITS.skipPlusTake - take)
