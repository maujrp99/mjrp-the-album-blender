/**
 * The one validator of a recipe made of blocks (F92, REQ-06; TASK-07): the vocabulary, the defaults and the floors. A definition the
 * validator refuses is refused WHOLE (nothing of it is used), and the reason names the block.
 *
 * F102 (REQ-04): the numbers have no ceiling; ONE rule between two blocks is left, the longest kept above the shortest.
 */
import { describe, it, expect } from 'vitest'
import {
    RECIPE_DEFAULTS, RECIPE_GROUPINGS, RECIPE_SOURCES, RECIPE_DIRECTIONS, RECIPE_MINIMUMS,
    validateRecipeDefinition, groupingOfNow
} from '../../../shared/content/recipeDefinition.js'

describe('the blocks of a recipe and their defaults', () => {
    it('has the four sources, the two directions and the groupings of today but the shuffle', () => {
        expect(RECIPE_SOURCES).toEqual(['spotify', 'bea', 'combined', 'user'])
        expect(RECIPE_DIRECTIONS).toEqual(['top', 'bottom'])
        // F115: «By Artist then By Rank» and «Balanced Interleave» left the menu; a definition saved with them is still read
        expect(RECIPE_GROUPINGS).toEqual(['by_album', 'flat_ranked'])
        expect(validateRecipeDefinition({ grouping: 'ranked_interleave' }).ok).toBe(true)
        expect(validateRecipeDefinition({ grouping: 'artist_rank' }).ok).toBe(true)
        expect(groupingOfNow('ranked_interleave')).toEqual({ groupingStrategy: 'flat_ranked', spreadArtists: true })
        expect(groupingOfNow('artist_rank')).toEqual({ groupingStrategy: 'flat_ranked' })
        expect(groupingOfNow('by_album')).toEqual({ groupingStrategy: 'by_album' })
        expect(RECIPE_GROUPINGS).not.toContain('shuffle')
    })

    it('starts from Spotify, from the top, skip 0, take 3, no exclusion, by album', () => {
        expect(RECIPE_DEFAULTS).toEqual({ source: 'spotify', direction: 'top', skip: 0, take: 3, minSeconds: 0, maxSeconds: 0, grouping: 'by_album' })
    })

    it('an empty definition is the defaults', () => {
        expect(validateRecipeDefinition({})).toEqual({ ok: true, definition: { ...RECIPE_DEFAULTS } })
    })
})

