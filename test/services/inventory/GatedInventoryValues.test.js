/**
 * F93 TASK-02 (REQ-03, REQ-09; NFR-03): what the inventory asks about the values, with the Discogs reader behind the gate
 * of the features. With the feature off the reader's module is never in hand and every ask answers what «off» means; the
 * rates of the day (F75, REQ-08) are the inventory's own and work with the feature off.
 */
import { describe, it, expect, vi } from 'vitest'
import { GatedInventoryValues, RATES_KEY } from '../../../public/js/services/inventory/GatedInventoryValues.js'

const NOW = Date.parse('2026-11-20T12:00:00Z')
const failed = (code) => ({ kind: 'failed', code, retryable: false, status: 500, hold: null })

function build({ module = null, rates = null } = {}) {
    const kept = new Map()
    const cache = { kept, get: vi.fn(async (key) => kept.get(key) ?? null), set: vi.fn(async (key, value) => { kept.set(key, value) }) }
    const api = { exchangeRates: vi.fn(async () => rates ?? failed('upstream_failed')) }
    const loadReader = vi.fn(async () => (typeof module === 'function' ? module() : module))
    let clock = NOW
    const values = new GatedInventoryValues({ loadReader, api, cache, inventory: { userId: 'user-1' }, now: () => clock })
    return { values, api, cache, loadReader, tick: (ms) => { clock += ms } }
}

const readerDouble = () => ({
    sellerSettingsMissing: vi.fn(() => true),
    readingsOf: vi.fn(async () => new Map([['a', { kind: 'found' }]])),
    readItem: vi.fn(async () => ({ reading: { kind: 'found' } })),
    readMany: vi.fn(async (items) => ({ total: items.length, read: items.length })),
    keepReadings: vi.fn(async () => 0)
})

describe('the Discogs values behind the gate of the features', () => {
    it('the gate hands no module: off, and every ask answers what off means, with no reader', async () => {
        const { values, loadReader } = build({ module: null })
        expect(await values.sourceState()).toBe('off')
        expect(loadReader).toHaveBeenCalledTimes(1)
        expect(values.sellerSettingsMissing()).toBe(false)
        expect(await values.readingsOf([{ id: 'a' }])).toEqual(new Map())
        expect(await values.readItem({ id: 'a' })).toEqual({ off: true })
        expect(await values.readMany([{ id: 'a' }, { id: 'b' }])).toMatchObject({ total: 2, done: 0, read: 0, stopped: 'off' })
        expect(await values.keepReadings([{ item: { id: 'a' }, reading: {} }])).toBe(1)
    })

    it('the gate hands the module: on, and the asks go to its reader', async () => {
        const reader = readerDouble()
        const { values } = build({ module: { reader } })
        const signal = new AbortController().signal
        expect(await values.sourceState({ signal })).toBe('on')
        expect(values.sellerSettingsMissing()).toBe(true)
        expect((await values.readingsOf([{ id: 'a' }])).get('a')).toEqual({ kind: 'found' })
        expect(await values.readItem({ id: 'a' }, { signal })).toEqual({ reading: { kind: 'found' } })
        expect(reader.readItem).toHaveBeenCalledWith({ id: 'a' }, { signal })
        expect(await values.readMany([{ id: 'a' }])).toEqual({ total: 1, read: 1 })
        expect(await values.keepReadings([])).toBe(0)
    })

    it('asked again for another person, the answer of the gate replaces the one before: on, then off drops the reader', async () => {
        let module = { reader: readerDouble() }
        const { values } = build({ module: () => module })
        expect(await values.sourceState()).toBe('on')
        module = null
        expect(await values.sourceState()).toBe('off')
        expect(await values.readItem({ id: 'a' })).toEqual({ off: true })
    })

    it('whose inventory it is comes from the inventory service', () => {
        expect(build().values.userId).toBe('user-1')
    })
})

describe('the rates of the day (F75, REQ-08): not of Discogs, they work with the feature off', () => {
    const RATES = { kind: 'found', data: { base: 'USD', date: '2026-11-19', rates: { USD: 1, BRL: 5.89, EUR: 0.91, GBP: 0.76 } } }

    it('asked once a day: kept in the browser for the day, asked again the next day', async () => {
        const { values, api, cache, tick, loadReader } = build({ rates: RATES })

        expect(await values.rates()).toEqual({ rates: RATES.data.rates, date: '2026-11-19' })
        await values.rates()
        expect(api.exchangeRates).toHaveBeenCalledTimes(1)
        expect(cache.kept.get(RATES_KEY).day).toBe('2026-11-20')
        expect(loadReader).not.toHaveBeenCalled()

        tick(24 * 60 * 60 * 1000)
        await values.rates()
        expect(api.exchangeRates).toHaveBeenCalledTimes(2)
    })

    it('rates that did not come are null, and nothing is kept: the next opening asks again', async () => {
        vi.spyOn(console, 'warn').mockImplementation(() => { })
        const { values, api, cache } = build()

        expect(await values.rates()).toBe(null)
        expect(cache.set).not.toHaveBeenCalled()
        await values.rates()
        expect(api.exchangeRates).toHaveBeenCalledTimes(2)
    })
})
