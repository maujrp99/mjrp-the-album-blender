/** F115 (S-88): the rounds of «By Ranking» in blocks, as the screen says them. */
import { describe, it, expect } from 'vitest'
import { blockSizeFor, roundsOf } from '../../public/js/models/rankRounds.js'

describe('rankRounds', () => {
    it('top 10 in blocks of 3: 1-3, 4-6, 7-10 (the leftover joins the last round)', () => {
        expect(roundsOf(10, 3)).toEqual([[1, 3], [4, 6], [7, 10]])
    })
    it('top 10 in blocks of 5: 1-5, 6-10', () => {
        expect(roundsOf(10, 5)).toEqual([[1, 5], [6, 10]])
    })
    it('blocks of 1 are every position; a block as big as the top is one round', () => {
        expect(roundsOf(3, 1)).toEqual([[1, 1], [2, 2], [3, 3]])
        expect(roundsOf(3, 3)).toEqual([[1, 3]])
    })
    it('a block is a whole number from 1 to the top', () => {
        expect(blockSizeFor(undefined, 5)).toBe(1)
        expect(blockSizeFor(0, 5)).toBe(1)
        expect(blockSizeFor(2.5, 5)).toBe(1)
        expect(blockSizeFor(9, 5)).toBe(5)
        expect(blockSizeFor(3, 5)).toBe(3)
    })
})
