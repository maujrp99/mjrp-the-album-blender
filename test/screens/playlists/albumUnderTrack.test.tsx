/**
 * F107 (REQ-01): on the playlists screen each track says, under its title, the album it came from and its year («Jailbreak · 1976»):
 * smaller, italic and grey, in the column of the title, the badges at the right of that second line. Without a known year only the album.
 * The year is read from the albums the series already has loaded (no call to the network); a row of another screen is the row of before.
 */
import { describe, it, expect, afterEach } from 'vitest'
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { TrackRow } from '../../../public/js/ui/TrackRow'
import { PlaylistCards } from '../../../public/js/screens/playlists/PlaylistCards'
import { PhonePlaylists } from '../../../public/js/screens/playlists/PhoneParts'
import { albumLineOf } from '../../../public/js/screens/playlists/text'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

const host = document.createElement('div')
const root = createRoot(host)
const none = () => {}
const actions = { removeTrack: none, deletePlaylist: none, renamePlaylist: none }
const albums = [{ id: 'a-jailbreak', title: 'Jailbreak', year: 1976 }, { id: 'a-fighting', title: 'Fighting', year: '1975' }, { id: 'a-nightlife', title: 'Nightlife' }]
const playlists = [{
    title: 'P1', tracks: [
        { id: 't1', title: 'The Boys Are Back in Town', artist: 'Thin Lizzy', album: 'Jailbreak', originAlbumId: 'a-jailbreak', duration: 267, rank: 1, spotifyRank: 2 },
        { id: 't2', title: 'She Knows', artist: 'Thin Lizzy', album: 'Nightlife', duration: 313 },
        { id: 't3', title: 'A Song of Nowhere', artist: 'Thin Lizzy', album: 'Unknown Album', duration: 100 }
    ]
}]

afterEach(async () => { await act(async () => { root.render(null) }) })

describe('the album and the year of a track, in words', () => {
    it('«album · year» when the album of the series has a year', () => {
        expect(albumLineOf({ album: 'Jailbreak', originAlbumId: 'a-jailbreak' }, albums)).toBe('Jailbreak · 1976')
    })

    it('the album is found by the id the blend marked the track with, or by its title when there is no id', () => {
        expect(albumLineOf({ album: 'Fighting' }, albums)).toBe('Fighting · 1975')
        expect(albumLineOf({ album: ' fighting ' }, albums)).toBe('fighting · 1975')
        expect(albumLineOf({ album: 'Jailbreak (Deluxe)', _originAlbumId: 'a-jailbreak' }, albums)).toBe('Jailbreak (Deluxe) · 1976')
    })

    it('only the album without a known year: the album has none, or the albums are not loaded', () => {
        expect(albumLineOf({ album: 'Nightlife' }, albums)).toBe('Nightlife')
        expect(albumLineOf({ album: 'Jailbreak', originAlbumId: 'a-jailbreak' }, [])).toBe('Jailbreak')
        expect(albumLineOf({ album: 'Jailbreak' })).toBe('Jailbreak')
        expect(albumLineOf({ album: 'Odd', originAlbumId: 'x' }, [{ id: 'x', title: 'Odd', year: 0 }])).toBe('Odd')
    })

    it('nothing when the track knows no album', () => {
        expect(albumLineOf({ title: 'T' }, albums)).toBe('')
        expect(albumLineOf({ album: 'Unknown Album' }, albums)).toBe('')
        expect(albumLineOf(undefined, albums)).toBe('')
    })

    it('a track that knows only where it came from takes the name of that album', () => {
        expect(albumLineOf({ title: 'T', originAlbumId: 'a-jailbreak' }, albums)).toBe('Jailbreak · 1976')
    })
})

describe('the row of a track on the cards of the playlists screen (the computer)', () => {
    const rows = async (given = albums) => {
        await act(async () => { root.render(<PlaylistCards playlists={playlists} batchName="" albums={given} actions={actions} />) })
        return [...host.querySelectorAll<HTMLElement>('.track-row')]
    }
    const lineOf = (row: HTMLElement) => row.querySelector<HTMLElement>('.track-album')

    it('with the year: «Jailbreak · 1976» under the title, small, italic and grey', async () => {
        const line = lineOf((await rows())[0])!
        expect(line.textContent).toBe('Jailbreak · 1976')
        expect(line.getAttribute('title')).toBe('Jailbreak · 1976')
        const classes = line.className.split(/\s+/)
        expect(classes).toEqual(expect.arrayContaining(['italic', 'text-[#a0a0a8]', 'truncate', 'min-w-0']))
        // 12 px: the second line of the row is `text-xs`
        expect(line.parentElement!.className.split(/\s+/)).toContain('text-xs')
    })

    it('without the year: only the album', async () => {
        expect(lineOf((await rows())[1])!.textContent).toBe('Nightlife')
        expect(lineOf((await rows([]))[0])!.textContent).toBe('Jailbreak')
    })

    it('the line is in the column of the title, after it and before the badges, which stay at the right of the second line', async () => {
        const row = (await rows())[0]
        const [first, second] = [...row.querySelector('.flex-col')!.children] as HTMLElement[]
        expect(first.textContent).toBe('1The Boys Are Back in Town4:27')
        expect(second.firstElementChild).toBe(lineOf(row))
        expect(lineOf(row)!.className.split(/\s+/)).toEqual(expect.arrayContaining(['ml-8', 'flex-1']))
        const badges = second.lastElementChild as HTMLElement
        expect(badges.className.split(/\s+/)).toContain('shrink-0')
        expect([...badges.querySelectorAll('[title]')].map(el => el.textContent)).toEqual(['#1', '#2'])
    })

    it('a track that knows no album has the row of before: no line, the badges alone', async () => {
        const row = (await rows())[2]
        expect(lineOf(row)).toBeNull()
        expect(row.querySelector('.justify-end')).not.toBeNull()
    })

    it('a row that is given no album (every other screen) is the row of before', async () => {
        await act(async () => { root.render(<TrackRow track={playlists[0].tracks[0]} index={1} />) })
        expect(host.querySelector('.track-album')).toBeNull()
        expect(host.querySelector('.justify-end')).not.toBeNull()
    })
})

describe('the row of a track on the phone', () => {
    const subs = async (given = albums) => {
        await act(async () => { root.render(<PhonePlaylists playlists={playlists} albums={given} active={0} lit={null} actions={actions} onShow={none} onTrackOptions={none} onPlaylistOptions={none} />) })
        return [...host.querySelectorAll<HTMLElement>('.phone-track')].map(row => row.querySelector<HTMLElement>('.phone-track__sub'))
    }

    it('with the year: the artist, then «Jailbreak · 1976» in italic', async () => {
        const [first] = await subs()
        expect(first!.textContent).toBe('Thin Lizzy · Jailbreak · 1976')
        expect(first!.querySelector('em.phone-track__album')!.textContent).toBe('Jailbreak · 1976')
    })

    it('without the year only the album; without a known album only the artist', async () => {
        const [, second, third] = await subs()
        expect(second!.textContent).toBe('Thin Lizzy · Nightlife')
        expect(third!.textContent).toBe('Thin Lizzy')
        expect(third!.querySelector('em')).toBeNull()
        expect((await subs([]))[0]!.textContent).toBe('Thin Lizzy · Jailbreak')
    })
})
