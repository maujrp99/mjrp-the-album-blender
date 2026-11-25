/**
 * F93 (REQ-01, REQ-05): the save of the switches by the Painel. One key at a time over the live document, with the next
 * rev and the earlier value kept; the same value changes nothing; another rev is a conflict; a key out of the closed list
 * never reaches the database.
 */
import { describe, it, expect } from 'vitest'
import { PublishedSiteRepository } from '../../../shared/data/PublishedSiteRepository.js'
import { buildSwitchesSave } from '../../../shared/content/switches.js'

function storeWith(documents = {}) {
    const data = new Map(Object.entries(documents))
    const snapshot = (path) => ({ exists: () => data.has(path), data: () => data.get(path) })
    const store = {
        db: {}, data,
        doc: (db, collection, id) => ({ path: `${collection}/${id}` }),
        getDoc: async (ref) => snapshot(ref.path),
        serverTimestamp: () => 'now',
        runTransaction: async (db, body) => {
            const writes = []
            const result = await body({ get: async (ref) => snapshot(ref.path), set: (ref, value) => writes.push([ref.path, value]) })
            writes.forEach(([path, value]) => data.set(path, value))
            return result
        }
    }
    return store
}

describe('buildSwitchesSave', () => {
    it('the first save is rev 1, with the key asked and nothing before it', () => {
        expect(buildSwitchesSave(null, { discogsValues: true })).toEqual({
            data: { _schemaVersion: 1, rev: 1, switches: { discogsValues: true }, previous: { discogsValues: null } }, changed: ['discogsValues']
        })
    })

    it('keeps the other keys, follows the rev, and keeps the earlier value only of what changed', () => {
        const live = { _schemaVersion: 1, rev: 4, switches: { discogsValues: true, usageMeasurement: false }, previous: { usageMeasurement: true } }
        expect(buildSwitchesSave(live, { discogsValues: false, usageMeasurement: false })).toEqual({
            data: { _schemaVersion: 1, rev: 5, switches: { discogsValues: false, usageMeasurement: false }, previous: { discogsValues: true } }, changed: ['discogsValues']
        })
    })

    it('a stored key the validator refuses is left out, and the version of the shape never goes down', () => {
        const live = { _schemaVersion: 3, rev: 1, switches: { discogsValues: 'yes', madeUp: true, portugueseForAll: true } }
        expect(buildSwitchesSave(live, { discogsValues: true }).data).toEqual({ _schemaVersion: 3, rev: 2, switches: { portugueseForAll: true, discogsValues: true }, previous: { discogsValues: null } })
    })

    it('a key out of the list, or not true or false, is refused before anything is built', () => {
        expect(() => buildSwitchesSave(null, { madeUp: true })).toThrow(/madeUp \(unknown_key\)/)
        expect(() => buildSwitchesSave(null, { discogsValues: 'yes' })).toThrow(/discogsValues \(not_boolean\)/)
    })
})

describe('PublishedSiteRepository.saveSwitches', () => {
    it('writes published/site and who saved, in one transaction', async () => {
        const store = storeWith({ 'published/site': { _schemaVersion: 1, rev: 2, switches: { discogsValues: true } } })
        const answer = await new PublishedSiteRepository(store).saveSwitches({ loadedRev: 2, switches: { discogsValues: false }, updatedBy: 'owner' })
        expect(answer).toEqual({ status: 'saved', rev: 3, switches: { discogsValues: false } })
        expect(store.data.get('published/site')).toEqual({ _schemaVersion: 1, rev: 3, switches: { discogsValues: false }, previous: { discogsValues: true } })
        expect(store.data.get('cmsWork/save_site')).toEqual({ _schemaVersion: 1, doc: 'site', rev: 3, keys: ['discogsValues'], updatedBy: 'owner', updatedAt: 'now' })
    })

    it('the value it already has changes nothing; another rev than the one loaded is a conflict with what is live', async () => {
        const store = storeWith({ 'published/site': { _schemaVersion: 1, rev: 5, switches: { discogsValues: true, usageMeasurement: false } } })
        const repository = new PublishedSiteRepository(store)
        expect(await repository.saveSwitches({ loadedRev: 1, switches: { discogsValues: true }, updatedBy: 'owner' })).toEqual({ status: 'unchanged', rev: 5, switches: { discogsValues: true, usageMeasurement: false } })
        expect(await repository.saveSwitches({ loadedRev: 4, switches: { discogsValues: false }, updatedBy: 'owner' })).toEqual({ status: 'conflict', rev: 5, switches: { discogsValues: true, usageMeasurement: false } })
        expect(store.data.get('published/site').rev).toBe(5)
        expect(store.data.has('cmsWork/save_site')).toBe(false)
    })

    it('no document yet: the first save creates it at rev 1', async () => {
        const store = storeWith()
        expect(await new PublishedSiteRepository(store).saveSwitches({ loadedRev: 0, switches: { usageMeasurement: false }, updatedBy: 'owner' })).toEqual({ status: 'saved', rev: 1, switches: { usageMeasurement: false } })
    })

    it('refuses a save with nobody behind it, and a key out of the list', async () => {
        const repository = new PublishedSiteRepository(storeWith())
        await expect(repository.saveSwitches({ loadedRev: 0, switches: { discogsValues: true }, updatedBy: '' })).rejects.toThrow(/updatedBy/)
        await expect(repository.saveSwitches({ loadedRev: 0, switches: { madeUp: true }, updatedBy: 'owner' })).rejects.toThrow(/unknown_key/)
    })
})
