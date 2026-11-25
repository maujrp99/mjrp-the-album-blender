/**
 * F99 (REQ-04; ADR-0025): a ranking source the owner made, inside the recipes - from the published documents to the playlist.
 *   - a recipe points to it by `source: 'own:<id>'`; the sources are read ONLY when a recipe of the document uses one;
 *   - the generation orders by the source, through the one engine: a track with no data of the source never counts;
 *   - a recipe whose source is missing, refused, or unread is `unavailable`, with why, and is NEVER generated with another order
 *     (the door of the rankings by name would hand the balanced one in silence: the critique's finding 5).
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { catalogOf, createRecipeAlgorithm, unavailableOf, usesOwnSource, visibleRecipes, runOf } from '../../public/js/algorithms/recipeCatalog.js'
import { createRecipeCatalog } from '../../public/js/services/content/recipeCatalog.js'
import { readOwnSources } from '../../public/js/services/content/ownSources.js'
import { setOwnSources, ownSourceOf, ownStrategyOf, OwnSourceUnavailable } from '../../public/js/models/ownSources.js'
import { resolveRankingId, sourcesForRecipe, fallbacksForRecipe } from '../../public/js/models/recipeSources.js'
import { BlockRecipeAlgorithm } from '../../public/js/algorithms/BlockRecipeAlgorithm.js'
import { BalancedRankingStrategy } from '../../public/js/ranking/index.js'
import { playlistGenerationService, generationMeta } from '../../public/js/services/PlaylistGenerationService.js'

vi.mock('../../public/js/services/usage/usage.js', () => ({ track: () => {} }))

const BY_LENGTH = { lang: 1, kind: 'order', keys: [{ signals: ['duration'], direction: 'desc' }] }
const BY_OWN_RANK = { lang: 1, kind: 'order', keys: [{ signals: ['ownRank'], direction: 'asc' }] }
const sourcesDoc = (sources) => ({ _schemaVersion: 1, rev: 1, sources })
const source = (definition, version = 1) => ({ name: { pt: 'Fonte', en: 'Source' }, version, definition })

const blocks = (over = {}) => ({ source: 'own:source-1', direction: 'top', skip: 0, take: 2, minSeconds: 0, maxSeconds: 0, grouping: 'by_album', ...over })
const entry = (over = {}) => ({ visible: true, look: { color: 'amber', icon: 'sparkles' }, texts: {}, shown: ['duration'], start: {}, ...over })
const made = (definition) => entry({ texts: { pt: { name: 'As mais longas' }, en: { name: 'The longest' } }, shown: ['groupingStrategy'], definition })
const recipesDoc = (definition = blocks()) => ({
    _schemaVersion: 1, rev: 2, order: ['mjrp-balanced-cascade', 'blocks-1'], recommended: 'mjrp-balanced-cascade',
    recipes: { 'mjrp-balanced-cascade': entry(), 'blocks-1': made(definition) }
})

const album = {
    id: 'a1', title: 'Album', artist: 'Artist',
    tracks: [
        { id: 't1', title: 'Short', position: 1, duration: 120, spotifyPopularity: 90, rating: 95 },
        { id: 't2', title: 'Longest', position: 2, duration: 500, spotifyPopularity: 10, rating: 50 },
        { id: 't3', title: 'No length', position: 3, duration: 0, spotifyPopularity: 99, rating: 99 },
        { id: 't4', title: 'Long', position: 4, duration: 400, spotifyPopularity: 20, rating: 60 }
    ]
}
const own = async (sources) => readOwnSources(async () => ({ exists: true, data: sourcesDoc(sources) }))

beforeEach(() => setOwnSources([]))

describe('reading the owner\'s sources for the site', () => {
    it('each source becomes a ranking strategy with its version and the enrichments to wait for; one this site refuses is left out alone, named', async () => {
        const read = await own({ 'source-1': source(BY_LENGTH, 3), 'source-2': source(BY_OWN_RANK), 'source-3': source({ lang: 2, kind: 'order', keys: [] }) })
        expect(read.state).toBe('read')
        expect(read.sources.map(one => [one.id, one.version, one.waitsFor])).toEqual([['source-1', 3, []], ['source-2', 1, ['userRanking']]])
        expect(read.sources[0].strategy.rank(album).map(track => track.title)).toEqual(['Longest', 'Long', 'Short', 'No length'])
        expect(read.rejected).toEqual([{ id: 'source-3', reason: 'unknown_version' }])
    })

    it('nothing published, a document out of shape and a read that fails are told apart', async () => {
        expect((await readOwnSources(async () => ({ exists: false }))).state).toBe('none')
        expect((await readOwnSources(async () => ({ exists: true, data: { sources: 7 } }))).state).toBe('bad')
        expect((await readOwnSources(async () => { throw new Error('offline') })).state).toBe('failed')
    })
})

describe('the catalog: a recipe that uses an own source', () => {
    it('with its source read, the recipe is in the catalog as any other, and runs with its blocks', async () => {
        const catalog = catalogOf(recipesDoc(), 'not_found', { sources: await own({ 'source-1': source(BY_LENGTH) }) })
        const recipe = catalog.recipes.find(one => one.id === 'blocks-1')
        expect(recipe.unavailable).toBeUndefined()
        expect(visibleRecipes(catalog).map(one => one.id)).toEqual(['mjrp-balanced-cascade', 'blocks-1'])
        expect(runOf(recipe, 'en')).toMatchObject({ definition: { source: 'own:source-1', take: 2 }, recipeName: 'The longest' })
    })

    it('its source missing, refused by this site, or never read: the recipe is shown, `unavailable`, with why; the others are untouched', async () => {
        // the two recipes of the document (the recipes of the code it does not know come after, hidden)
        const why = (sources) => catalogOf(recipesDoc(), 'not_found', { sources }).recipes.slice(0, 2).map(one => one.unavailable)
        expect(why(await own({ 'source-2': source(BY_LENGTH) }))).toEqual([undefined, 'source_missing'])
        expect(why(await own({ 'source-1': source({ lang: 2, kind: 'order', keys: [] }) }))).toEqual([undefined, 'source_refused'])
        expect(why({ state: 'failed', sources: [], rejected: [] })).toEqual([undefined, 'sources_unread'])
        expect(why(undefined)).toEqual([undefined, 'sources_unread'])
        expect(unavailableOf({ source: 'spotify' }, null)).toBeNull()
    })

    it('the Painel\'s catalog (`whole`) marks none unavailable: there a recipe is edited, not generated', () => {
        expect(catalogOf(recipesDoc(), 'not_found', { whole: true }).recipes.every(one => one.unavailable === undefined)).toBe(true)
    })

    it('`usesOwnSource` reads the stored document as it is: only a recipe that points to an own source says yes', () => {
        expect(usesOwnSource(recipesDoc())).toBe(true)
        expect(usesOwnSource(recipesDoc(blocks({ source: 'spotify' })))).toBe(false)
        expect(usesOwnSource(null)).toBe(false)
        expect(usesOwnSource({ recipes: { a: null, b: { definition: 7 } } })).toBe(false)
    })
})

describe('the site reads the sources ONLY when a recipe uses one (ADR-0025, the quota)', () => {
    const catalogWith = (document, readOwn) => createRecipeCatalog({ read: async () => ({ exists: true, data: document }), readOwn, deadlineMs: 500 })

    it('no recipe with an own source: the sources are never read', async () => {
        const readOwn = vi.fn()
        const catalog = catalogWith(recipesDoc(blocks({ source: 'spotify' })), readOwn)
        await catalog.open()
        expect(readOwn).not.toHaveBeenCalled()
        expect(catalog.get().source).toBe('published')
    })

    it('a recipe with an own source: one read; the recipe is available and the generation is handed the strategy', async () => {
        const readOwn = vi.fn(async () => own({ 'source-1': source(BY_LENGTH, 2) }))
        const catalog = catalogWith(recipesDoc(), readOwn)
        await catalog.open()
        expect(readOwn).toHaveBeenCalledTimes(1)
        expect(catalog.get().recipes.find(one => one.id === 'blocks-1').unavailable).toBeUndefined()
        expect(ownSourceOf('own:source-1')).toMatchObject({ id: 'source-1', version: 2 })
    })

    it('the read of the sources is late: the published list is still the list, and only that recipe is unavailable', async () => {
        const never = new Promise(() => {})
        const catalog = createRecipeCatalog({ read: async () => ({ exists: true, data: recipesDoc() }), readOwn: () => never, deadlineMs: 30 })
        await catalog.open()
        expect(catalog.get().source).toBe('published')
        expect(catalog.get().recipes.slice(0, 2).map(one => one.unavailable)).toEqual([undefined, 'sources_unread'])
    })

    it('the read of the sources fails: the recipes are still the published ones, and that recipe is unavailable', async () => {
        const catalog = catalogWith(recipesDoc(), async () => { throw new Error('offline') })
        await catalog.open()
        expect(catalog.get().source).toBe('published')
        expect(catalog.get().recipes.slice(0, 2).map(one => one.unavailable)).toEqual([undefined, 'sources_unread'])
        expect(ownSourceOf('own:source-1')).toBeNull()
    })
})

describe('the generation with an own source, by the one engine', () => {
    const config = (over = {}) => ({ algorithmId: 'blocks-1', definition: blocks(over), recipeName: 'The longest', outputMode: 'single' })
    const titles = (result) => result.playlists.flatMap(playlist => playlist.tracks.map(track => track.title))

    it('orders by the source and takes from the top: the two longest; the track with no data of the source never counts', async () => {
        setOwnSources((await own({ 'source-1': source(BY_LENGTH, 4) })).sources)
        const result = playlistGenerationService.generate([album], config())
        expect(titles(result)).toEqual(['Longest', 'Long'])
        expect(result.rankingId).toBe('own:source-1')
        expect(result.playlists[0]._meta).toMatchObject({ algorithmId: 'blocks-1', rankingId: 'own:source-1', sourceVersion: 4 })
        // a take longer than the tracks with data: the one with no length is still left out
        expect(titles(playlistGenerationService.generate([album], config({ take: 4 })))).toEqual(['Longest', 'Long', 'Short'])
    })

    it('from the bottom, the order of the source turns round; skip and take as in any recipe of blocks', async () => {
        setOwnSources((await own({ 'source-1': source(BY_LENGTH) })).sources)
        expect(titles(playlistGenerationService.generate([album], config({ direction: 'bottom' })))).toEqual(['Short', 'Long'])
        expect(titles(playlistGenerationService.generate([album], config({ skip: 1, take: 1 })))).toEqual(['Long'])
    })

    it('`ownRank` is the ranking of WHO GENERATES: the same source, two people, two orders (ADR-0025)', async () => {
        setOwnSources((await own({ 'source-1': source(BY_OWN_RANK) })).sources)
        const of = (userRanking) => titles(playlistGenerationService.generate([{ ...album, userRanking }], config()))
        expect(of([{ trackTitle: 'Long', userRank: 1 }, { trackTitle: 'Short', userRank: 2 }])).toEqual(['Long', 'Short'])
        expect(of([{ trackTitle: 'Short', userRank: 1 }, { trackTitle: 'No length', userRank: 2 }])).toEqual(['Short', 'No length'])
        // who has not ranked the album: no track has data of this source, and nothing is taken (never another order)
        expect(of(undefined)).toEqual([])
    })

    it('the album load waits for what the source reads, and for nothing when the source is not available', async () => {
        setOwnSources((await own({ 'source-1': source(BY_OWN_RANK) })).sources)
        expect(resolveRankingId(config())).toBe('own:source-1')
        expect(sourcesForRecipe(config())).toEqual(['userRanking'])
        expect(fallbacksForRecipe(config())).toEqual({})
        setOwnSources([])
        expect(sourcesForRecipe(config())).toEqual([])
    })

    it('a source that is not available REFUSES the generation, by its name: never the balanced ranking in silence (finding 5)', () => {
        const rank = vi.spyOn(BalancedRankingStrategy.prototype, 'rank')
        expect(() => playlistGenerationService.generate([album], config())).toThrow(OwnSourceUnavailable)
        expect(() => createRecipeAlgorithm(config())).toThrow(OwnSourceUnavailable)
        expect(() => new BlockRecipeAlgorithm({ definition: blocks() })).toThrow(/own:source-1.*not available/)
        expect(() => ownStrategyOf('own:source-9')).toThrow(OwnSourceUnavailable)
        expect(rank).not.toHaveBeenCalled()
        rank.mockRestore()
    })

    it('the record a playlist keeps of an own source: which source, and which version of it', async () => {
        setOwnSources((await own({ 'source-1': source(BY_LENGTH, 7) })).sources)
        expect(generationMeta({ algorithmId: 'blocks-1' }, 'own:source-1')).toEqual({ algorithmId: 'blocks-1', rankingId: 'own:source-1', sourceVersion: 7 })
        expect(generationMeta({ algorithmId: 'top-n-popular' }, 'spotify')).toEqual({ algorithmId: 'top-n-popular', rankingId: 'spotify' })
    })
})
