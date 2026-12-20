/**
 * F120 (S-93): «Gêneros» in the Painel. The owner picks a genre, edits the names, families, subgenres, catalogue names and artists
 * in place, and «Publish» checks the whole map and saves it; a map that does not pass is not sent and the Painel says where; a save
 * made on another device in between is not overwritten; the rules not yet published say so.
 */
import { afterEach, describe, expect, it } from 'vitest'
import { PanelShell, type PanelProps } from '../../../public/js/screens/admin/PanelShell'
import { renderScreen, type RenderedScreen } from '../../support/renderScreen'
import { codeGenreMap } from '../../../public/js/screens/admin/genresStore'
import { panelProps, type, type PropsOptions } from './support'

let open: RenderedScreen | null = null
afterEach(async () => { await open?.leave(); open = null })

async function show(options: PropsOptions = {}) {
    const props = panelProps({ section: 'genres', ...options })
    open = await renderScreen<PanelProps>(PanelShell, props, { screen: 'admin' })
    const app = open.app
    const act = open.act
    const click = (selector: string, root: ParentNode = app) => act(() => { (root.querySelector(selector) as HTMLElement).click() })
    const genre = () => app.querySelector('[data-genre]') as HTMLElement
    return { props, app, act, click, genre }
}

const leave = (field: HTMLElement): void => { field.dispatchEvent(new FocusEvent('focusout', { bubbles: true })) }

describe('«Genres» in the Painel (F120)', () => {
    it('is in the side menu before «Switches», opens on Rock with its families, and says the Inventory uses the map of the code', async () => {
        const { app, genre } = await show()
        expect(app.querySelector('.ak-nav a[aria-current="page"]')?.textContent).toBe('Genres')
        expect([...app.querySelectorAll('[data-genre-place]')].map((chip) => chip.getAttribute('data-genre-place'))).toEqual(['rock', 'electronic', 'hiphop', 'brasil', 'others'])
        expect(genre().getAttribute('data-genre')).toBe('rock')
        expect(genre().querySelectorAll('[data-family]')).toHaveLength(6)
        expect(app.querySelector('[data-genres-live]')?.getAttribute('data-genres-live')).toBe('code')
    })

    it('a subgenre renamed and an artist added, then «Publish»: the map saved has them, and the Painel says it is live', async () => {
        const { app, act, click, genre, props } = await show()
        const sub = genre().querySelector('[data-family="rock-raizes"] [data-subgenre="0"]') as HTMLElement
        await act(() => type(sub.querySelector('[data-field="subgenre.name"]') as HTMLInputElement, 'Blues Rock (British)'))
        const artists = sub.querySelector('[data-field="subgenre.artists"]') as HTMLTextAreaElement
        await act(() => type(artists, `${artists.value}\nRory Gallagher`))
        await act(() => leave(artists))
        expect(app.querySelector('.cms-bar')?.getAttribute('data-unsaved')).toBe('1')
        await click('[data-act="save"]')
        const saved = props.genres!.store.saves[0].map.mapped[0].families[0].subgenres[0]
        expect(saved.name).toBe('Blues Rock (British)')
        expect(saved.artists.at(-1)).toBe('Rory Gallagher')
        expect(app.querySelector('[data-genres-save]')?.getAttribute('data-genres-save')).toBe('saved')
        expect(app.querySelector('[data-genres-live]')?.getAttribute('data-genres-live')).toBe('published')
    })

    it('a family and a subgenre added and left with no name: «Publish» sends nothing and says where', async () => {
        const { app, click, genre, props } = await show()
        await click('[data-act="family-add"]')
        expect(genre().querySelectorAll('[data-family]')).toHaveLength(7)
        await click('[data-act="save"]')
        expect(props.genres!.store.saves).toHaveLength(0)
        expect(app.querySelector('[data-genres-save]')?.getAttribute('data-genres-save')).toBe('invalid')
        expect(app.querySelector('[data-genres-save]')?.textContent).toContain('mapped[0].families[6].name')
        await click('[data-act="discard"]')
        expect(genre().querySelectorAll('[data-family]')).toHaveLength(6)
    })

    it('Brasil: its families carry artists, and the four the app names by id cannot be removed', async () => {
        const { click, genre } = await show()
        await click('[data-genre-place="brasil"]')
        expect(genre().getAttribute('data-genre')).toBe('brasil')
        expect(genre().querySelector('[data-family="br-mpb"] [data-field="family.artists"]')).not.toBeNull()
        const remove = (family: string) => genre().querySelector(`[data-family="${family}"] [data-act="remove"][data-what="family"]`) as HTMLButtonElement
        expect(remove('br-rock').disabled).toBe(true)
        expect(remove('br-samba').disabled).toBe(false)
    })

    it('a save made on another device in between is not overwritten: the live map comes in, and the Painel says so', async () => {
        const live = codeGenreMap(); live.others.pop()
        const { app, act, click, props } = await show({ genres: { answer: async () => ({ status: 'conflict', rev: 5, map: live }) } })
        await click('[data-genre-place="others"]')
        await click('[data-act="other-add"]')
        await act(() => type(app.querySelector('[data-genre="others"] li:last-child [data-field="other.name.pt"]') as HTMLInputElement, 'Gospel'))
        await act(() => type(app.querySelector('[data-genre="others"] li:last-child [data-field="other.name.en"]') as HTMLInputElement, 'Gospel'))
        await click('[data-act="save"]')
        expect(props.genres!.store.saves).toHaveLength(1)
        expect(app.querySelector('[data-genres-save]')?.getAttribute('data-genres-save')).toBe('conflict')
        expect(app.querySelectorAll('[data-other]')).toHaveLength(live.others.length)
    })

    it('the database refusing the save (the rules not published yet) is said in words', async () => {
        const refused = Object.assign(new Error('Missing or insufficient permissions.'), { code: 'permission-denied' })
        const { app, act, click, genre } = await show({ genres: { answer: async () => { throw refused } } })
        await act(() => type(genre().querySelector('[data-field="genre.name.pt"]') as HTMLInputElement, 'Rock clássico'))
        await click('[data-act="save"]')
        const said = app.querySelector('[data-genres-save]')
        expect(said?.getAttribute('data-genres-save')).toBe('failed')
        expect(said?.getAttribute('data-reason')).toBe('rules')
    })

    it('a published map older than the code (artists added by the code later): the Painel says so, and «Bring them in» puts them in the map to publish', async () => {
        const older = codeGenreMap()
        const blues = older.mapped[0].families[0].subgenres[0]
        blues.artists = blues.artists.filter((artist) => artist !== 'The Black Keys')
        const { app, click, props } = await show({ genres: { start: { map: older, rev: 2, source: 'published' } } })
        const notice = app.querySelector('[data-genres-from-code]')
        expect(notice?.getAttribute('data-genres-from-code')).toBe('1')
        expect(notice?.textContent).toContain('1 artist')
        await click('[data-act="genres-from-code"]')
        expect(app.querySelector('[data-genres-from-code]')).toBeNull()
        expect(app.querySelector('.cms-bar')?.getAttribute('data-unsaved')).toBe('1')
        await click('[data-act="save"]')
        expect(props.genres!.store.saves[0].map.mapped[0].families[0].subgenres[0].artists).toContain('The Black Keys')
    })
})

