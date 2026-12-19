/**
 * F114 (MJRP, 2026-12-19 20:08) - the rules of the filters take several values of one group: an item passes when it matches ANY of them.
 * One value as a text answers as before.
 */
import { describe, it, expect } from 'vitest'
import { filterSeries, readsFacts, countUnchecked } from '../../public/js/models/seriesFilter.js'
import { filterInventory } from '../../public/js/models/inventoryFilter.js'
import { SavedPlaylistsFilterService } from '../../public/js/services/SavedPlaylistsFilterService.js'

const SERIES = [
    { id: 's1', name: 'One', albumQueries: [{ artist: 'Rush', title: 'Moving Pictures', year: 1981, facts: { year: 1981, sources: { acclaim: true } } }, { artist: 'Yes', title: 'Fragile', year: 1971 }] },
    { id: 's2', name: 'Two', albumQueries: [{ artist: 'Genesis', title: 'Selling England', year: 1973, facts: { year: 1973, sources: { popularity: true } } }] },
    { id: 's3', name: 'Three', albumQueries: [{ artist: 'Rush', title: '2112', year: 1976 }] }
]
const titles = (result) => result.flatMap(entry => entry.queries.map(query => query.title))

describe('several values per filter group (F114)', () => {
    it('albums: artists, decades and series: any of them', () => {
        expect(titles(filterSeries(SERIES, { artist: ['Yes', 'Genesis'] }))).toEqual(['Fragile', 'Selling England'])
        expect(titles(filterSeries(SERIES, { year: ['1980s', '1970s'] }))).toEqual(['Moving Pictures', 'Fragile', 'Selling England', '2112'])
        expect(filterSeries(SERIES, { seriesId: ['s1', 's3'] }).map(entry => entry.series.id)).toEqual(['s1', 's3'])
        expect(titles(filterSeries(SERIES, { artist: 'Rush' }))).toEqual(['Moving Pictures', '2112'])
    })

    it('albums: several sources: a query answered by any of them; facts read when any reads them', () => {
        expect(titles(filterSeries(SERIES, { source: ['acclaim', 'popularity'] }))).toEqual(['Moving Pictures', 'Selling England'])
        expect(readsFacts(['user', 'acclaim'])).toBe(true)
        expect(readsFacts(['user'])).toBe(false)
        expect(countUnchecked(SERIES, ['acclaim', 'popularity'])).toBe(2)
    })

    it('inventory: several formats', () => {
        const items = [{ title: 'A', format: 'Vinyl LP' }, { title: 'B', format: 'CD' }, { title: 'C', format: 'Cassette' }]
        expect(filterInventory(items, { format: ['vinyl', 'cassette'] }).map(item => item.title)).toEqual(['A', 'C'])
        expect(filterInventory(items, { format: 'cd' }).map(item => item.title)).toEqual(['B'])
    })

    it('saved playlists: several series and several batches', () => {
        const list = [
            { id: 'a', name: 'A', batches: [{ name: 'x' }] },
            { id: 'b', name: 'B', batches: [{ name: 'y' }] },
            { id: 'c', name: 'C', batches: [{ name: 'z' }] }
        ]
        const names = (criteria) => SavedPlaylistsFilterService.filterSeries(list, { search: '', sort: 'name_asc', ...criteria }).map(s => s.id)
        expect(names({ seriesId: ['a', 'c'], batchName: 'all' })).toEqual(['a', 'c'])
        expect(names({ seriesId: 'all', batchName: ['y', 'z'] })).toEqual(['b', 'c'])
    })
})
