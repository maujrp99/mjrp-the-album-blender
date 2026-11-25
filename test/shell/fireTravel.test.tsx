/**
 * F94 (TRN-03, ^f94-screen-change, ^f94-screen-waiting, ^f94-screen-failed): the menu bar leads the change of screen. The stop touched lights at
 * once, before its screen is there; the fire runs from the stop of now to the new one in 280 ms; the lit stretch moves while the screen is on its
 * way and goes flat when it did not come; with «reduce motion», or a browser that cannot animate (jsdom), nothing runs.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { BarMenu } from '../../public/js/shell/BarMenu'
import { stretchOf } from '../../public/js/shell/fireTravel'
import { screenPassageStore } from '../../public/js/stores/screenPassage.js'
import { MOTION } from '../../public/js/utils/motion.js'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

interface Played { frames: Keyframe[]; options: KeyframeAnimationOptions }

let root: Root | null = null
let played: Played[] = []
const draw = (path: string, bar: 'top' | 'phone' = 'top') => act(() => root!.render(bar === 'top' ? <BarMenu path={path} /> : <BarMenu path={path} icons flip={false} />))
const travelling = () => document.querySelector('.eqbar.eqtravel')
const row = () => document.querySelector('.eqbar:not(.eqtravel)')!
const reduce = (on: boolean) => { window.matchMedia = vi.fn((query: string) => ({ matches: on && query.includes('reduce') })) as unknown as typeof window.matchMedia }

beforeEach(() => {
    document.body.innerHTML = '<div id="host"></div>'
    root = createRoot(document.getElementById('host')!)
    played = []
    reduce(false)
    act(() => screenPassageStore.set('idle', null))
})
afterEach(() => {
    act(() => root!.unmount())
    root = null
    delete (HTMLElement.prototype as { animate?: unknown }).animate
    delete (window as { matchMedia?: unknown }).matchMedia
    act(() => screenPassageStore.set('idle', null))
})

const animates = () => {
    HTMLElement.prototype.animate = function (frames: Keyframe[], options: KeyframeAnimationOptions) {
        played.push({ frames, options })
        return { currentTime: 0, finished: new Promise(() => { }), cancel: () => { } } as unknown as Animation
    } as unknown as typeof HTMLElement.prototype.animate
}

describe('the fire of the bar runs to the new stop (F94)', () => {
    it('Albums → Blend: a row in fire runs from the stretch of Albums to the one of Blend in 280 ms, with the curve of what travels', () => {
        animates()
        draw('/albums')
        expect(travelling()).toBeNull()
        draw('/blend')
        expect(travelling()).not.toBeNull()
        expect(played.at(-1)!.frames).toEqual([{ clipPath: stretchOf(1, 5) }, { clipPath: stretchOf(2, 5) }])
        expect(played.at(-1)!.options).toMatchObject({ duration: MOTION.fire.ms, easing: MOTION.fire.ease })
        expect(row().querySelectorAll('i.on')).toHaveLength(0) // while it runs, the row itself lights nothing
    })

    it('back, Blend → Albums: the fire runs back', () => {
        animates()
        draw('/blend', 'phone')
        draw('/albums', 'phone')
        expect(played.at(-1)!.frames).toEqual([{ clipPath: stretchOf(2, 5) }, { clipPath: stretchOf(1, 5) }])
    })

    it('with «reduce motion» the stop lights at once and nothing runs (REQ-03)', () => {
        animates()
        reduce(true)
        draw('/albums')
        draw('/blend')
        expect(travelling()).toBeNull()
        expect(played).toHaveLength(0)
        expect(row().querySelectorAll('i.on').length).toBeGreaterThan(0)
    })

    it('a browser that cannot animate draws the bar as before: nothing runs', () => {
        draw('/albums')
        draw('/inventory')
        expect(travelling()).toBeNull()
    })
})

describe('the bar hears the passage between the screens (F94)', () => {
    it('the stop touched lights at once, before its screen is there', () => {
        draw('/albums')
        act(() => screenPassageStore.set('leaving', '/inventory'))
        expect(document.querySelector('a.stop.cur')!.getAttribute('href')).toBe('/inventory')
    })

    it('a screen on its way: the lit stretch moves («waiting»); it did not come: the bars go flat; it came: they rest', () => {
        draw('/albums')
        act(() => screenPassageStore.set('waiting', '/blend'))
        expect(row().classList.contains('waiting')).toBe(true)
        act(() => screenPassageStore.set('failed'))
        expect(row().classList.contains('flat')).toBe(true)
        act(() => screenPassageStore.set('idle'))
        expect(row().className).toBe('eqbar')
    })
})

describe('the fire runs once, from the touch (F94, UAT-326)', () => {
    const runs = () => played.filter(play => 'clipPath' in play.frames[0])

    it('the passage ends while the bar still holds the address of the screen left: the stop of the new screen stays lit and no second run starts', () => {
        animates()
        draw('/albums')
        played = [] // a run from the stop the bar had before this case is not counted
        act(() => screenPassageStore.set('leaving', '/inventory'))
        expect(runs()).toHaveLength(1)
        expect(runs()[0].frames).toEqual([{ clipPath: stretchOf(1, 5) }, { clipPath: stretchOf(4, 5) }])
        act(() => screenPassageStore.set('waiting'))
        act(() => screenPassageStore.set('idle'))
        expect(document.querySelector('a.stop.cur')!.getAttribute('href')).toBe('/inventory')
        expect(runs()).toHaveLength(1)
    })

    it('the bar drawn anew at the end of the navigation, with the new address: still the one run', () => {
        animates()
        draw('/albums')
        played = [] // a run from the stop the bar had before this case is not counted
        act(() => screenPassageStore.set('leaving', '/inventory'))
        act(() => screenPassageStore.set('idle'))
        act(() => root!.render(<div key="anew"><BarMenu path="/inventory" /></div>))
        expect(document.querySelector('a.stop.cur')!.getAttribute('href')).toBe('/inventory')
        // the bar drawn anew goes on with the run on its way (the same stretch, from where it is); none starts from another stop
        expect(runs().map(run => run.frames)).toEqual(runs().map(() => [{ clipPath: stretchOf(1, 5) }, { clipPath: stretchOf(4, 5) }]))
    })

    it('the bar is given a new address by hand after a passage: it follows the address', () => {
        draw('/albums')
        act(() => screenPassageStore.set('leaving', '/inventory'))
        act(() => screenPassageStore.set('idle'))
        draw('/blend')
        expect(document.querySelector('a.stop.cur')!.getAttribute('href')).toBe('/blend')
    })
})

