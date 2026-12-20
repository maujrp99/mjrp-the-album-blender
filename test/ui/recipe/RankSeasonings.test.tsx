/**
 * F115 (S-88): step 4 «Season It!» - the groupings on offer and the two seasonings of «By Ranking», «Spread the artists» and «Tracks per
 * block», as the person sees and presses them.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { Seasonings, roundsSayOf, type RecipeOfSteps } from '../../../public/js/ui/recipe/RecipeSteps'
import { DEFAULT_CHOICES, ingredientsOf, type Choices } from '../../../public/js/models/recipeIngredients.js'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const TOP_N: RecipeOfSteps = { id: 'top-n-popular', shown: ingredientsOf('top-n-popular'), skipRange: null, base: { source: 'spotify', direction: 'top', byDuration: false }, definition: null }

describe('the grouping of step 4 (F115)', () => {
    let root: Root
    let onChange: ReturnType<typeof vi.fn>
    const $ = (selector: string) => document.querySelector<HTMLElement>(selector)
    const all = (selector: string) => [...document.querySelectorAll<HTMLElement>(selector)]
    const draw = async (choices: Partial<Choices>, recipe: RecipeOfSteps = TOP_N) => {
        await act(async () => { root.render(<Seasonings recipe={recipe} choices={{ ...DEFAULT_CHOICES, ...choices } as Choices} onChange={onChange} />) })
    }
    const press = (selector: string) => act(async () => { $(selector)!.click() })

    beforeEach(() => {
        document.body.innerHTML = ''
        root = createRoot(document.body.appendChild(document.createElement('div')))
        onChange = vi.fn()
    })
    afterEach(async () => { await act(async () => { root.unmount() }) })

    it('offers «By Album», «By Ranking» and «Shuffle»: no «By Artist then By Rank», no «Balanced Interleave»', async () => {
        await draw({})
        expect(all('.blend-grouping-btn').map(button => button.dataset.grouping)).toEqual(['by_album', 'flat_ranked', 'shuffle'])
        expect($('.blend-grouping-btn[data-grouping="by_album"]')!.textContent).toContain('Series order, best tracks first')
    })

    it('shows the seasonings only under «By Ranking»', async () => {
        await draw({ groupingStrategy: 'by_album' })
        expect($('[data-rank-seasonings]')).toBeNull()
        await draw({ groupingStrategy: 'flat_ranked' })
        expect($('[data-rank-seasonings]')).not.toBeNull()
    })

    it('«Spread the artists» is a switch that turns on and off', async () => {
        await draw({ groupingStrategy: 'flat_ranked' })
        expect($('.blend-spread-btn')!.getAttribute('aria-checked')).toBe('false')
        await press('.blend-spread-btn')
        expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ groupingStrategy: 'flat_ranked', spreadArtists: true }))
        await draw({ groupingStrategy: 'flat_ranked', spreadArtists: true })
        expect($('.blend-spread-btn')!.getAttribute('aria-checked')).toBe('true')
    })

    it('«Tracks per block» goes from 1 to the top chosen and says the rounds', async () => {
        await draw({ groupingStrategy: 'flat_ranked', trackCount: 10, blockSize: 3 })
        expect(all('.blend-block-size-btn').map(button => button.textContent)).toEqual(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'])
        expect($('.blend-block-size-btn[aria-pressed="true"]')!.textContent).toBe('3')
        expect($('[data-block-says]')!.textContent).toBe('1–3, then 4–6, then 7–10 of each album')
        await press('.blend-block-size-btn[data-block="5"]')
        expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ blockSize: 5 }))
    })

    it('a top of 1 has no blocks to choose; a block bigger than the top shows as the top', async () => {
        await draw({ groupingStrategy: 'flat_ranked', trackCount: 1 })
        expect($('[data-block-size]')).toBeNull()
        await draw({ groupingStrategy: 'flat_ranked', trackCount: 3, blockSize: 9 })
        expect($('.blend-block-size-btn[aria-pressed="true"]')!.textContent).toBe('3')
    })

    it('never more than 10 blocks on offer (F118, S-91): a top of 99 offers 1 to 10, and a block asked above 10 shows as 10', async () => {
        await draw({ groupingStrategy: 'flat_ranked', trackCount: 99, blockSize: 25 })
        expect(all('.blend-block-size-btn').map(button => button.textContent)).toEqual(['1', '2', '3', '4', '5', '6', '7', '8', '9', '10'])
        expect($('.blend-block-size-btn[aria-pressed="true"]')!.textContent).toBe('10')
    })

    it('a recipe made of blocks offers blocks up to its own take', async () => {
        const deepCuts: RecipeOfSteps = { ...TOP_N, id: 'deep-cuts', shown: ingredientsOf('deep-cuts'), definition: { skip: 3, take: 3 } }
        await draw({ groupingStrategy: 'flat_ranked', trackCount: 10 }, deepCuts)
        expect(all('.blend-block-size-btn').map(button => button.textContent)).toEqual(['1', '2', '3'])
    })

    it('the rounds in words: four at most, then «…»', () => {
        expect(roundsSayOf(10, 5)).toBe('1–5, then 6–10 of each album')
        expect(roundsSayOf(10, 1)).toBe('1, then 2, then 3, then 4, then … of each album')
    })
})
