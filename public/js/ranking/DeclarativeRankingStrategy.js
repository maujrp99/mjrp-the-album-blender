/**
 * DeclarativeRankingStrategy - the ONE interpreter of the ranking sources written as data (F99, REQ-03).
 *
 * `orderBySource` is the interpreter: pure, with no randomness and no date; it reads a definition of the language
 * (shared/content/rankingSource.js) and the signals of the tracks, and gives the order. Nothing of a definition is run.
 * A definition the validator refuses is refused here too, with the same reasons: there is no order to fall back on.
 *
 * The class makes a source a ranking strategy like the others (`rank(album)`), reading the signals with trackSignals.js.
 * Each track it returns says whether it has data of the source (`_hasSourceData`: at least one of the signals the definition reads),
 * which is what the engine of the recipes asks before it counts a track (algorithms/selectByBlocks.js, REQ-12 of F92).
 *
 * @module ranking/DeclarativeRankingStrategy
 */
import { validateRankingSource } from '@shared/content/rankingSource.js'
import { trackHasData } from '@shared/content/rankingSource.js'
import { RankingStrategy } from './RankingStrategy.js'
import { signalRowsOfAlbum } from './trackSignals.js'

const BAND_FIRST = -1
const BAND_VALUE = 0
const BAND_LAST = 1

/** The first signal of the chain the track has, or null. */
function valueOnKey(key, signals) {
    const name = key.signals.find(signal => Number.isFinite(signals?.[signal]))
    return name === undefined ? null : signals[name]
}

/** Where a track stands on one key: among the ones with a value, or before or after them all. */
function placeOnKey(key, signals) {
    const value = valueOnKey(key, signals)
    if (value !== null) return { band: BAND_VALUE, value }
    if (typeof key.missing === 'number') return { band: BAND_VALUE, value: key.missing }
    return { band: key.missing === 'first' ? BAND_FIRST : BAND_LAST, value: 0 }
}

function compareOnKey(key, a, b) {
    if (a.band !== b.band) return a.band - b.band
    return key.direction === 'asc' ? a.value - b.value : b.value - a.value
}

/**
 * The interpreter. The tie that is left after the last key is broken by the order of `rows`.
 * @param {unknown} source - a definition of the language
 * @param {Array<{ signals: Record<string, number|null> }>} rows - one per track, in the order of the base list
 * @returns {{ ok: true, definition: object, rows: Array } | { ok: false, errors: Array<{ field: string, reason: string, message: string }> }}
 */
export function orderBySource(source, rows) {
    const checked = validateRankingSource(source)
    if (!checked.ok) return checked
    const { keys } = checked.definition
    const placed = rows.map((row, at) => ({ row, at, places: keys.map(key => placeOnKey(key, row.signals)) }))
    placed.sort((a, b) => {
        for (let index = 0; index < keys.length; index += 1) {
            const difference = compareOnKey(keys[index], a.places[index], b.places[index])
            if (difference !== 0) return difference
        }
        return a.at - b.at
    })
    return { ok: true, definition: checked.definition, rows: placed.map(item => item.row) }
}

/** A source that is not of the language: it carries the reasons of the validator. */
export class RankingSourceRefused extends Error {
    constructor(errors) {
        super(`ranking source refused: ${errors.map(error => error.message).join('; ')}`)
        this.name = 'RankingSourceRefused'
        this.errors = errors
    }
}

export class DeclarativeRankingStrategy extends RankingStrategy {
    static metadata = {
        id: 'own',
        name: 'Own source',
        description: 'A ranking source written as data in the closed language.'
    }

    /**
     * @param {unknown} source - a definition of the language
     * @throws {RankingSourceRefused} when the definition is not of the language: no other order takes its place
     */
    constructor(source, options = {}) {
        super(options)
        const checked = validateRankingSource(source)
        if (!checked.ok) throw new RankingSourceRefused(checked.errors)
        this.definition = checked.definition
    }

    rank(album) {
        if (!album) return []
        const ordered = orderBySource(this.definition, signalRowsOfAlbum(album))
        return ordered.rows.map((row, index) => ({ ...row.track, _rank: index + 1, _hasSourceData: trackHasData(this.definition, row.signals) }))
    }
}
