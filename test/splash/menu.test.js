/**
 * F80 (UAT-240, UAT-241): the bar is the menu. One continuous row of bars with five stops, each
 * with its story; signed out a stop scrolls to its story, signed in it goes to its screen of the app;
 * signed in the page shows the menu and only the «Criar» button. On the phone the visitor's «Criar» opens the app (F96):
 * public/splash/visitorDoor.js, test/splash/phoneEntryPage.test.js.
 */
import { describe, it, expect, beforeEach } from 'vitest'
import { MENU, SLOTS, menuHref, barProgress, stopIndex, applyAccount } from '../../public/splash/menu.js'
import { applyMenuOrder, menuIn, paintByStory, startMenuOrder, stretchRead } from '../../public/splash/menuOrder.js'
import { ORDER, TRACKS } from '../../public/splash/splash.js'

describe('the menu', () => {
    it('five items, in the app\'s order, each with its screen', () => {
        expect(MENU.map(m => m.id)).toEqual(['start', 'albums', 'blend', 'playlists', 'inventory'])
        expect(MENU.map(m => m.app)).toEqual(['/start', '/albums', '/blend', '/saved-playlists', '/inventory'])
        expect(MENU.map(m => m.key)).toEqual(['m.start', 'm.albums', 'm.blend', 'm.playlists', 'm.inventory'])
    })

    it('signed out, an item scrolls to its story; signed in, it goes to its screen of the app', () => {
        expect(MENU.map(m => menuHref(m, false))).toEqual(['#start', '#albums', '#blend', '#playlists', '#inventory'])
        expect(MENU.map(m => menuHref(m, true))).toEqual(['/start', '/albums', '/blend', '/saved-playlists', '/inventory'])
    })

    it('every item has a story on the page, in the page\'s order, with the flip between Blend and Playlists', () => {
        expect(ORDER).toEqual(['a1', 'start', 'albums', 'blend', 'flip', 'playlists', 'inventory', 'end'])
        for (const m of MENU) expect(TRACKS[m.id], m.id).toBeDefined()
        expect(TRACKS.playlists.side).toBe('B')
        expect(TRACKS.blend.side).toBe('A')
    })
})

describe('the continuous bar', () => {
    const rows = (tops) => ORDER.map((id, i) => ({ id, top: tops[i], height: 600 }))

    it('every story has its stretch of the bar, from 0 to 1, the five stops one fifth each', () => {
        expect(Object.keys(SLOTS)).toEqual(ORDER)
        expect(SLOTS.start).toEqual([0, 0.2])
        expect(SLOTS.inventory).toEqual([0.8, 1])
        expect(SLOTS.flip).toEqual([0.6, 0.6])
    })

    it('nothing is lit at the top, all of it at the end of the page', () => {
        expect(barProgress(rows([0, 900, 1500, 2100, 2700, 3000, 3600, 4200]), 800, false)).toBe(0)
        expect(barProgress(rows([-5000, -4400, -3800, -3200, -2600, -2300, -1700, -1100]), 800, true)).toBe(1)
    })

    it('inside a story, the bar fills with how far it has been read', () => {
        // the mark is 55% of 800 = 440; «albums» top at 140 → read 300 of 600 = half → 0.2 + 0.1
        const p = barProgress(rows([-3000, -600, 140, 740, 1340, 1640, 2240, 2840]), 800, false)
        expect(p).toBeCloseTo(0.3)
        expect(stopIndex(p)).toBe(1)
    })

    it('the current stop: none at either end, otherwise the fifth the bar is in', () => {
        expect(stopIndex(0)).toBe(-1)
        expect(stopIndex(1)).toBe(-1)
        expect(stopIndex(0.1)).toBe(0)
        expect(stopIndex(0.6)).toBe(3)
        expect(stopIndex(0.99)).toBe(4)
    })
})

describe('signed in or out', () => {
    beforeEach(() => {
        document.documentElement.className = ''
        document.body.innerHTML = MENU.map(m => `<a class="stop" href="#${m.id}" data-for="${m.id}"></a>`).join('')
    })

    it('signed in: the page says so, and the menu goes to the app', () => {
        applyAccount(document, true)
        expect(document.documentElement.classList.contains('in')).toBe(true)
        expect([...document.querySelectorAll('.stop')].map(a => a.getAttribute('href')))
            .toEqual(['/start', '/albums', '/blend', '/saved-playlists', '/inventory'])
    })

    it('signed out (the default): the menu scrolls to the stories', () => {
        applyAccount(document, true)
        applyAccount(document, false)
        expect(document.documentElement.classList.contains('in')).toBe(false)
        expect([...document.querySelectorAll('.stop')].map(a => a.getAttribute('href')))
            .toEqual(['#start', '#albums', '#blend', '#playlists', '#inventory'])
    })
})

