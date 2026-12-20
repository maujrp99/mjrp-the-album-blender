/**
 * inventoryGroups - the inventory in sections by genre (F111, S-85, REQ-06), as a pure rule.
 *
 * One section per genre present, the biggest first (a tie in alphabetical order); an item of two
 * genres is in both; the items with no genre are in the last section. Each section keeps the items
 * in the order given (the order the person chose), and the sum of their values in USD.
 */

import { NO_GENRE, genreChoices, matchesGenre } from './inventoryGenre.js'

/**
 * @param {Array<Object>} items - in the order to show
 * @param {(item: Object) => number|null} [usdOf] - the value of an item in USD, or null when it has none
 * @returns {Array<{ genre: string, items: Object[], count: number, usd: number, valued: number }>} `genre` is `none` for the last section
 */
export function groupByGenre(items, usdOf = () => null) {
    return genreChoices(items).map(({ genre }) => {
        const inSection = items.filter(item => matchesGenre(item, genre))
        const values = inSection.map(usdOf).filter(value => typeof value === 'number' && Number.isFinite(value))
        return {
            genre,
            items: inSection,
            count: inSection.length,
            usd: values.reduce((sum, value) => sum + value, 0),
            valued: values.length
        }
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
