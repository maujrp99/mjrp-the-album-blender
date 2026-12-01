/**
 * UAT-359 (F80, F96): on the phone the CSS crate did not fit its scene. The records rose like a staircase (each one 6.5% of the sleeve higher
 * than the one in front) over a flat board, and the far ones left the scene at its top, cut by its straight edge (`.scene{overflow:hidden}`),
 * and ran under the pause icon. The owner then asked the phone to look like the computer's 3D crate: the records standing at the same height
 * inside a wooden box seen from above on the diagonal.
 *
 * The crate is drawn here as the browser draws it, from the page's own numbers (public/splash.html, the F96 phone block): every corner of every
 * record and every wall, through the sleeve's own transform, the box's turn (rotateX(--tilt) rotateY(--yaw) about its foot) and the
 * perspective of .crate-css, on the phones the page is made for. The browser proof, in Chromium and WebKit with the page built, is
 * reports/evidence/F80/phone-crate-fits/proof.mjs.
 */
import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { GEOM } from '../../public/splash/framing.js'

const source = readFileSync(resolve(process.cwd(), 'public/splash.html'), 'utf8')
const f96 = source.slice(source.indexOf('/* ===== F96'), source.indexOf('</style>'))
const phone = f96.slice(f96.indexOf('@media (max-width:899px){'))
const num = (re) => {
    const m = phone.match(re)
    if (!m) throw new Error(`the phone's crate has no ${re}`)
    return m.slice(1).map(Number)
}

// the phone's scene: as wide as the screen, 330 px tall; the pause icon 44 px, 6 px from its top, the page's gutter (16 px) from its right
const SCENE_H = 330, GUTTER = 16, PAUSE = 44, PAUSE_TOP = 6
const MARGIN = 8, CLEAR = 4
const PHONES = [320, 360, 375, 390, 393, 402, 414, 430, 440, 600, 899]

// the 3D crate's proportions over its sleeve (framing.js GEOM), the ones the CSS must carry
const K = { W: GEOM.W / GEOM.SZ, DEP: GEOM.DEP / GEOM.SZ, HT: GEOM.HT / GEOM.SZ, Z0: GEOM.Z0 / GEOM.SZ, SPAN: GEOM.SPAN / GEOM.SZ }
const rad = (deg) => deg * Math.PI / 180
// CSS's own rotations (y grows down, z toward you)
const rotX = (a) => ([x, y, z]) => [x, y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)]
const rotY = (a) => ([x, y, z]) => [x * Math.cos(a) + z * Math.sin(a), y, -x * Math.sin(a) + z * Math.cos(a)]

function crateOnScreen(width, count) {
    const [sMax, sVw] = num(/\.crate-css\{[^}]*--s:min\((\d+)px,(\d+)vw\)/)
    const [tilt] = num(/\.crate-css\{[^}]*--tilt:(-?\d+)deg/)
    const [yaw] = num(/\.crate-css\{--yaw:(-?\d+)deg\}/)
    const [P, ox, oy] = num(/\.crate-css\{[^}]*perspective:(\d+)px;perspective-origin:(\d+)% (\d+)%/)
    const [left, bottom] = num(/\.crate-css \.box,\.crate-css \.walls\{[^}]*left:(\d+)%;bottom:(\d+)%/)
    const [lean] = num(/\.crate-css \.sl\{[^}]*rotateX\((\d+)deg\)!important/)
    const S = Math.min(sMax, sVw / 100 * width)
    // the box's foot (its transform origin) on the scene, and the box's turn about it
    const foot = [left / 100 * width, SCENE_H - bottom / 100 * SCENE_H]
    const turn = (p) => rotX(rad(tilt))(rotY(rad(yaw))(p))
    const screen = (p) => {
        const [x, y, z] = turn(p)
        const [X, Y] = [foot[0] + x, foot[1] + y], k = P / (P - z)
        return [ox / 100 * width + (X - ox / 100 * width) * k, oy / 100 * SCENE_H + (Y - oy / 100 * SCENE_H) * k]
    }
    const parts = []
    // the records: S square, standing on the floor (their foot at the box's foot), each further back, leaning back by `lean`
    for (let p = 0; p < count; p++) {
        const z = S * (K.Z0 - K.SPAN * p / (count - 1))
        const corner = (u, v) => { const [x, y, zz] = rotX(rad(lean))([u, -v, 0]); return screen([x, y, zz + z]) }
        parts.push({ name: `record ${p}`, pts: [corner(-S / 2, 0), corner(S / 2, 0), corner(S / 2, S), corner(-S / 2, S)] })
    }
    // the walls and the floor
    const W = K.W * S, D = K.DEP * S, H = K.HT * S
    for (const [x, z] of [[-W / 2, -D / 2], [W / 2, -D / 2], [W / 2, D / 2], [-W / 2, D / 2]]) {
        parts.push({ name: 'wall', pts: [screen([x, 0, z]), screen([x, -H, z])] })
    }
    return { S, parts, height: SCENE_H }
}

