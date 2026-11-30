/**
 * recipeWords - which words name the tracks of a recipe (F106, REQ-03): they follow its ranking source and its priority, the top or the
 * bottom of that ranking. «As menos ouvidas» reads from the bottom of Spotify's popularity, so its questions say «menos ouvidas», never
 * «Top» nor «melhores». Pure, and no text: it gives the KEY of the dictionary (`ui.recipe.words.<source>.<priority>`, and `.one` for one
 * track); the screen says it.
 *
 * The sources with words of their own are the four of the code; a source the owner made (`own:<id>`) is said as the combined one is
 * («melhores», «piores»): its order is his, and the screen has no other word for it.
 */

/** The sources that have their own words. */
const WORDED = Object.freeze(['spotify', 'bea', 'combined', 'user'])

/** The source as the words know it. */
export const wordedSource = (source) => (WORDED.includes(source) ? source : 'combined')

/** `top` or `bottom`: anything that is not the bottom reads from the top. */
export const priorityOf = (direction) => (direction === 'bottom' ? 'bottom' : 'top')

/**
 * The key of the words of a base, in the plural («mais populares») or for one track («mais popular»).
 * @param {{ source: string, direction: string }} base
 * @param {boolean} [one]
 */
export const wordsKeyOf = (base, one = false) => `ui.recipe.words.${wordedSource(base.source)}.${priorityOf(base.direction)}${one ? '.one' : ''}`

/** None, one or more skipped. */
const skippedOf = (skip) => (skip === 0 ? 'none' : skip === 1 ? 'one' : 'other')

/**
 * Which sentence says what the skip does (`ui.recipe.says.<skipped>.<taken>`): none, one or more skipped; one or more taken.
 * @param {number} skip
 * @param {number} take
 */
export const saysKeyOf = (skip, take) => `ui.recipe.says.${skippedOf(skip)}.${take === 1 ? 'one' : 'other'}`

/**
 * The length of the tracks a recipe keeps, as the screen says it: any, short (up to a time), long (from a time on) or between two.
 * @param {{ minSeconds?: number, maxSeconds?: number }|null|undefined} definition - the blocks; a recipe with none keeps any length
 * @returns {'any'|'short'|'long'|'between'}
 */
export function lengthKindOf(definition) {
    const min = definition?.minSeconds > 0
    const max = definition?.maxSeconds > 0
    if (min && max) return 'between'
    if (min) return 'long'
    return max ? 'short' : 'any'
}

/** 4:00, 1:30: a length in minutes and seconds. */
export const clockOfSeconds = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`
