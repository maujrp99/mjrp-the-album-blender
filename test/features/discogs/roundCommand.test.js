/**
 * F100 / UAT-344 (F93, NFR-03): the command of the round of «Update values» (start, stop, show the progress, read one album) lives in
 * the module of the Discogs feature; the inventory's controller of values knows the written value, the currency and the totals,
 * and with the switch off it has no command at all.
 */
import fs from 'node:fs'
import { afterEach, describe, expect, it } from 'vitest'
import { InventoryValues } from '../../../public/js/controllers/InventoryValues.js'
import { featureModules } from '../../../public/js/stores/featureModules.js'
import * as discogs from '../../../public/js/features/discogs/parts.js'

afterEach(() => featureModules.set('discogsValues', null))

describe('the command of the round is the feature\'s (UAT-344)', () => {
    it('controllers/InventoryValues.js no longer has updateAll, readOne or stop', () => {
        const source = fs.readFileSync('public/js/controllers/InventoryValues.js', 'utf8')
        for (const name of ['updateAll', 'readOne', 'stop']) expect(source, name).not.toMatch(new RegExp(`^\\s*(async\\s+)?${name}\\(`, 'm'))
        expect(Object.getOwnPropertyNames(InventoryValues.prototype)).not.toEqual(expect.arrayContaining(['updateAll']))
    })

    it('the module gives the command; with the switch off the controller has none', () => {
        expect(Object.keys(discogs.command).sort()).toEqual(['readOne', 'stop', 'updateAll'])
        const values = new InventoryValues({ service: {}, inventory: {}, toast: {}, host: {}, leaving: new AbortController().signal })
        expect(values.command()).toBeNull()
        featureModules.set('discogsValues', { command: discogs.command, run: discogs.run, value: discogs.value })
        expect(values.command()).toBe(discogs.command)
    })
})
