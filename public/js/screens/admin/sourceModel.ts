/**
 * What the «own source» screen shows of a definition (F99, REQ-02, REQ-03): the preview on the sample series - for each album, the tracks
 * in the order the source gives, why each one is where it is, which go in, stay out or have no data, how far each moved since the version
 * before - and the definition said in plain words, built from the definition itself (never from what the AI wrote about it).
 *
 * The order is the ONE interpreter's: the screen is handed a strategy made by the door of the ranking strategies
 * (ranking/index.js `createOwnRankingStrategy`) and only asks it to rank. The signals are read by the one reading (trackSignals.js).
 * A track with none of the signals a source reads never counts, as in a recipe (selectByBlocks.js): it is listed last, «no data».
 */
import { trackHasData } from '@shared/content/rankingSource.js'
import { signalRowsOfAlbum } from '../../ranking/trackSignals.js'
import { SAMPLE_ALBUMS, type SampleAlbum } from './sourceSample'

export type SignalName = 'albumPosition' | 'duration' | 'ownRank' | 'spotifyPopularity' | 'acclaimRank' | 'acclaimRating' | 'acclaimScore'
export interface SourceKey { signals: SignalName[]; direction: 'asc' | 'desc'; missing: 'last' | 'first' | number }
/** A definition of the language as the validator writes it (shared/content/rankingSource.js). */
export interface SourceDefinition { lang: number; kind: 'order'; keys: SourceKey[] }

/** A ranking strategy as the door hands it. */
export interface SourceStrategy { rank: (album: object) => Array<{ id?: string }> }

export type Signals = Record<SignalName, number | null>
export type Fate = 'in' | 'out' | 'nodata'

/** Why a track is where it is: the signal that placed it (and its value), and the signal of the first key it lacks, when it lacks it. */
export interface Why { signal: SignalName | null; value: number | null; lacks: SignalName | null }

export interface PreviewRow {
    id: string; title: string; length: string; duration: number
    /** The place in the order of the source, among the tracks with data; null for a track with no data. */
    place: number | null
    fate: Fate
    why: Why
    /** How many places it went up (positive) or down since the version before; null when there is none to compare. */
    moved: number | null
    /** The place on the album and how many tracks it has, for «track 7 of 12». */
    position: number; of: number
}

export interface AlbumPreview { id: string; title: string; year: number; tracks: number; taken: number; ownRanked: boolean; rows: PreviewRow[] }
export interface SourcePreview { albums: AlbumPreview[]; playlist: { tracks: number; seconds: number } }

const has = (value: number | null | undefined): value is number => typeof value === 'number' && Number.isFinite(value)

/** The first signal of a key the track has, or null. */
const placedBy = (key: SourceKey, signals: Signals): SignalName | null => key.signals.find((name) => has(signals[name])) ?? null

/** Why a track stands where it does: by the first key when it has one of its signals, else by the first later key it has. */
export function whyOf(definition: SourceDefinition, signals: Signals): Why {
    const [first, ...rest] = definition.keys
    const own = placedBy(first, signals)
    if (own) return { signal: own, value: signals[own], lacks: own === first.signals[0] ? null : first.signals[0] }
    const later = rest.map((key) => placedBy(key, signals)).find((name): name is SignalName => name !== null) ?? null
    return { signal: later, value: later ? signals[later] : null, lacks: first.signals[0] }
}

/** The ids of the tracks of an album with data of the source, in the order it gives. */
function orderOf(definition: SourceDefinition, strategy: SourceStrategy, album: SampleAlbum, signalsOf: Map<string, Signals>): string[] {
    return strategy.rank(album).map((track) => String(track.id)).filter((id) => trackHasData(definition, signalsOf.get(id) ?? {}))
}

