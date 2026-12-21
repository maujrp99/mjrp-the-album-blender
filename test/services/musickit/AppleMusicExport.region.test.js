/**
 * F136: the Apple Music export uses only songs the store of the person's ACCOUNT sells, so what was searched and what is exported come
 * from the same store. An id the series keeps from another store (the album was found in the US store, the account is Brazilian) is
 * replaced by the same recording of the person's store (its ISRC), or by a search by name without the edition notes; failing both, the
 * track is named as unavailable in the region, never sent to be dropped in silence.
 */
import { describe, it, expect, beforeEach, vi } from 'vitest'
import { AppleMusicExportService } from '../../../public/js/services/AppleMusicExportService.js'
import { AppleMusicRefusedError } from '../../../public/js/services/musickit/musicKitErrors.js'
import { exportLedger } from '../../../public/js/services/export/exportLedger.js'

vi.mock('../../../public/js/services/usage/track.js', () => ({ track: vi.fn() }))

function storeOf({ sold = [], isrc = {}, search = {} } = {}) {
    const kit = {
        library: [],
        init: vi.fn(async () => { }),
        authorize: vi.fn(async () => { }),
        getStorefront: vi.fn(() => 'br'),
        createOrGetFolder: vi.fn(async () => 'folder-1'),
        availableSongs: vi.fn(async (ids) => new Set(ids.filter(id => sold.includes(id)))),
        sameRecordingInStore: vi.fn(async ({ isrc: code }) => (isrc[code] ? { id: isrc[code] } : null)),
        findTrackFromAlbum: vi.fn(async (title, artist, album) => (search[`${title}|${album}`] ? { id: search[`${title}|${album}`] } : null)),
        createPlaylistInFolder: vi.fn(async (name, trackIds) => { kit.library.push({ name, trackIds }); return { id: `p.${kit.library.length}` } })
    }
    return kit
}

const song = (title, extra) => ({ title, artist: 'Whitesnake', album: 'Lovehunter (Bonus Track Version)', ...extra })
const run = (tracks, musicKit) => AppleMusicExportService.exportPlaylists([{ name: 'Mix', tracks }], { seriesName: 'S', batchName: 'B' }, { musicKit })

describe('the Apple Music export in the store of the account (F136)', () => {
    beforeEach(() => {
        exportLedger.clear()
        vi.spyOn(AppleMusicExportService, 'pause').mockResolvedValue()
        vi.spyOn(console, 'warn').mockImplementation(() => { })
        vi.spyOn(console, 'error').mockImplementation(() => { })
    })

    it('an id the store sells goes as it is; the report names the region', async () => {
        const musicKit = storeOf({ sold: ['1'] })
        const report = await run([song('Medicine Man', { appleMusicId: '1' })], musicKit)
        expect(musicKit.library[0].trackIds).toEqual(['1'])
        expect(report).toMatchObject({ region: 'br', replaced: 0, unavailable: [], notFound: [] })
        expect(musicKit.sameRecordingInStore).not.toHaveBeenCalled()
    })

    it('an id of another store is replaced by the same recording of the person\'s store (its ISRC)', async () => {
        const musicKit = storeOf({ isrc: { GBAYE7900001: '501' } })
        const report = await run([song('Medicine Man', { appleMusicId: '1', isrc: 'GBAYE7900001' })], musicKit)
        expect(musicKit.library[0].trackIds).toEqual(['501'])
        expect(report.replaced).toBe(1)
        expect(musicKit.sameRecordingInStore).toHaveBeenCalledWith({ appleMusicId: '1', isrc: 'GBAYE7900001' })
    })

    it('no same recording: a search by name, with the album WITHOUT its edition notes', async () => {
        const musicKit = storeOf({ search: { 'Medicine Man|Lovehunter': '777' } })
        const report = await run([song('Medicine Man', { appleMusicId: '1' })], musicKit)
        expect(musicKit.findTrackFromAlbum).toHaveBeenCalledWith('Medicine Man', 'Whitesnake', 'Lovehunter', false)
        expect(musicKit.library[0].trackIds).toEqual(['777'])
        expect(report.replaced).toBe(1)
    })

    it('nothing in the person\'s store: the track is named as unavailable in the region, and never sent', async () => {
        const musicKit = storeOf({ sold: ['2'] })
        const report = await run([song('Medicine Man', { appleMusicId: '1' }), song('Love to Keep You Warm', { appleMusicId: '2' })], musicKit)
        expect(musicKit.library[0].trackIds).toEqual(['2'])
        expect(report.unavailable).toEqual(['Whitesnake - Medicine Man'])
        expect(report.notFound).toEqual([])
        expect(report.created).toEqual([{ name: '1. B - Mix', tracks: 1, total: 2, alreadyThere: false }])
    })

    it('the check of the store fails: the ids go as they are, as before', async () => {
        const musicKit = storeOf()
        musicKit.availableSongs.mockRejectedValue(Object.assign(new Error('Service unavailable'), { status: 503 }))
        await run([song('Medicine Man', { appleMusicId: '1' })], musicKit)
        expect(musicKit.library[0].trackIds).toEqual(['1'])
    })

    it('Apple Music refusing the person stops the export, as any refusal does (F98)', async () => {
        const musicKit = storeOf()
        musicKit.availableSongs.mockRejectedValue(new AppleMusicRefusedError('Forbidden'))
        const report = await run([song('Medicine Man', { appleMusicId: '1' })], musicKit)
        expect(report.failure).toEqual({ kind: 'refused' })
        expect(musicKit.library).toEqual([])
    })
})
