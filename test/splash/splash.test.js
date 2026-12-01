/**
 * F80 (REQ-01, REQ-04, REQ-07) - the entry page alive, as the approved prototype: the scroll is the
 * record playing (a track per section, «Flip the record» turns the crate), the CSS crate lifts the
 * pulled record, the caption names it, the thread lights up; soft fire; the motion rests; reduced
 * motion stops everything and keeps the 3D away.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { COPY } from '../../public/splash/copy.js'
import { USER_KEY_PREFIX } from '../../public/splash/gate.js'
import {
    FIRE, ORDER, TRACKS, MOTION_WINDOW_MS, CSS_LEAN, CSS_LIFT_WAIT, CSS_TIP_WAIT, trackAt, flipProgress, captionIndex, cssCrateLayout, shouldLoad3d,
    threadBarStyle, captionLine, startSplash
} from '../../public/splash/splash.js'
import { coverImagesHtml, captionHtml, shelfHtml } from '../../public/splash/covers.js'
import { fillCopy } from '../../scripts/entryPage.mjs'

describe('the record playing', () => {
    it('eight parts: the opening, three stories on side A, the flip band, two stories on side B, the close', () => {
        expect(ORDER).toEqual(['a1', 'start', 'albums', 'blend', 'flip', 'playlists', 'inventory', 'end'])
        expect(TRACKS.playlists.side).toBe('B')
    })

    it('the fire is the soft one: strong on the first screen and the invitation, low in between', () => {
        expect(FIRE).toEqual({ peak: 0.72, low: 0.28 })
        expect(TRACKS.a1.fire).toBe(0.72)
        expect(TRACKS.end.fire).toBe(0.72)
        expect(TRACKS.blend.fire).toBe(0.28)
        expect(TRACKS.flip.fire).toBeCloseTo(0.5)
    })

    it('the track is the last section whose top passed 55% of the screen', () => {
        const vh = 800
        expect(trackAt([0, 900, 1800, 2700, 3600, 4500, 5400, 6300], vh)).toBe('a1')
        expect(trackAt([-1900, -1000, 300, 1200, 2100, 3000, 3900, 4800], vh)).toBe('albums')
        expect(trackAt([-9000, -8000, -7000, -6000, -5000, -4000, -3000, 100], vh)).toBe('end')
    })

    it('the crate turns through «Flip the record» and stays turned on side B', () => {
        expect(flipProgress(900, 600, 800, 'blend')).toBe(0)
        expect(flipProgress(300, 600, 800, 'flip')).toBeCloseTo((600 - 300) / 800)
        expect(flipProgress(-1000, 600, 800, 'flip')).toBe(1)
        expect(flipProgress(5000, 600, 800, 'playlists')).toBe(1)
    })

    it('the caption names the pulled record, or the one in front', () => {
        expect(captionIndex('a1')).toBe(0)
        expect(captionIndex('start')).toBe(2)
        expect(captionIndex('playlists')).toBe(10)
        expect(captionIndex('end')).toBe(13)
        // a crate of 15 (the real set): side A has eight, side B keeps its records
        expect(captionIndex('start', 15)).toBe(2)
        expect(captionIndex('playlists', 15)).toBe(11)
        expect(captionIndex('end', 15)).toBe(14)
        // UAT-290: the caption says the album and the year, without the artist
        expect(captionLine({ a: 'Nas', y: '1994' })).toBe('1994')
        expect(captionLine({ a: 'North Atlas', y: '' })).toBe('álbum fictício')
        expect(captionLine({ a: 'North Atlas', y: '' }, 'en')).toBe('fictional album')
    })
})

describe('the CSS crate', () => {
    it('a crate of 15 shows eight records on side A and the last seven on side B', () => {
        const a = cssCrateLayout('a1', 15)
        expect(a.slice(0, 8).every(p => p.visible)).toBe(true)
        expect(a.slice(8).some(p => p.visible)).toBe(false)
        const b = cssCrateLayout('playlists', 15)
        expect(b.slice(8).every(p => p.visible)).toBe(true)
        expect(b[11].zIndex).toBe('30')
    })

    it('side A faces you on the first track, nothing pulled', () => {
        const places = cssCrateLayout('a1')
        expect(places.slice(0, 7).every(p => p.visible)).toBe(true)
        expect(places.slice(7).some(p => p.visible)).toBe(false)
        expect(places[0].transform).toBe('translate3d(0,0%,0px) rotateX(-6deg)')
    })

    it('a track lifts its record and leans the ones in front of it', () => {
        const places = cssCrateLayout('blend') // pulls record 5
        expect(places[5]).toEqual({ visible: true, transform: 'translate3d(0,-50%,-140px) rotateX(3deg)', zIndex: '30', wait: CSS_LIFT_WAIT })
        expect(places[2].wait).toBe(0)
        expect(places[2].transform).toBe('translate3d(0,8%,-80px) rotateX(-38deg)')
        expect(places[6].transform).toContain('rotateX(-6deg)')
    })

    // UAT-237: turned to the diagonal, the records leaning in front of the pulled one came out of the crate's side (a white wedge, with the
    // banana cover in front). The crate is drawn here from the page's own numbers; the browser proof is reports/evidence/F80/css-crate-leaning/.
    it('a leaning record never shows beside the front board nor under it, turned to the diagonal, on any computer screen (UAT-237)', () => {
        const css = readFileSync(resolve(process.cwd(), 'public/splash.html'), 'utf8')
        const num = (re) => Number(css.match(re)[1])
        const P = num(/\.crate-css\{[^}]*perspective:(\d+)px/)
        const SIZE = num(/\.crate-css \.box\{[^}]*width:min\(\d+%,(\d+)px\)/), BOX_BOTTOM = num(/\.crate-css \.box\{[^}]*bottom:(\d+)%/)
        const BOARD = num(/\.crate-css \.front\{[^}]*width:min\(\d+%,(\d+)px\)/), BOARD_BOTTOM = num(/\.crate-css \.front\{[^}]*bottom:(\d+)%/)
        const BOARD_HEIGHT = num(/\.crate-css \.front\{[^}]*height:(\d+)%/)
        const yaw = num(/@media \(min-width:900px\)\{\.crate-css\{--yaw:(-?\d+)deg\}\}/) * Math.PI / 180
        // where a point of the crate lands across the screen: x across and z toward you, turned by the yaw about the crate's middle, then the perspective
        const across = (x, z) => (x * Math.cos(yaw) + z * Math.sin(yaw)) * P / (P - (-x * Math.sin(yaw) + z * Math.cos(yaw)))
        const boardLeft = across(-BOARD / 2, 0), boardRight = across(BOARD / 2, 0)
        let leaning = 0
        for (const track of ORDER) {
            for (const place of cssCrateLayout(track, 15)) {
                const m = place.transform.match(/^translate3d\(0,(-?[\d.]+)%,(-?[\d.]+)px\) rotateX\((-?[\d.]+)deg\)$/)
                if (!place.visible || place.zIndex === '30' || m[3] === '-6') continue // hidden, lifted, or standing in the row
                leaning++
                const drop = Number(m[1]) / 100 * SIZE, z0 = Number(m[2]), lean = -Number(m[3]) * Math.PI / 180
                // the scene is as tall as the window lets it: from the stage's least height to a 1440-line screen
                for (let scene = 440; scene <= 1300; scene += 20) {
                    const rim = (BOARD_BOTTOM + BOARD_HEIGHT - BOX_BOTTOM) / 100 * scene // the board's top edge, above the records' feet
                    const floor = (BOX_BOTTOM - BOARD_BOTTOM) / 100 * scene // the board's bottom edge, below them
                    for (let t = 0; t <= SIZE; t += 2) { // up the sleeve from its foot
                        if (t * Math.cos(lean) - drop >= rim) break // above the board's top edge: it shows over the crate, as a cover
                        const z = z0 + t * Math.sin(lean)
                        expect(across(-SIZE / 2, z), `${track}: out of the left side at ${scene}px`).toBeGreaterThanOrEqual(boardLeft)
                        expect(across(SIZE / 2, z), `${track}: out of the right side at ${scene}px`).toBeLessThanOrEqual(boardRight)
                    }
                    expect(drop, `${track}: under the board at ${scene}px`).toBeLessThanOrEqual(floor)
                }
            }
        }
        expect(leaning).toBeGreaterThan(0)
    })

    // UAT-351: the lifted record leans back, the one standing behind it leans forward; where the two planes meet, the browser draws the one behind
    // in front. They must meet well above the top of the one behind, out of reach of its shadow (40 px of blur: public/splash.html, .sl).
    it('the record standing behind the lifted one never cuts through the lifted cover (UAT-351)', () => {
        const css = readFileSync(resolve(process.cwd(), 'public/splash.html'), 'utf8')
        const SIZE = Number(css.match(/\.crate-css \.box\{[^}]*width:min\(\d+%,(\d+)px\)/)[1])
        const SHADOW = Number(css.match(/\.crate-css \.sl\{[^}]*box-shadow:0 \d+px (\d+)px/)[1])
        const read = (place) => {
            const m = place.transform.match(/^translate3d\(0,(-?[\d.]+)%,(-?[\d.]+)px\) rotateX\((-?[\d.]+)deg\)$/)
            // its foot above the crate's floor (px), how far toward you it stands (px), how far its top comes toward you per px of height
            return { foot: -Number(m[1]) / 100 * SIZE, z: Number(m[2]), slope: Math.tan(-Number(m[3]) * Math.PI / 180), turn: Number(m[3]) }
        }
        let pairs = 0
        for (const track of ORDER) {
            const places = cssCrateLayout(track, 15)
            const lifted = places.find(p => p.visible && p.zIndex === '30')
            if (!lifted) continue
            const up = read(lifted)
            for (const place of places) {
                if (!place.visible || place === lifted) continue
                const behind = read(place)
                if (behind.turn !== -6 || behind.z > up.z) continue // only the records standing behind the lifted one
                pairs++
                // the height where the two planes meet: up.z + (h - up.foot) * up.slope = behind.z + (h - behind.foot) * behind.slope
                const meet = (up.z - behind.z - up.foot * up.slope + behind.foot * behind.slope) / (behind.slope - up.slope)
                const top = behind.foot + SIZE * Math.cos(6 * Math.PI / 180)
                expect(meet - top, `${track}: the record behind meets the lifted one ${Math.round(meet - top)} px over its top`).toBeGreaterThan(SHADOW)
            }
        }
        expect(pairs).toBeGreaterThan(0)
    })

    // UAT-352: leaning only 12 degrees (the fix of UAT-237), the records in front stood over a third of the lifted cover («DUMMY» cut in half).
    // The crate is drawn here as the browser draws it, across AND down the screen, through the perspective, from the page's own numbers: the
    // leaning records hide at most 15% of the lifted cover, and no point of them shows beside the front board or under it, at any scene height.
    it('the records leaning in front hide at most 15% of the lifted cover and none shows beside the front board on the screen (UAT-352)', () => {
        const css = readFileSync(resolve(process.cwd(), 'public/splash.html'), 'utf8')
        const num = (re) => Number(css.match(re)[1])
        const P = num(/\.crate-css\{[^}]*perspective:(\d+)px/), ORIGIN = num(/\.crate-css\{[^}]*perspective-origin:50% (-?\d+)%/) / 100
        const SIZE = num(/\.crate-css \.box\{[^}]*width:min\(\d+%,(\d+)px\)/), BOX_BOTTOM = num(/\.crate-css \.box\{[^}]*bottom:(\d+)%/) / 100
        const BOARD = num(/\.crate-css \.front\{[^}]*width:min\(\d+%,(\d+)px\)/), BOARD_BOTTOM = num(/\.crate-css \.front\{[^}]*bottom:(\d+)%/) / 100
        const BOARD_HEIGHT = num(/\.crate-css \.front\{[^}]*height:(\d+)%/) / 100
        const yaw = num(/@media \(min-width:900px\)\{\.crate-css\{--yaw:(-?\d+)deg\}\}/) * Math.PI / 180
        // the box and the board keep the same share of a narrow scene as of a wide one, so the board is as much wider than the records at 900 px
        const BOX_SHARE = num(/\.crate-css \.box\{[^}]*width:min\((\d+)%/), BOARD_SHARE = num(/\.crate-css \.front\{[^}]*width:min\((\d+)%/)
        expect(Math.abs(BOARD_SHARE / BOX_SHARE - BOARD / SIZE)).toBeLessThan(0.01)
        const read = (place) => {
            const m = place.transform.match(/^translate3d\(0,(-?[\d.]+)%,(-?[\d.]+)px\) rotateX\((-?[\d.]+)deg\)$/)
            return { down: Number(m[1]) / 100 * SIZE, z: Number(m[2]), turn: -Number(m[3]) * Math.PI / 180, standing: m[3] === '-6' }
        }
        const side = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])
        const dist = (a, b, p) => side(a, b, p) / Math.hypot(b[0] - a[0], b[1] - a[1]) // px to the right of the walk from a to b (y grows down)
        const inside = (quad, p) => { const s = quad.map((q, i) => side(q, quad[(i + 1) % 4], p)); return s.every(v => v >= 0) || s.every(v => v <= 0) }
        let lifts = 0
        for (let scene = 440; scene <= 1300; scene += 20) { // the scene's height: from the stage's least to a 1440-line screen
            // a point of the crate (across from its middle, up from the scene's bottom, toward you) -> the screen (across, down from the scene's top)
            const screen = (x, up, z) => {
                const k = P / (P - (-x * Math.sin(yaw) + z * Math.cos(yaw)))
                return [(x * Math.cos(yaw) + z * Math.sin(yaw)) * k, ORIGIN * scene + (scene - up - ORIGIN * scene) * k]
            }
            // a point of a sleeve: u across from its middle, t up the sleeve from its foot
            const on = (s) => (u, t) => screen(u, BOX_BOTTOM * scene + t * Math.cos(s.turn) - s.down, s.z + t * Math.sin(s.turn))
            const corners = (at) => [at(-SIZE / 2, SIZE), at(SIZE / 2, SIZE), at(SIZE / 2, 0), at(-SIZE / 2, 0)]
            const foot = BOARD_BOTTOM * scene, rim = (BOARD_BOTTOM + BOARD_HEIGHT) * scene
            const F = { tl: screen(-BOARD / 2, rim, 0), tr: screen(BOARD / 2, rim, 0), br: screen(BOARD / 2, foot, 0), bl: screen(-BOARD / 2, foot, 0) }
            for (const track of ORDER) {
                const places = cssCrateLayout(track, 15).filter(p => p.visible)
                const lifted = places.find(p => p.zIndex === '30')
                const leaning = places.filter(p => p !== lifted).map(read).filter(s => !s.standing)
                for (const s of leaning) {
                    const at = on(s)
                    for (let t = 0; t <= SIZE; t += 3) for (const u of [-SIZE / 2, SIZE / 2]) { // up its two edges
                        const p = at(u, t)
                        if (dist(F.tl, F.tr, p) <= 0) continue // over the line of the board's top edge: it shows above the crate, as a cover
                        if (p[1] > F.tl[1]) expect(dist(F.tl, F.bl, p), `${track}: beside the board's left edge at ${scene}px`).toBeLessThanOrEqual(0.5)
                        if (p[1] > F.tr[1]) expect(-dist(F.tr, F.br, p), `${track}: beside the board's right edge at ${scene}px`).toBeLessThanOrEqual(0.5)
                        expect(dist(F.bl, F.br, p), `${track}: under the board at ${scene}px`).toBeLessThanOrEqual(0.5)
                    }
                }
                if (!lifted || !leaning.length) continue
                lifts++
                const cover = on(read(lifted)), over = [...leaning.map(s => corners(on(s))), [F.tl, F.tr, F.br, F.bl]]
                const N = 40
                let hidden = 0
                for (let a = 0; a < N; a++) for (let b = 0; b < N; b++) {
                    const p = cover(-SIZE / 2 + SIZE * (b + 0.5) / N, SIZE * (a + 0.5) / N)
                    if (over.some(quad => inside(quad, p))) hidden++
                }
                expect(100 * hidden / (N * N), `${track}: share of the lifted cover behind the leaning records at ${scene}px`).toBeLessThanOrEqual(15)
            }
        }
        expect(lifts).toBeGreaterThan(0)
    })

    // the crate's move seen from the side, as the browser runs it (UAT-353, UAT-354)
    const sideModel = () => {
        const css = readFileSync(resolve(process.cwd(), 'public/splash.html'), 'utf8')
        const SIZE = Number(css.match(/\.crate-css \.box\{[^}]*width:min\(\d+%,(\d+)px\)/)[1])
        const move = css.match(/\.crate-css \.sl\{[^}]*transition:transform ([\d.]+)s cubic-bezier\(([\d.]+),([\d.]+),([\d.]+),([\d.]+)\)/).slice(1).map(Number)
        const DURATION = move[0] * 1000
        const curve = (a, b, t) => 3 * (1 - t) * (1 - t) * t * a + 3 * (1 - t) * t * t * b + t * t * t
        const ease = (x) => { // the curve's height where its run is x
            let lo = 0, hi = 1
            for (let i = 0; i < 40; i++) { const mid = (lo + hi) / 2; if (curve(move[1], move[3], mid) < x) lo = mid; else hi = mid }
            return curve(move[2], move[4], (lo + hi) / 2)
        }
        const read = (place) => {
            const m = place.transform.match(/^translate3d\(0,(-?[\d.]+)%,(-?[\d.]+)px\) rotateX\((-?[\d.]+)deg\)$/)
            return [Number(m[1]), Number(m[2]), Number(m[3])]
        }
        // a record seen from the side: from its foot to its top, as [toward you, up] in px
        const line = ([y, z, turn]) => {
            const lean = -turn * Math.PI / 180, foot = -y / 100 * SIZE
            return [[z, foot], [z + SIZE * Math.sin(lean), foot + SIZE * Math.cos(lean)]]
        }
        const side = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])
        const meet = (a, b) => side(a[0], a[1], b[0]) * side(a[0], a[1], b[1]) < 0 && side(b[0], b[1], a[0]) * side(b[0], b[1], a[1]) < 0
        return { DURATION, ease, read, line, meet }
    }

    // UAT-353: a record lifted from among the leaning ones left their pose (38 degrees, since UAT-352) at the same instant as the neighbour that
    // stands up again; the neighbour's plane passed through the rising cover (a wide band of another cover over it, 90 to 180 ms into the move).
    // The move is drawn here as the browser runs it: each record's transform goes from the story before to the next one, part by part, on the
    // page's own curve and time (public/splash.html, `.crate-css .sl`), each record after its own wait. Seen from the side every record is a line
    // from its foot to its top: the rising cover's line never meets another record's, at any instant, between any two stories.
    it('while the crate moves, no record passes through the cover that is rising (UAT-353)', () => {
        const { DURATION, ease, read, line, meet } = sideModel()
        const met = []
        let lifts = 0, fromLeaning = 0
        for (const [count, sideB] of [[14, 7], [15, 7], [12, 5], [20, 10]]) {
            for (const before of ORDER) for (const after of ORDER) {
                if (before === after) continue
                const from = cssCrateLayout(before, count, sideB), to = cssCrateLayout(after, count, sideB, before)
                const moving = to.map((place, i) => ({ place, was: from[i] })).filter(r => r.place.visible && r.was.visible)
                    .map(r => ({ a: read(r.was), b: read(r.place), wait: r.place.wait || 0, lifted: r.place.zIndex === '30', wasLeaning: r.was.transform.includes(`rotateX(-${CSS_LEAN.deg}deg)`) }))
                const rising = moving.find(r => r.lifted)
                if (!rising) continue
                lifts++
                if (rising.wasLeaning) fromLeaning++
                expect(rising.wait, `${before} -> ${after}: the lift waits at most 150 ms, the move stays one gesture`).toBeLessThanOrEqual(150)
                const end = DURATION + Math.max(...moving.map(r => r.wait))
                let first = -1, last = -1
                for (let ms = 0; ms <= end; ms += 5) {
                    const now = moving.map(r => { const e = ease(Math.max(0, Math.min(1, (ms - r.wait) / DURATION))); return { lifted: r.lifted, line: line(r.a.map((v, k) => v + (r.b[k] - v) * e)) } })
                    const up = now.find(r => r.lifted)
                    if (now.some(r => r !== up && meet(up.line, r.line))) { if (first < 0) first = ms; last = ms }
                }
                if (first >= 0) met.push(`${before} -> ${after} (${count} records): from ${first} to ${last} ms`)
            }
        }
        expect(fromLeaning).toBeGreaterThan(0)
        expect(lifts).toBeGreaterThan(fromLeaning)
        expect(met).toEqual([])
    })

    // UAT-354, the mirror of UAT-353: the cover that was lifted comes down to lean in front, and the record that stood behind it tips forward to
    // lean behind it at the same instant; its plane passed through the descending cover (44 to 312 ms into the move). The record that tips forward
    // out of the standing row waits; the cover that comes down does not. Every pair of records is compared here, between any two stories.
    it('while the crate moves, no two records pass through each other; the cover that comes down stays in front (UAT-354)', () => {
        const { DURATION, ease, read, line, meet } = sideModel()
        const met = []
        let comingDown = 0, tipping = 0
        for (const [count, sideB] of [[14, 7], [15, 7], [12, 5], [20, 10]]) {
            for (const before of ORDER) for (const after of ORDER) {
                if (before === after) continue
                const from = cssCrateLayout(before, count, sideB), to = cssCrateLayout(after, count, sideB, before)
                const leans = (place) => place.transform.includes(`rotateX(-${CSS_LEAN.deg}deg)`)
                const moving = to.map((place, i) => ({ place, was: from[i], i })).filter(r => r.place.visible && r.was.visible)
                    .map(r => ({ i: r.i, a: read(r.was), b: read(r.place), wait: r.place.wait || 0, down: r.was.zIndex === '30' && leans(r.place), tips: r.was.transform.includes('rotateX(-6deg)') && leans(r.place) }))
                for (const r of moving) {
                    if (r.down) { comingDown++; expect(r.wait, `${before} -> ${after}: the cover that comes down does not wait`).toBe(0) }
                    if (r.tips) { tipping++; expect(r.wait, `${before} -> ${after}: a record that tips forward waits`).toBe(CSS_TIP_WAIT) }
                    expect(r.wait, `${before} -> ${after}: the move stays one gesture`).toBeLessThanOrEqual(150)
                }
                const end = DURATION + Math.max(0, ...moving.map(r => r.wait))
                const pairs = new Map()
                for (let ms = 0; ms <= end; ms += 4) {
                    const now = moving.map(r => line(r.a.map((v, k) => v + (r.b[k] - v) * ease(Math.max(0, Math.min(1, (ms - r.wait) / DURATION))))))
                    for (let x = 0; x < now.length; x++) for (let y = x + 1; y < now.length; y++) {
                        if (!meet(now[x], now[y])) continue
                        const key = `${moving[x].i} and ${moving[y].i}`
                        pairs.set(key, [pairs.get(key)?.[0] ?? ms, ms])
                    }
                }
                for (const [key, [first, last]] of pairs) met.push(`${before} -> ${after} (${count} records): records ${key} from ${first} to ${last} ms`)
            }
        }
        expect(comingDown).toBeGreaterThan(0)
        expect(tipping).toBeGreaterThan(0)
        expect(met).toEqual([])
    })

    it('side B is the other seven records, the last one in front', () => {
        const places = cssCrateLayout('end')
        expect(places.slice(0, 7).some(p => p.visible)).toBe(false)
        expect(places[13].transform).toBe('translate3d(0,0%,0px) rotateX(-6deg)')
    })
})

describe('motion', () => {
    it('the 3D comes only to a computer with WebGL, without reduced motion', () => {
        expect(shouldLoad3d({ reduce: false, phone: false, webgl: true, nogl: false })).toBe(true)
        expect(shouldLoad3d({ reduce: true, phone: false, webgl: true, nogl: false })).toBe(false)
        expect(shouldLoad3d({ reduce: false, phone: true, webgl: true, nogl: false })).toBe(false)
        expect(shouldLoad3d({ reduce: false, phone: false, webgl: false, nogl: false })).toBe(false)
        expect(shouldLoad3d({ reduce: false, phone: false, webgl: true, nogl: true })).toBe(false)
    })

    it('the bars of the thread never move in unison', () => {
        const styles = Array.from({ length: 10 }, (_, k) => threadBarStyle(k))
        expect(new Set(styles).size).toBe(10)
        expect(styles[0]).toMatch(/^--h:\d+%;--d:\d\.\d\ds;--o:-\d\.\ds$/)
    })

    it('the automatic motion rests after ten seconds', () => {
        expect(MOTION_WINDOW_MS).toBe(10000)
    })
})

/** The page's body, with the covers of a set, in this jsdom document. */
function loadPage(set = 'fictional') {
    const html = readFileSync(resolve(process.cwd(), 'public/splash.html'), 'utf8')
        .replace('<!--splash:covers-->', coverImagesHtml(set))
        .replace('<!--splash:caption-->', captionHtml(set))
        .replace('<!--splash:shelf-->', shelfHtml(set))
    const served = fillCopy(html, 'pt') // the build writes the Portuguese into the page, as served
    document.body.innerHTML = served.slice(served.indexOf('<body>') + 6, served.indexOf('</body>'))
    document.documentElement.className = ''
    document.documentElement.lang = html.match(/<html lang="([^"]+)"/)[1] // as the page is served, from the first byte
}