describe('the numbers of a recipe (REQ-06; F102 REQ-04: no ceiling)', () => {
    const refusedFor = (input) => {
        const result = validateRecipeDefinition(input)
        expect(result.ok).toBe(false)
        expect(result).not.toHaveProperty('definition')
        return result.errors.map(error => `${error.field}:${error.reason}`)
    }
    const taken = (input) => validateRecipeDefinition(input)

    it('each number has a floor and no ceiling: skip from 0, take from 1, the two lengths from 0', () => {
        expect(RECIPE_MINIMUMS).toEqual({ skip: 0, take: 1, minSeconds: 0, maxSeconds: 0 })
        expect(Object.keys(RECIPE_MINIMUMS).sort()).toEqual(Object.keys(RECIPE_DEFAULTS).filter(block => typeof RECIPE_DEFAULTS[block] === 'number').sort())
    })

    it('F102 REQ-04: what the old ceilings refused is taken (take 11, skip 11, skip 10 with take 6, 301 and 1801 seconds)', () => {
        expect(taken({ take: 11 })).toMatchObject({ ok: true, definition: { take: 11 } })
        expect(taken({ skip: 11 })).toMatchObject({ ok: true, definition: { skip: 11 } })
        expect(taken({ skip: 10, take: 6 })).toMatchObject({ ok: true, definition: { skip: 10, take: 6 } })
        expect(taken({ minSeconds: 301 })).toMatchObject({ ok: true, definition: { minSeconds: 301 } })
        expect(taken({ maxSeconds: 1801 })).toMatchObject({ ok: true, definition: { maxSeconds: 1801 } })
    })

    it('F102 REQ-04: far past them too (skip 40 and take 60; an hour as the shortest, three as the longest)', () => {
        expect(taken({ skip: 40, take: 60 })).toMatchObject({ ok: true, definition: { skip: 40, take: 60 } })
        expect(taken({ minSeconds: 3600, maxSeconds: 10800 })).toMatchObject({ ok: true, definition: { minSeconds: 3600, maxSeconds: 10800 } })
        expect(taken({ take: Number.MAX_SAFE_INTEGER }).ok).toBe(true)
    })

    it('under the floor is refused: take 0, and any negative number', () => {
        expect(refusedFor({ take: 0 })).toEqual(['take:out_of_limits'])
        expect(refusedFor({ take: -3 })).toEqual(['take:out_of_limits'])
        expect(refusedFor({ skip: -1 })).toEqual(['skip:out_of_limits'])
        expect(refusedFor({ minSeconds: -1 })).toEqual(['minSeconds:out_of_limits'])
        expect(refusedFor({ maxSeconds: -1 })).toEqual(['maxSeconds:out_of_limits'])
    })

    it('REQ-13, the ONE rule left between two blocks: with both exclusions on, the longest kept is greater than the shortest', () => {
        expect(taken({ minSeconds: 120, maxSeconds: 121 }).ok).toBe(true)
        expect(taken({ minSeconds: 0, maxSeconds: 60 }).ok).toBe(true)
        expect(taken({ minSeconds: 120, maxSeconds: 0 }).ok).toBe(true)
        expect(refusedFor({ minSeconds: 120, maxSeconds: 120 })).toEqual(['maxSeconds>minSeconds:out_of_limits'])
        expect(refusedFor({ minSeconds: 200, maxSeconds: 150 })).toEqual(['maxSeconds>minSeconds:out_of_limits'])
        expect(refusedFor({ minSeconds: 7200, maxSeconds: 3600 })).toEqual(['maxSeconds>minSeconds:out_of_limits'])
        expect(refusedFor({ maxSeconds: 90.5 })).toEqual(['maxSeconds:not_whole_number'])
    })

    it('the technical guard: a number JavaScript does not hold exactly is not a whole number (Infinity, NaN, past 2^53)', () => {
        expect(refusedFor({ take: Infinity })).toEqual(['take:not_whole_number'])
        expect(refusedFor({ skip: NaN })).toEqual(['skip:not_whole_number'])
        expect(refusedFor({ take: 2 ** 53 })).toEqual(['take:not_whole_number'])
        expect(refusedFor({ maxSeconds: 1e300 })).toEqual(['maxSeconds:not_whole_number'])
    })

    it('a number that is not a whole number is refused', () => {
        expect(refusedFor({ skip: 2.5 })).toEqual(['skip:not_whole_number'])
        expect(refusedFor({ take: '3' })).toEqual(['take:not_whole_number'])
    })

    it('a word out of the vocabulary is refused, the shuffle among them', () => {
        expect(refusedFor({ source: 'lastfm' })).toEqual(['source:not_in_vocabulary'])
        expect(refusedFor({ direction: 'middle' })).toEqual(['direction:not_in_vocabulary'])
        expect(refusedFor({ grouping: 'shuffle' })).toEqual(['grouping:not_in_vocabulary'])
    })

    it('a block that does not exist is refused (the rule «no data never counts» and the tie-break are fixed, not blocks)', () => {
        expect(refusedFor({ countsTracksWithoutData: true })).toEqual(['countsTracksWithoutData:unknown_block'])
        expect(refusedFor({ tieBreak: 'rating' })).toEqual(['tieBreak:unknown_block'])
    })

    it('what is not a map is refused', () => {
        expect(refusedFor(null)).toEqual(['definition:not_a_map'])
        expect(refusedFor([])).toEqual(['definition:not_a_map'])
    })
})
