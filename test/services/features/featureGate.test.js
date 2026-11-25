/**
 * F93 (REQ-03, REQ-06, REQ-07, REQ-09; NFR-03): the gate of the features with a switch. A feature that is not on is never
 * imported; the copy kept in the browser only turns off; «unknown» is not «off»; the measurement of use follows the build
 * and the CMS only turns it off; «Portuguese for everybody» stays closed with no reading; the Discogs values ask the server.
 */
import { describe, it, expect, vi } from 'vitest'
import { createFeatureGate, cmsSays } from '../../../public/js/services/features/featureGate.js'

const read = (values) => ({ values, source: 'published', reason: 'read', rejected: [] })
const copy = (values) => ({ values, source: 'copy', reason: 'copy', rejected: [] })
const none = (reason) => ({ values: {}, source: 'none', reason, rejected: [] })

function gateWith({ switches, server = 'on', build = true, settled = async () => { } } = {}) {
    const loads = { discogsValues: vi.fn(async () => ({ name: 'discogs' })), usageMeasurement: vi.fn(async () => ({ name: 'usage' })) }
    const ask = vi.fn(async () => (typeof server === 'function' ? server() : server))
    const logger = { warn: vi.fn() }
    const gate = createFeatureGate({
        registry: {
            discogsValues: { id: 'discogsValues', load: loads.discogsValues },
            usageMeasurement: { id: 'usageMeasurement', load: loads.usageMeasurement },
            portugueseForAll: { id: 'portugueseForAll', load: null }
        },
        switches: typeof switches === 'function' ? switches : () => switches,
        settled, askServer: { discogsValues: ask }, buildSays: { usageMeasurement: () => build }, logger
    })
    return { gate, loads, ask, logger }
}

describe('what the CMS says of a key', () => {
    it('false is off, read or in the copy; true counts only when READ; no document is the default; no reading is unknown, with its reason', () => {
        expect(cmsSays('discogsValues', read({ discogsValues: false }))).toEqual({ state: 'off', reason: 'cms_off' })
        expect(cmsSays('discogsValues', copy({ discogsValues: false }))).toEqual({ state: 'off', reason: 'cms_off_copy' })
        expect(cmsSays('discogsValues', read({ discogsValues: true }))).toEqual({ state: 'on', reason: 'cms_on' })
        expect(cmsSays('discogsValues', copy({ discogsValues: true }))).toEqual({ state: 'unknown', reason: 'copy' })
        expect(cmsSays('discogsValues', read({}))).toEqual({ state: 'off', reason: 'cms_default' })
        expect(cmsSays('usageMeasurement', read({}))).toEqual({ state: 'on', reason: 'cms_on' })
        expect(cmsSays('discogsValues', none('not_found'))).toEqual({ state: 'off', reason: 'cms_default' })
        for (const reason of ['not_read', 'timeout', 'failed', 'bad_document']) expect(cmsSays('discogsValues', none(reason))).toEqual({ state: 'unknown', reason })
    })
})

