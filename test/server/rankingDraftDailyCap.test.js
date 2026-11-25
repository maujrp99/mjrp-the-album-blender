/**
 * The daily cap of the AI draft route (F99): 50 a day by default (RANKING_DRAFT_CALLS_PER_DAY), counted by the calendar
 * day of America/Sao_Paulo, on top of the 40 an hour. Under, at and over the cap, and the rollover at midnight there.
 */
// @vitest-environment node
import { describe, it, expect, vi, afterEach } from 'vitest'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { buildGuards } = require('../../server/lib/auth/guards.js')
const { REASONS } = require('../../server/lib/services/rankingSourceDraftService.js')

const quiet = () => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn() })
const daily = (env = {}) => buildGuards(env, { logger: quiet() }).rankingDraft[1]

function knock (limiter, uid = 'owner-uid') {
    const out = { passed: false, status: null, body: null, headers: {} }
    const res = {
        status (code) { out.status = code; return this },
        set (name, value) { out.headers[name] = value; return this },
        setHeader (name, value) { out.headers[name] = value; return this },
        json (body) { out.body = body; return this },
        send (body) { out.body = body; return this }
    }
    limiter({ user: { uid } }, res, () => { out.passed = true })
    return out
}

// 2026-11-25 12:00 in Sao Paulo (UTC-3)
const NOON = Date.parse('2026-11-25T15:00:00Z')

describe('the daily cap of the ranking source draft', () => {
    afterEach(() => vi.useRealTimers())

    it('has its own name and 50 a day by default', () => {
        expect(REASONS.DAILY_LIMIT).toBe('daily-draft-limit-reached')
        vi.useFakeTimers({ now: NOON })
        const limiter = daily()
        const results = Array.from({ length: 51 }, () => knock(limiter).passed)
        expect(results.filter(Boolean)).toHaveLength(50)
        expect(results[49]).toBe(true)
        expect(results[50]).toBe(false)
    })

    it('under the cap and at the cap the call passes; over it: 429 with the named reason and the wait until midnight there', () => {
        vi.useFakeTimers({ now: NOON })
        const limiter = daily({ RANKING_DRAFT_CALLS_PER_DAY: '3' })
        expect([1, 2].map(() => knock(limiter).passed)).toEqual([true, true]) // under
        expect(knock(limiter).passed).toBe(true) // at the cap: the third and last
        const over = knock(limiter)
        expect(over.passed).toBe(false)
        expect(over.status).toBe(429)
        expect(JSON.stringify(over.body)).toContain('daily-draft-limit-reached')
        expect(JSON.stringify(over.body)).toContain('rate_limited')
        expect(Number(over.headers['Retry-After'])).toBe(12 * 3600) // 12:00 -> 24:00 in Sao Paulo
    })

    it('counts each person on their own', () => {
        vi.useFakeTimers({ now: NOON })
        const limiter = daily({ RANKING_DRAFT_CALLS_PER_DAY: '1' })
        expect(knock(limiter, 'a').passed).toBe(true)
        expect(knock(limiter, 'a').passed).toBe(false)
        expect(knock(limiter, 'b').passed).toBe(true)
    })

    it('starts again at midnight of America/Sao_Paulo, not 24 hours after the first call', () => {
        vi.useFakeTimers({ now: Date.parse('2026-11-26T02:30:00Z') }) // 23:30 of the 25th there (already the 26th in UTC)
        const limiter = daily({ RANKING_DRAFT_CALLS_PER_DAY: '1' })
        expect(knock(limiter).passed).toBe(true)
        expect(knock(limiter).passed).toBe(false)
        vi.setSystemTime(Date.parse('2026-11-26T02:59:59Z')) // 23:59:59 there: still the same day
        expect(knock(limiter).passed).toBe(false)
        vi.setSystemTime(Date.parse('2026-11-26T03:00:00Z')) // 00:00:00 of the 26th there
        expect(knock(limiter).passed).toBe(true)
        expect(knock(limiter).passed).toBe(false)
    })

    it('does not roll over at midnight UTC, which is 21:00 there', () => {
        vi.useFakeTimers({ now: Date.parse('2026-11-25T23:59:00Z') })
        const limiter = daily({ RANKING_DRAFT_CALLS_PER_DAY: '1' })
        expect(knock(limiter).passed).toBe(true)
        vi.setSystemTime(Date.parse('2026-11-26T00:01:00Z'))
        expect(knock(limiter).passed).toBe(false)
    })

    it('runs after the hourly limit, so a call refused by the hour does not spend the day', () => {
        vi.useFakeTimers({ now: NOON })
        const [hourly, perDay] = buildGuards({ RANKING_DRAFT_CALLS_PER_HOUR: '1', RANKING_DRAFT_CALLS_PER_DAY: '2' }, { logger: quiet() }).rankingDraft
        const through = () => { const first = knock(hourly); return first.passed ? knock(perDay).passed : false }
        expect([through(), through(), through()]).toEqual([true, false, false])
        vi.setSystemTime(NOON + 61 * 60 * 1000)
        expect(through()).toBe(true) // the day still had one left: the refused call did not spend it
        vi.setSystemTime(NOON + 122 * 60 * 1000)
        expect(through()).toBe(false) // the day is over
    })
})
