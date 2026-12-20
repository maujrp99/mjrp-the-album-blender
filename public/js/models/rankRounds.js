/**
 * rankRounds - the rounds of «By Ranking» in blocks (F115, S-88): how many tracks per block, and which positions each round holds. Pure; the
 * engine orders by it (algorithms/rankGrouping.js) and the screen says it (ui/recipe/RecipeSteps.tsx).
 *
 * @module models/rankRounds
 */

/** The most tracks per block on offer (F118, S-91): past 10 a block is no «top N inside the top». */
export const MOST_PER_BLOCK = 10

/** Tracks per block: a whole number from 1 to the top, never past 10; anything else is 1 (the «By Ranking» of before). */
export function blockSizeFor(asked, take) {
    const top = Number.isSafeInteger(take) && take >= 1 ? take : 1
    return Number.isSafeInteger(asked) && asked >= 1 ? Math.min(asked, top, MOST_PER_BLOCK) : 1
}

/**
 * The positions of each round, for the words of the screen: top 10 in blocks of 3 is [[1, 3], [4, 6], [7, 10]].
 * @param {number} take - the top
 * @param {number} blockSize
 * @returns {Array<[number, number]>}
 */
export function roundsOf(take, blockSize) {
    const top = Number.isSafeInteger(take) && take >= 1 ? take : 1
    const size = blockSizeFor(blockSize, top)
    const rounds = Math.max(1, Math.floor(top / size))
    return Array.from({ length: rounds }, (_, i) => [i * size + 1, i === rounds - 1 ? top : (i + 1) * size])
}