describe('the order the owner published (F100, UAT-339)', () => {
    const page = () => {
        document.body.innerHTML = `<nav class="ms" id="ms"><a class="stop" data-for="start"></a><a class="stop" data-for="albums"></a><a class="stop" data-for="blend"></a><a class="stop" data-for="playlists"></a><a class="stop" data-for="inventory"></a><a class="flipmark"></a><div id="eqbar"></div></nav>
            <footer><nav><a class="only-out" href="/start"></a><a class="only-in" data-stop="start"></a><a class="only-in" data-stop="albums"></a><a class="only-in" data-stop="blend"></a><a class="only-in" data-stop="playlists"></a><a class="only-in" data-stop="inventory"></a><a href="/admin"></a></nav></footer>`
        return document
    }
    const bar = (doc) => [...doc.querySelectorAll('#ms .stop')].map(a => a.getAttribute('data-for'))
    const foot = (doc) => [...doc.querySelectorAll('footer nav a')].map(a => a.getAttribute('data-stop') || a.getAttribute('href'))

    it('the app\'s ids are this page\'s (home is start); an order that is not every stop once is the page\'s own', () => {
        expect(menuIn(['inventory', 'home', 'blend', 'albums', 'playlists']).map(m => m.id)).toEqual(['inventory', 'start', 'blend', 'albums', 'playlists'])
        expect(menuIn(['home', 'albums']).map(m => m.id)).toEqual(MENU.map(m => m.id))
        expect(menuIn(['home', 'home', 'blend', 'albums', 'playlists']).map(m => m.id)).toEqual(MENU.map(m => m.id))
        expect(menuIn(undefined)).toBe(MENU)
    })

    it('the stops of the bar and the links of the footer take the order, the other links stay where they were', () => {
        const doc = page()
        expect(applyMenuOrder(doc, ['playlists', 'home', 'albums', 'inventory', 'blend'])).toBe(true)
        expect(bar(doc)).toEqual(['playlists', 'start', 'albums', 'inventory', 'blend'])
        expect(doc.getElementById('ms').lastElementChild.id).toBe('eqbar')
        expect(doc.querySelector('#ms .flipmark').nextElementSibling.id).toBe('eqbar')
        expect(foot(doc)).toEqual(['/start', 'playlists', 'start', 'albums', 'inventory', 'blend', '/admin'])
        expect(doc.getElementById('ms').getAttribute('data-order')).toBe('custom')
    })

    it('the order of the story is the page as it was: no mark, and the owner can go back to it', () => {
        const doc = page()
        applyMenuOrder(doc, ['inventory', 'blend', 'albums', 'home', 'playlists'])
        expect(applyMenuOrder(doc, ['home', 'albums', 'blend', 'playlists', 'inventory'])).toBe(false)
        expect(bar(doc)).toEqual(['start', 'albums', 'blend', 'playlists', 'inventory'])
        expect(foot(doc)).toEqual(['/start', 'start', 'albums', 'blend', 'playlists', 'inventory', '/admin'])
        expect(doc.getElementById('ms').hasAttribute('data-order')).toBe(false)
    })

    it('each stop lights its own stretch of the bar: its story read, wherever it stands', () => {
        expect([0.1, 0.5, 0.9].map(p => MENU.map((m, i) => stretchRead(p, i)))).toEqual([
            [0.5, 0, 0, 0, 0].map(n => expect.closeTo(n)), [1, 1, 0.5, 0, 0].map(n => expect.closeTo(n)), [1, 1, 1, 1, 0.5].map(n => expect.closeTo(n))
        ])
    })

    it('the bar is lit by the story of each stop, in the place the stop stands: here Inventory first, and the page read to the middle of Albums', () => {
        const doc = page()
        doc.getElementById('eqbar').innerHTML = '<i></i>'.repeat(50)
        applyMenuOrder(doc, ['inventory', 'home', 'albums', 'blend', 'playlists'])
        paintByStory(doc, 0.3) // Create (the first story) is read, Albums half
        const bars = [...doc.querySelectorAll('#eqbar i')]
        const lit = (place) => bars.slice(place * 10, place * 10 + 10).filter(b => b.classList.contains('on')).length
        expect([0, 1, 2, 3, 4].map(lit)).toEqual([0, 10, 5, 0, 0])
        expect(bars.filter(b => b.classList.contains('cur')).length).toBe(4)
        expect(bars.filter(b => b.classList.contains('cur')).every(b => bars.indexOf(b) >= 21 && bars.indexOf(b) < 25)).toBe(true)
        expect([...doc.querySelectorAll('#ms .stop.on')].map(a => a.getAttribute('data-for'))).toEqual(['start', 'albums'])
        expect(doc.querySelector('#ms .stop.cur').getAttribute('data-for')).toBe('albums')
        expect(doc.querySelector('#ms .stop.cur').getAttribute('aria-current')).toBe('step')
    })

    it('is wired to the page: it paints again after the bar of the page did (the scroll), from the progress the bar wrote, and takes a new order at once', () => {
        const doc = page()
        doc.getElementById('eqbar').innerHTML = '<i></i>'.repeat(50)
        doc.getElementById('ms').style.setProperty('--p', '50.00%')
        const win = Object.assign(new EventTarget(), { document: doc, matchMedia: () => new EventTarget() })
        win.addEventListener = EventTarget.prototype.addEventListener
        const wired = startMenuOrder(win)
        wired.set(['playlists', 'home', 'albums', 'blend', 'inventory'])
        expect([...doc.querySelectorAll('#ms .stop')].map(a => a.getAttribute('data-for'))).toEqual(['playlists', 'start', 'albums', 'blend', 'inventory'])
        expect([...doc.querySelectorAll('#eqbar i.on')].length).toBe(10 + 10 + 5) // Create and Albums are read (places 2 and 3), Blend, at place 4, half; Playlists, at place 1, not begun
        doc.getElementById('ms').style.setProperty('--p', '100.00%')
        win.dispatchEvent(new Event('scroll'))
        expect([...doc.querySelectorAll('#eqbar i.on')].length).toBe(50)
    })
})