function fakeWindow({ reduce = false, phone = false, languages = ['pt-BR'], store = undefined } = {}) {
    const listeners = {}
    class Observer { observe() {} unobserve() {} disconnect() {} }
    return {
        document,
        location: { search: '' },
        innerHeight: 0, // jsdom lays nothing out: every top is 0, and a mark at 0 keeps the first track
        devicePixelRatio: 1,
        Event, CustomEvent,
        IntersectionObserver: Observer,
        ResizeObserver: Observer,
        matchMedia: (q) => ({ matches: (q.includes('reduce') && reduce) || (q.includes('max-width') && phone), addEventListener() {} }),
        navigator: { languages },
        localStorage: store,
        getComputedStyle: () => ({ getPropertyValue: () => '0.72' }),
        requestAnimationFrame: () => 1,
        setTimeout: (fn, ms) => setTimeout(fn, ms),
        clearTimeout: (t) => clearTimeout(t),
        addEventListener: (name, fn) => { (listeners[name] ||= []).push(fn) },
        listeners
    }
}

describe('the page wired', () => {
    beforeEach(() => { vi.useFakeTimers(); loadPage() })
    afterEach(() => { vi.useRealTimers() })

    it('marks the page as scripted, builds the bar and starts on the opening, side A', () => {
        const page = startSplash(fakeWindow())
        expect(document.documentElement.classList.contains('js')).toBe(true)
        expect(document.querySelectorAll('#eqbar i').length).toBeGreaterThanOrEqual(30)
        expect(page.state.track).toBe('a1')
        expect(document.getElementById('who').textContent).toBe('Copper Yearálbum fictício')
        expect(document.querySelectorAll('#box .sl.vis')).toHaveLength(7)
        expect(document.documentElement.lang).not.toBe('en')
    })

    it('the pause icon shows, stops everything and says «Retomar o movimento»; the motion rests by itself', () => {
        startSplash(fakeWindow())
        const html = document.documentElement
        const button = document.getElementById('motion')
        expect(button.hidden).toBe(false)
        expect(html.classList.contains('moving')).toBe(true)
        button.click()
        expect(html.classList.contains('paused')).toBe(true)
        expect(button.getAttribute('aria-label')).toBe(COPY.pt.play)
        expect(button.getAttribute('aria-pressed')).toBe('true')
        button.click()
        expect(button.getAttribute('aria-label')).toBe(COPY.pt.pause)
        vi.advanceTimersByTime(MOTION_WINDOW_MS + 1)
        expect(html.classList.contains('moving')).toBe(false)
    })

    it('with reduced motion nothing moves and the pause icon is hidden', () => {
        startSplash(fakeWindow({ reduce: true }))
        expect(document.documentElement.classList.contains('moving')).toBe(false)
        expect(document.getElementById('motion').hidden).toBe(true)
    })

    it('on the phone no story brings a record any more: the albums are the row at the end of the page (F96)', () => {
        loadPage('real')
        startSplash(fakeWindow({ phone: true }))
        for (const id of ['start', 'albums', 'blend', 'playlists', 'inventory']) {
            expect(document.querySelector(`#${id} img`), id).toBeNull()
            expect(document.querySelector(`#${id} a.am`), id).toBeNull()
        }
        const cards = [...document.querySelectorAll('#crate-shelf .al')]
        expect(cards).toHaveLength(15)
        expect(cards[5].querySelector('img').alt).toBe('')
        expect(cards[5].querySelector('b').textContent).toBe('Dummy')
    })

    it('on the phone every album link is the caption\'s button: one class, same icon, name that says the album (UAT-285)', () => {
        loadPage('real')
        startSplash(fakeWindow({ phone: true }))
        const caption = document.getElementById('am')
        const links = [...document.querySelectorAll('#crate-shelf .al a')]
        expect(links).toHaveLength(15)
        for (const a of links) {
            expect(a.className).toBe(caption.className)
            expect(a.querySelector('.mk').textContent).toBe(caption.querySelector('.mk').textContent)
            expect(a.querySelector('.mk').getAttribute('aria-hidden')).toBe('true')
            expect(a.target).toBe('_blank')
            expect(a.rel).toBe('noopener')
            expect(a.textContent).toContain(COPY.pt['c.listen'])
            // UAT-286: the text beside the button is the album only; the button's name (its own text, F96) still says the album AND the artist
            const who = a.closest('.al').querySelector('b').textContent
            expect(who).not.toContain(' · ')
            const name = a.textContent.replace('♫', '')
            expect(name).toMatch(new RegExp(`^${COPY.pt['c.listen']}: .+, .+ \\(abre numa nova aba\\)$`))
            expect(name.startsWith(`${COPY.pt['c.listen']}: ${who}, `)).toBe(true)
            expect(a.closest('.al').querySelector('b').contains(a)).toBe(false)
        }
    })

    it('the button of a phone album follows the language (UAT-285)', () => {
        loadPage('real')
        startSplash(fakeWindow({ phone: true }))
        document.querySelector('[data-lang="en"]').click()
        const a = [...document.querySelectorAll('#crate-shelf .al a')][5]
        expect(a.textContent.replace('♫', '')).toBe(`${COPY.en['c.listen']}: Dummy, Portishead${COPY.en['c.newtab']}`)
        expect(a.closest('.al').querySelector('b').textContent).toBe('Dummy')
    })

    it('the crate\'s caption says the album and the year, not the artist; its button still names the artist (UAT-290)', () => {
        loadPage('real')
        startSplash(fakeWindow())
        const who = document.getElementById('who')
        expect(who.querySelector('b').textContent).toBe('The Velvet Underground & Nico')
        expect(who.textContent).toBe('The Velvet Underground & Nico1967')
        expect(document.getElementById('am').getAttribute('aria-label')).toBe(`${COPY.pt['c.listen']}: The Velvet Underground & Nico, The Velvet Underground & Nico${COPY.pt['c.newtab']}`)
        expect(document.querySelector('.caption .src').textContent).toBe(COPY.pt['c.src'])
    })

    it('in each story the label, the title and the text come first in the page, the illustration after them (UAT-291)', () => {
        const page = readFileSync(resolve(process.cwd(), 'public/splash.html'), 'utf8')
        for (const id of ['start', 'albums', 'blend', 'playlists', 'inventory']) {
            const from = page.indexOf(`<section class="step" id="${id}"`)
            const section = page.slice(from, page.indexOf('</section>', from))
            // F96: one illustration per story; the story «Álbuns» has the ranking card
            const illustration = id === 'albums' ? 'class="ranked rank-real"' : 'class="v4-lead"'
            const at = ['class="kicker"', `id="t-${id}"`, `data-i18n="p.${id}"`, illustration].map(mark => section.indexOf(mark))
            at.forEach(i => expect(i, id).toBeGreaterThan(-1))
            expect([...at].sort((x, y) => x - y)).toEqual(at)
            // the illustration closes the story: nothing but the end of the section after it
            if (id !== 'albums') expect(section.slice(section.lastIndexOf('</div></div>') + 12).trim()).toBe('')
        }
        // what is seen is what is read: no CSS `order` moves the illustrations, on the phone or on the computer
        expect(page).not.toMatch(/\.v4-lead\{[^}]*order:/)
    })

    it('in each story the link of the story (for who has the account) comes before the illustration, and the illustration closes the story (UAT-357, UAT-298)', () => {
        const page = readFileSync(resolve(process.cwd(), 'public/splash.html'), 'utf8')
        for (const id of ['start', 'albums', 'blend', 'playlists', 'inventory']) {
            const from = page.indexOf(`<section class="step" id="${id}"`)
            const section = page.slice(from, page.indexOf('</section>', from))
            const illustration = id === 'albums' ? 'class="ranked rank-real"' : 'class="v4-lead"'
            const at = [`data-i18n="p.${id}"`, 'class="door only-in"', illustration].map(mark => section.indexOf(mark))
            at.forEach(i => expect(i, id).toBeGreaterThan(-1))
            expect([...at].sort((x, y) => x - y), id).toEqual(at)
            // one link per story, and nothing after the illustration: «Álbuns» had its link under the ranking card
            expect(section.match(/class="door only-in"/g), id).toHaveLength(1)
            expect(section.slice(section.lastIndexOf('</div>') + 6).trim(), id).toBe('')
        }
        // what is seen is what is read: no CSS `order` moves the link either
        expect(page).not.toMatch(/\.door\{[^}]*order:/)
    })

    it('the page has one rule of the button (.am) and the phone album\'s card reuses it (UAT-285)', () => {
        const page = readFileSync(resolve(process.cwd(), 'public/splash.html'), 'utf8')
        expect(page.match(/^\.am\{/gm)).toHaveLength(1)
        expect(page).toMatch(/^\.am\{[^}]*min-height:44px/m)
        expect(page).not.toMatch(/\.al[^{]*\{[^}]*text-decoration:underline/)
        // the card's button is as wide as the cover above it; still 44 px high and on one line, from the one rule of .am (UAT-286)
        const button = page.match(/^ {2}\.al \.am\{([^}]*)\}/m)[1]
        expect(button).toContain('width:100%')
        expect(button).toContain('box-sizing:border-box')
        expect(Number(button.match(/font-size:(\d+)px/)[1])).toBeGreaterThanOrEqual(12)
        expect(button).not.toMatch(/min-height|white-space/)
    })

    it('on a computer the CSS crate turns to the same diagonal as the 3D one; on the phone it does not (UAT-235)', () => {
        startSplash(fakeWindow())
        expect(document.getElementById('crate-css').style.getPropertyValue('--yaw')).toBe('-15deg')
        loadPage()
        startSplash(fakeWindow({ phone: true }))
        expect(document.getElementById('crate-css').style.getPropertyValue('--yaw')).toBe('')
        expect(document.getElementById('scene').style.marginRight).toBe('')
    })

    it('the record a story lifts waits before it moves, and only it; back in the row it waits no more (UAT-353)', () => {
        const win = fakeWindow()
        win.innerHeight = 1000
        const read = (track) => { // the page scrolled to a story: its section and the ones before it have passed the mark
            ORDER.forEach((id, i) => { document.getElementById(id).getBoundingClientRect = () => ({ top: i <= ORDER.indexOf(track) ? 0 : 2000, height: 800 }) })
            win.listeners.scroll.forEach(fn => fn())
        }
        const page = startSplash(win)
        read('start')
        expect(page.state.track).toBe('start')
        const shown = [...document.querySelectorAll('#box .sl.vis')]
        const lifted = shown.filter(im => im.style.zIndex === '30')
        expect(lifted).toHaveLength(1)
        expect(lifted[0].style.transitionDelay.replace(/\s/g, '')).toBe(`${CSS_LIFT_WAIT}ms,0s`) // the move waits, the fade does not
        for (const im of shown) if (im !== lifted[0]) expect(im.style.transitionDelay).toBe('')
        read('a1')
        expect(lifted[0].style.zIndex).not.toBe('30')
        expect(lifted[0].style.transitionDelay).toBe('')
    })

    it('when a lifted cover comes down, the records that tip forward behind it wait and the cover does not; standing again they wait no more (UAT-354)', () => {
        const win = fakeWindow()
        win.innerHeight = 1000
        const read = (track) => {
            ORDER.forEach((id, i) => { document.getElementById(id).getBoundingClientRect = () => ({ top: i <= ORDER.indexOf(track) ? 0 : 2000, height: 800 }) })
            win.listeners.scroll.forEach(fn => fn())
        }
        startSplash(win)
        const imgs = [...document.querySelectorAll('#box .sl')]
        const delay = (i) => imgs[i].style.transitionDelay.replace(/\s/g, '')
        read('albums')
        expect(imgs[0].style.zIndex).toBe('30')
        read('blend') // record 5 is lifted; 0 comes down, 1 to 4 tip forward out of the row
        expect(delay(0)).toBe('')
        for (const i of [1, 2, 3, 4]) expect(delay(i), `record ${i}`).toBe(`${CSS_TIP_WAIT}ms,0s`)
        expect(delay(5)).toBe(`${CSS_LIFT_WAIT}ms,0s`)
        expect(delay(6)).toBe('')
        read('flip') // all standing again
        for (const i of [0, 1, 2, 3, 4, 5, 6]) expect(delay(i), `record ${i}`).toBe('')
    })

    it('fictional albums on the phone carry their tag and no link', () => {
        startSplash(fakeWindow({ phone: true }))
        const card = [...document.querySelectorAll('#crate-shelf .al')][2]
        expect(card.querySelector('a')).toBeNull()
        expect(card.textContent).toBe(`Lantern HymnalThe Hollow Lanterns · ${COPY.pt['c.fictional']}`)
    })
})

describe('the language and the account, wired (UAT-240, UAT-241)', () => {
    const accountStore = () => {
        const key = `${USER_KEY_PREFIX}AIzaFake:[DEFAULT]`
        return { length: 1, key: () => key, getItem: () => JSON.stringify({ uid: 'u1', isAnonymous: false }), setItem() {}, removeItem() {} }
    }
    beforeEach(() => { vi.useFakeTimers(); loadPage() })
    afterEach(() => { vi.useRealTimers() })

    const englishStore = () => ({ getItem: () => 'en', setItem() {} })

    it('a browser in English still opens the page in Portuguese; the switch changes it and remembers the choice', () => {
        const saved = {}
        const store = { getItem: (k) => saved[k] ?? null, setItem: (k, v) => { saved[k] = v } }
        startSplash(fakeWindow({ languages: ['en-US'], store }))
        expect(document.documentElement.lang).toBe('pt-BR')
        expect(document.getElementById('h1').innerHTML).toBe(COPY.pt['h.title'])
        expect(saved['albumblender:lang']).toBeUndefined()
        document.querySelector('[data-lang="en"]').click()
        expect(document.documentElement.lang).toBe('en')
        expect(document.getElementById('h1').innerHTML).toBe(COPY.en['h.title'])
        expect(saved['albumblender:lang']).toBe('en')
        expect(document.querySelector('[data-lang="en"]').getAttribute('aria-pressed')).toBe('true')
        document.querySelector('[data-lang="pt"]').click()
        expect(document.documentElement.lang).toBe('pt-BR')
        expect(saved['albumblender:lang']).toBe('pt')
    })

    it('a remembered English choice opens the page in English', () => {
        startSplash(fakeWindow({ languages: ['pt-BR'], store: englishStore() }))
        expect(document.documentElement.lang).toBe('en')
        expect(document.getElementById('h1').innerHTML).toBe(COPY.en['h.title'])
    })

    it('the caption and the pause label follow the language', () => {
        startSplash(fakeWindow({ store: englishStore() }))
        expect(document.getElementById('who').textContent).toBe('Copper Yearfictional album')
        expect(document.getElementById('motion').getAttribute('aria-label')).toBe(COPY.en.pause)
    })

    it('the caption of the front record follows the language, on the phone too', () => {
        startSplash(fakeWindow({ phone: true, store: englishStore() }))
        expect(document.getElementById('who').textContent).toBe('Copper Yearfictional album')
        document.querySelector('[data-lang="pt"]').click()
        expect(document.getElementById('who').textContent).toBe('Copper Yearálbum fictício')
    })

    it('signed out (the default) the menu scrolls to the stories', async () => {
        startSplash(fakeWindow())
        await vi.advanceTimersByTimeAsync(0)
        expect(document.documentElement.classList.contains('in')).toBe(false)
        expect(document.querySelector('.stop[data-for="albums"]').getAttribute('href')).toBe('#albums')
    })

    it('signed in (an account in the browser) the page shows the menu and the «Criar» button; an item goes to its screen', async () => {
        startSplash(fakeWindow({ store: accountStore() }))
        await vi.advanceTimersByTimeAsync(0)
        expect(document.documentElement.classList.contains('in')).toBe(true)
        expect(document.querySelector('.stop[data-for="playlists"]').getAttribute('href')).toBe('/saved-playlists')
        expect(document.querySelector('.btn-start').getAttribute('href')).toBe('/start')
    })
})