function albumPreview(album: SampleAlbum, definition: SourceDefinition, strategy: SourceStrategy, take: number, before: SourceStrategy | null, beforeDefinition: SourceDefinition | null): AlbumPreview {
    const read = signalRowsOfAlbum(album) as Array<{ track: { id: string }; signals: Signals }>
    const signalsOf = new Map(read.map((row) => [row.track.id, row.signals]))
    const order = orderOf(definition, strategy, album, signalsOf)
    const earlier = before && beforeDefinition ? orderOf(beforeDefinition, before, album, signalsOf) : null
    const row = (id: string, place: number | null): PreviewRow => {
        const track = album.tracks.find((entry) => entry.id === id)!
        const was = earlier && place !== null ? earlier.indexOf(id) : -1
        return {
            id, title: track.title, length: track.length, duration: track.duration, place,
            fate: place === null ? 'nodata' : place <= take ? 'in' : 'out',
            why: whyOf(definition, signalsOf.get(id)!),
            moved: was >= 0 && place !== null ? was + 1 - place : null,
            position: track.position, of: album.tracks.length,
        }
    }
    const rows = [...order.map((id, index) => row(id, index + 1)), ...album.tracks.filter((track) => !order.includes(track.id)).map((track) => row(track.id, null))]
    return { id: album.id, title: album.title, year: album.year, tracks: album.tracks.length, taken: rows.filter((entry) => entry.fate === 'in').length, ownRanked: album.userRanking.length > 0, rows }
}

/**
 * The source on the sample series.
 * @param take - how many tracks of each album the example recipe takes (the source orders; a recipe decides how many)
 * @param before - the version before, to say how far each track moved; null when there is none
 */
export function previewOf(now: { definition: SourceDefinition; strategy: SourceStrategy }, take: number, before: { definition: SourceDefinition; strategy: SourceStrategy } | null = null, series: readonly SampleAlbum[] = SAMPLE_ALBUMS): SourcePreview {
    const albums = series.map((album) => albumPreview(album, now.definition, now.strategy, take, before?.strategy ?? null, before?.definition ?? null))
    const taken = albums.flatMap((album) => album.rows.filter((row) => row.fate === 'in'))
    return { albums, playlist: { tracks: taken.length, seconds: taken.reduce((sum, row) => sum + row.duration, 0) } }
}

/** The signals a definition reads, each once, in the order it names them. */
export const signalsOf = (definition: SourceDefinition): SignalName[] => [...new Set(definition.keys.flatMap((key) => key.signals))]

/** Whether a definition reads the owner's ranking: the preview then says where an album was not ranked. */
export const readsOwnRank = (definition: SourceDefinition): boolean => signalsOf(definition).includes('ownRank')

export type Translate = (key: string, vars?: Record<string, string | number>) => string

/** One key of a definition in plain words: what orders, which signal stands in where there is none, and where a track with none goes. */
export function stepOf(key: SourceKey, t: Translate): string {
    const [first, ...standIns] = key.signals
    const main = t(`admin.source.key.${first}.${key.direction}`)
    const then = standIns.map((name) => t(`admin.source.standIn.${key.direction}`, { signal: t(`admin.source.signal.${name}.lower`) })).join('')
    const missing = typeof key.missing === 'number' ? t('admin.source.missing.worth', { value: key.missing }) : t(`admin.source.missing.${key.missing}`)
    return `${main}${then} ${missing}`
}

/** The definition in plain words, one line per key, in order. */
export const stepsOf = (definition: SourceDefinition, t: Translate): string[] => definition.keys.map((key) => stepOf(key, t))

/** m:ss of a number of seconds. */
const clock = (seconds: number): string => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`

/** A signal and its value as the preview says it: «Spotify 82», «track 7 of 12», «4:21». */
function valueWords(why: Why, row: PreviewRow, t: Translate): string {
    if (why.signal === 'duration') return clock(why.value ?? 0)
    if (why.signal === 'albumPosition') return t('admin.source.value.albumPosition', { n: row.position, of: row.of })
    return t(`admin.source.value.${why.signal}`, { n: why.value ?? 0 })
}

/** Why a track is where it is, in words. */
export function whyWords(row: PreviewRow, t: Translate): string {
    const { why } = row
    const lacks = why.lacks ? t(`admin.source.none.${why.lacks}`) : ''
    if (!why.signal) return lacks
    const value = valueWords(why, row, t)
    if (!why.lacks) return value
    return row.fate === 'nodata' || row.why.signal === null ? lacks : `${value} (${lacks})`
}
