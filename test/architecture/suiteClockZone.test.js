/**
 * F64 TASK-09 - the tests run on São Paulo's clock on every machine, whatever the zone of the machine.
 *
 * The screens write dates and hours in the person's local time, and several tests compare them with a fixed text
 * (the pages captured before F83, the stamped name of a batch). On GitHub's runner, in UTC, those texts came out three
 * hours later and the `unit-tests` job failed four times while the same suite passed on the owner's machine.
 * vitest.config.js pins the zone; this test fails if that line goes away and the machine is in another zone
 * (to see it: take the line out and run with `TZ=UTC`).
 */
import { describe, it, expect } from 'vitest'

describe('the clock of the tests', () => {
    it('is São Paulo\'s, not the machine\'s', () => {
        expect(new Intl.DateTimeFormat().resolvedOptions().timeZone).toBe('America/Sao_Paulo')
    })

    it('reads an instant as São Paulo does: three hours behind UTC, the day before when it is late', () => {
        const lateAtNight = new Date('2026-11-20T02:21:00Z')
        expect([lateAtNight.getDate(), lateAtNight.getHours(), lateAtNight.getMinutes()]).toEqual([19, 23, 21])
        expect(lateAtNight.getTimezoneOffset()).toBe(180)
    })
})
