/** F115 (S-88): the rounds of «By Ranking» in blocks, as the screen says them. */
import { describe, it, expect } from 'vitest'
import { MOST_PER_BLOCK, blockSizeFor, roundsOf } from '../../public/js/models/rankRounds.js'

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

    it('never past 10 (F118, S-91): a block asked above 10 is 10, and so are the rounds said', () => {
        expect(MOST_PER_BLOCK).toBe(10)
        expect(blockSizeFor(10, 99)).toBe(10)
        expect(blockSizeFor(25, 99)).toBe(10)
        expect(roundsOf(30, 25)).toEqual([[1, 10], [11, 20], [21, 30]])
    })
})
