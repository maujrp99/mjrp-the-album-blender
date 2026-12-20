/**
 * F131 (REQ-01): the bar under a box makes it taller or shorter by the keyboard and the pointer, keeps the size in this browser, and goes
 * back to the box's own size by Home or a double click.
 */
import { describe, it, expect, afterEach, beforeEach } from 'vitest'
import { act, useRef } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { ResizeHandle, useResizableHeight } from '../../public/js/ui/ResizeHandle'

;(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true

function Box() {
    const box = useRef<HTMLDivElement>(null)
    const size = useResizableHeight('test.box', 120, 600)
    return (
        <>
            <div data-box="true" ref={box} style={size.style} />
            <ResizeHandle box={box} size={size} label="Drag" name="test" />
        </>
    )
}

let root: Root | null = null
async function draw() {
    const host = document.createElement('div')
    document.body.appendChild(host)
    root = createRoot(host)
    await act(async () => { root!.render(<Box />) })
    const box = host.querySelector<HTMLElement>('[data-box]')!
    box.getBoundingClientRect = () => ({ height: Number.parseFloat(box.style.height) || 200 } as DOMRect)
    return { box, bar: host.querySelector<HTMLElement>('[data-resize-handle]')! }
}
const key = async (bar: HTMLElement, name: string) => { await act(async () => { bar.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true })) }) }

describe('the bar that makes a box taller or shorter (F131)', () => {
    beforeEach(() => { localStorage.clear() })
    afterEach(() => { act(() => root?.unmount()); root = null; document.body.innerHTML = '' })

    it('draws the box as it always was until the person changes it', async () => {
        const { box, bar } = await draw()
        expect(box.getAttribute('style')).toBeNull()
        expect(bar.getAttribute('role')).toBe('separator')
    })

    it('↓ makes it taller, ↑ shorter, within the limits, and the size is kept for the next time', async () => {
        const { box, bar } = await draw()
        await key(bar, 'ArrowDown')
        expect(box.style.height).toBe('240px')
        expect(box.style.maxHeight).toBe('none')
        expect(localStorage.getItem('mjrp.resize.test.box')).toBe('240')
        for (let i = 0; i < 20; i++) await key(bar, 'ArrowDown')
        expect(box.style.height).toBe('600px')
        for (let i = 0; i < 20; i++) await key(bar, 'ArrowUp')
        expect(box.style.height).toBe('120px')
        act(() => root?.unmount())
        const again = await draw()
        expect(again.box.style.height).toBe('120px')
    })

    it('Home and a double click go back to the box’s own size and forget it', async () => {
        const { box, bar } = await draw()
        await key(bar, 'ArrowDown')
        await key(bar, 'Home')
        expect(box.getAttribute('style')).toBeFalsy()
        expect(localStorage.getItem('mjrp.resize.test.box')).toBeNull()
        await key(bar, 'ArrowDown')
        await act(async () => { bar.dispatchEvent(new MouseEvent('dblclick', { bubbles: true })) })
        expect(box.getAttribute('style')).toBeFalsy()
    })
})