const bounds = (pts) => ({ left: Math.min(...pts.map(p => p[0])), right: Math.max(...pts.map(p => p[0])), top: Math.min(...pts.map(p => p[1])), bottom: Math.max(...pts.map(p => p[1])) })

describe('the phone\'s crate fits its scene and stands like the 3D crate (UAT-359)', () => {
    it('carries the 3D crate\'s proportions (framing.js GEOM): width, depth, wall, the first record and the row', () => {
        expect(phone).toContain(`calc(var(--s) * ${K.W.toFixed(3).replace(/^0/, '')})`)
        expect(phone).toContain(`calc(var(--s) * ${K.DEP.toFixed(2).replace(/^0/, '')})`)
        expect(phone).toContain(`calc(var(--s) * ${K.HT.toFixed(3).replace(/^0/, '')})`)
        expect(phone).toContain(`.${String(K.Z0.toFixed(3)).split('.')[1]} - ${K.SPAN.toFixed(3)} * var(--p) / (var(--n) - 1)`)
    })

    it('every record stands on the same floor: no record rises above the one in front (the staircase is gone)', () => {
        const rule = phone.match(/\.crate-css \.sl\{[^}]*\}/)[0]
        expect(rule).toMatch(/transform:translateZ\(calc\([^;]*var\(--p\)[^;]*\)\) rotateX\(\d+deg\)!important/)
        expect(rule).not.toMatch(/translate3d|translateY/)
        const { parts } = crateOnScreen(393, 15)
        const feet = parts.filter(p => p.name.startsWith('record')).map(p => (p.pts[0][1] + p.pts[1][1]) / 2)
        // seen from above, the feet further back are higher on the screen only by the view (never by more than the crate's depth in view)
        feet.slice(1).forEach((f, i) => expect(f).toBeLessThan(feet[i]))
    })

    it('the box has its walls: the far ones before the records, the near ones after, never sorted with them', () => {
        const crate = source.slice(source.indexOf('<div class="crate-css"'), source.indexOf('<!--splash:stage-tag-->'))
        const far = crate.indexOf('class="walls far"'), box = crate.indexOf('id="box"'), near = crate.indexOf('class="walls near"')
        expect(far).toBeGreaterThan(-1)
        expect(far).toBeLessThan(box)
        expect(near).toBeGreaterThan(box)
        for (const wall of ['w-floor', 'w-back', 'w-left']) expect(crate.slice(far, box)).toContain(wall)
        for (const wall of ['w-front', 'w-right']) expect(crate.slice(near)).toContain(wall)
        // a computer never draws them
        expect(source).toMatch(/\.crate-css \.walls\{display:none\}/)
        expect(source.indexOf('.crate-css .walls{display:none}')).toBeLessThan(source.indexOf('/* ===== F96'))
    })

    for (const width of PHONES) {
        for (const count of [10, 15, 20]) {
            it(`at ${width} px with ${count} records: inside the scene, ${MARGIN} px under its top and from its right, clear of the pause icon`, () => {
                const { parts } = crateOnScreen(width, count)
                const pause = { left: width - GUTTER - PAUSE - CLEAR, right: width - GUTTER + CLEAR, top: PAUSE_TOP - CLEAR, bottom: PAUSE_TOP + PAUSE + CLEAR }
                for (const part of parts) {
                    const b = bounds(part.pts)
                    expect(b.top, `${part.name}: its top`).toBeGreaterThanOrEqual(MARGIN)
                    expect(b.right, `${part.name}: its right`).toBeLessThanOrEqual(width - MARGIN)
                    expect(b.left, `${part.name}: its left`).toBeGreaterThanOrEqual(0)
                    expect(b.bottom, `${part.name}: its bottom`).toBeLessThanOrEqual(SCENE_H)
                    const overlaps = b.left < pause.right && b.right > pause.left && b.top < pause.bottom && b.bottom > pause.top
                    expect(overlaps, `${part.name}: under the pause icon`).toBe(false)
                }
            })
        }
    }
})
