/**
 * inventoryGroups - the inventory in sections by genre (F111, S-85, REQ-06; F119, S-92), as a pure rule.
 *
 * One section per genre present, the biggest first (a tie in alphabetical order); each item is in one section, its one genre
 * (models/genreFamilies.js); the items with no genre are in the last section. The sections of Rock, Electronic, Hip Hop and Brasil
 * split in the families of the map of genres, in its order, and each family in its subgenres. Each section keeps the items in the order given (the order the person chose), and the sum
 * of their values in USD.
 */

import { NO_GENRE, genreChoices, matchesGenre, genreOfItem } from './inventoryGenre.js'
import { OTHER_FAMILY, familiesOf, subgenresOf } from './genreFamilies.js'

const sumOf = (items, usdOf) => {
    const values = items.map(usdOf).filter(value => typeof value === 'number' && Number.isFinite(value))
    return { usd: values.reduce((sum, value) => sum + value, 0), valued: values.length }
}

/**
 * The families of the items of a split genre (Rock, Electronic, Hip Hop, Brasil), in the map's order, «Others» last, the empty ones
 * left out; in each, its subgenres in the map's order (the albums with no subgenre last, `subgenre: null`). A family the map gives no
 * subgenres (MPB, Samba…) has none: its albums are shown together.
 * @returns {Array<{ family: string, items: Object[], count: number, usd: number, valued: number, subgenres: Array<{ subgenre: string|null, items: Object[] }> }>}
 */
export function groupByFamily(genre, items, usdOf = () => null) {
    const families = []
    for (const family of [...familiesOf(genre), OTHER_FAMILY]) {
        const inFamily = items.filter(item => genreOfItem(item)?.family === family)
        if (inFamily.length === 0) continue
        const named = subgenresOf(family)
        const subgenres = named.length === 0 ? [] : [...named, null]
            .map(subgenre => ({ subgenre, items: inFamily.filter(item => (genreOfItem(item)?.subgenre ?? null) === subgenre) }))
            .filter(group => group.items.length > 0)
        families.push({ family, items: inFamily, count: inFamily.length, ...sumOf(inFamily, usdOf), subgenres })
    }
    return families
}

/**
 * @param {Array<Object>} items - in the order to show
 * @param {(item: Object) => number|null} [usdOf] - the value of an item in USD, or null when it has none
 * @returns {Array<{ genre: string, items: Object[], count: number, usd: number, valued: number, families?: Array<Object> }>} `genre` is `none` for the last section; a split genre carries `families`
 */
export function groupByGenre(items, usdOf = () => null) {
    return genreChoices(items).map(({ genre }) => {
        const inSection = items.filter(item => matchesGenre(item, genre))
        const section = { genre, items: inSection, count: inSection.length, ...sumOf(inSection, usdOf) }
        return familiesOf(genre).length > 0 ? { ...section, families: groupByFamily(genre, inSection, usdOf) } : section
    })
}

export { NO_GENRE }

/**
 * The albums of a section that go to its series (REQ-07): the ones the person owns, in the order shown; with none owned, every album of the section.
 * @param {Array<Object>} items - the items of the section
 * @returns {{ items: Object[], ownedOnly: boolean }}
 */
export function seriesItemsOfSection(items) {
    const owned = (items || []).filter(item => item?.owned === true)
    return owned.length > 0 ? { items: owned, ownedOnly: true } : { items: [...(items || [])], ownedOnly: false }
}
