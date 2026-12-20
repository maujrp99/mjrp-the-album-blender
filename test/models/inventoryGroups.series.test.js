/** F111 (S-85, REQ-07) - «Create a series» of a genre: which albums go, and the genre handed as the name of the series, once. */
import { describe, it, expect } from 'vitest'
import { seriesItemsOfSection } from '../../public/js/models/inventoryGroups.js'
import { handSeriesAlbums, takeSeriesAlbums, takeSeriesName } from '../../public/js/stores/seriesHandoff.js'

const item = (id, owned) => ({ id, title: id, artist: 'A', owned })

describe('the albums of a section that go to its series', () => {
    it('the ones the person owns, in the order shown', () => {
        expect(seriesItemsOfSection([item('a', true), item('b', false), item('c', true), item('d', null)]))
            .toEqual({ items: [item('a', true), item('c', true)], ownedOnly: true })
    })

    it('with none owned, every album of the section', () => {
        const items = [item('b', false), item('d', null)]
        expect(seriesItemsOfSection(items)).toEqual({ items, ownedOnly: false })
        expect(seriesItemsOfSection([])).toEqual({ items: [], ownedOnly: false })
    })
})

describe('the genre handed as the name of the series', () => {
    it('goes with the albums and is taken once', () => {
        handSeriesAlbums([{ id: 'a' }], { name: '  Rock ' })
        expect(takeSeriesAlbums()).toEqual([{ id: 'a' }])
        expect(takeSeriesName()).toBe('Rock')
        expect(takeSeriesName()).toBe('')
    })

    it('no name (Build series of F110, or «No genre yet»): the screen suggests one', () => {
        handSeriesAlbums([{ id: 'a' }])
        expect(takeSeriesName()).toBe('')
        takeSeriesAlbums()
    })
})