describe('the Discogs values: the CMS and the server, two locks (REQ-06, REQ-08)', () => {
    it('off in the CMS: no module, and the server is not even asked; the same from the copy of who already visited', async () => {
        for (const switches of [read({ discogsValues: false }), copy({ discogsValues: false })]) {
            const { gate, loads, ask } = gateWith({ switches })
            expect(await gate.load('discogsValues')).toBeNull()
            expect(loads.discogsValues).not.toHaveBeenCalled()
            expect(ask).not.toHaveBeenCalled()
            expect(gate.state('discogsValues').state).toBe('off')
        }
    })

    it('on in the CMS and on at the server: the module is imported, once per ask', async () => {
        const { gate, loads } = gateWith({ switches: read({ discogsValues: true }), server: 'on' })
        expect(await gate.load('discogsValues')).toEqual({ name: 'discogs' })
        expect(loads.discogsValues).toHaveBeenCalledTimes(1)
        expect(gate.state('discogsValues')).toEqual({ state: 'on', reason: 'both_locks' })
    })

    it('each answer of the server that is not «on» imports nothing: off, its own «unknown», no answer, a throw', async () => {
        const cases = [['off', 'off', 'server_off'], ['unknown', 'unknown', 'server_unknown'], [null, 'unknown', 'server_no_answer'], [() => { throw new Error('down') }, 'unknown', 'server_no_answer']]
        for (const [server, state, reason] of cases) {
            const { gate, loads, logger } = gateWith({ switches: read({ discogsValues: true }), server })
            expect(await gate.load('discogsValues')).toBeNull()
            expect(loads.discogsValues).not.toHaveBeenCalled()
            expect(gate.state('discogsValues')).toEqual({ state, reason })
            // unknown is never silent, and never said as off
            expect(logger.warn.mock.calls.length > 0).toBe(state === 'unknown')
        }
    })

    it('the copy never turns it on: «true» in the copy with the database out asks the server, which decides', async () => {
        const offline = { ...copy({}), reason: 'failed' } // what the reader holds: the copy's «true» was dropped, the read failed
        const refused = gateWith({ switches: offline, server: 'off' })
        expect(await refused.gate.load('discogsValues')).toBeNull()
        expect(refused.loads.discogsValues).not.toHaveBeenCalled()
        const allowed = gateWith({ switches: offline, server: 'on' })
        expect(await allowed.gate.load('discogsValues')).toEqual({ name: 'discogs' })
        expect(allowed.gate.state('discogsValues')).toEqual({ state: 'on', reason: 'server_on' })
    })

    it('before the server is asked, «on» in the CMS alone is not on', () => {
        const { gate } = gateWith({ switches: read({ discogsValues: true }) })
        expect(gate.state('discogsValues')).toEqual({ state: 'unknown', reason: 'server_not_asked' })
    })

    it('waits for the first read of the switches before deciding', async () => {
        let now = none('not_read')
        let end
        const settled = () => new Promise(resolve => { end = resolve })
        const { gate, loads, ask } = gateWith({ switches: () => now, settled })
        const asked = gate.load('discogsValues')
        await Promise.resolve()
        expect(ask).not.toHaveBeenCalled()
        now = read({ discogsValues: false })
        end()
        expect(await asked).toBeNull()
        expect(ask).not.toHaveBeenCalled()
        expect(loads.discogsValues).not.toHaveBeenCalled()
    })

    it('a module that does not come is null, said in the console, never a throw', async () => {
        const { gate, loads, logger } = gateWith({ switches: read({ discogsValues: true }) })
        loads.discogsValues.mockRejectedValueOnce(new Error('offline'))
        expect(await gate.load('discogsValues')).toBeNull()
        expect(logger.warn).toHaveBeenCalled()
    })
})

describe('the measurement of use: follows the build, the CMS only turns it off (REQ-07)', () => {
    it('no reading and no copy: the build decides, with no waiting for the read', async () => {
        const never = () => new Promise(() => { })
        const on = gateWith({ switches: none('not_read'), build: true, settled: never })
        expect(await on.gate.load('usageMeasurement')).toEqual({ name: 'usage' })
        const off = gateWith({ switches: none('failed'), build: false, settled: never })
        expect(await off.gate.load('usageMeasurement')).toBeNull()
        expect(off.loads.usageMeasurement).not.toHaveBeenCalled()
    })

    it('turned off in the CMS, read or in the copy: off at once, whatever the build says', async () => {
        for (const switches of [read({ usageMeasurement: false }), copy({ usageMeasurement: false })]) {
            const { gate, loads } = gateWith({ switches, build: true })
            expect(gate.turnedOff('usageMeasurement')).toBe(true)
            expect(await gate.load('usageMeasurement')).toBeNull()
            expect(loads.usageMeasurement).not.toHaveBeenCalled()
        }
    })

    it('«on» in the CMS never turns on a build that has it off', async () => {
        const { gate, loads } = gateWith({ switches: read({ usageMeasurement: true }), build: false })
        expect(await gate.load('usageMeasurement')).toBeNull()
        expect(loads.usageMeasurement).not.toHaveBeenCalled()
    })
})

describe('«Portuguese for everybody»: closed without a reading (REQ-06)', () => {
    it('on only when read as on; no reading, no copy, no document: closed', async () => {
        expect((await gateWith({ switches: read({ portugueseForAll: true }) }).gate.resolve('portugueseForAll')).state).toBe('on')
        for (const switches of [none('not_read'), none('failed'), none('not_found'), copy({}), read({})]) {
            expect((await gateWith({ switches }).gate.resolve('portugueseForAll')).state).toBe('off')
        }
        expect(await gateWith({ switches: read({ portugueseForAll: true }) }).gate.load('portugueseForAll')).toBeNull() // no module of its own
    })
})

describe('the gate itself', () => {
    it('refuses a feature that is not in the registry and in the closed list', async () => {
        const { gate } = gateWith({ switches: read({}) })
        expect(() => gate.state('madeUp')).toThrow(/not a feature with a switch/)
        await expect(gate.load('madeUp')).rejects.toThrow(/not a feature with a switch/)
    })

    it('tells who listens when a state changes', async () => {
        let server = 'on'
        const { gate } = gateWith({ switches: read({ discogsValues: true }), server: () => server })
        const told = []
        const stop = gate.onChange((id, said) => told.push([id, said.state]))
        await gate.resolve('discogsValues')
        await gate.resolve('discogsValues')
        server = 'off'
        await gate.resolve('discogsValues')
        stop()
        server = 'on'
        await gate.resolve('discogsValues')
        expect(told).toEqual([['discogsValues', 'on'], ['discogsValues', 'off']])
    })
})
