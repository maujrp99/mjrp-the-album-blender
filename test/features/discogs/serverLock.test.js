/**
 * F93 (REQ-08): the question to the server about the Discogs values, as the gate of the features asks it. On, off and the
 * server's own «unknown» are told apart; a call with no answer is unknown, never off; a visitor is never asked for.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('../../../public/js/api/serverFetch.js', () => ({ serverFetch: vi.fn() }))
vi.mock('../../../public/js/api/paidRoutes.js', () => ({ mayUsePaidRoutes: () => true }))

import { discogsOnTheServer } from '../../../public/js/features/discogs/serverLock.js'

const failed = (code) => ({ kind: 'failed', code, retryable: false, status: 500, hold: null })
const ask = (answer, mayAsk = () => true) => {
    const api = { valueSources: vi.fn(async () => answer) }
    return { api, said: discogsOnTheServer(api, mayAsk)() }
}

beforeEach(() => vi.spyOn(console, 'warn').mockImplementation(() => { }))

describe('the Discogs values, as the server says them', () => {
    it('on, off and unknown are what the server said', async () => {
        for (const state of ['on', 'off', 'unknown']) expect(await ask({ kind: 'found', data: { discogs: state } }).said).toBe(state)
    })

    it('anything else is unknown, never off: a failure, a server that does not know the route, an answer with no field', async () => {
        expect(await ask(failed('no_answer')).said).toBe('unknown')
        expect(await ask({ kind: 'legacy', body: '<html>' }).said).toBe('unknown')
        expect(await ask({ kind: 'found', data: null }).said).toBe('unknown')
        expect(console.warn).toHaveBeenCalled()
    })

    it('a visitor is not asked for: the route answers only to a person with an account', async () => {
        const { api, said } = ask({ kind: 'found', data: { discogs: 'on' } }, () => false)
        expect(await said).toBe('off')
        expect(api.valueSources).not.toHaveBeenCalled()
    })
})
