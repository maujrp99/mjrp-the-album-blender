/**
 * ResizeHandle - a bar under a box with its own scroll that the person drags to make the box taller or shorter (F131), like the corner
 * of a text field, but one that works by the mouse, by the finger (the phone has no corner to drag) and by the keyboard (↑ ↓, Home goes
 * back to the size of before). A double click also goes back. The size is kept in this browser per box, so the window opens as it was left;
 * a browser that keeps nothing opens each box at its own size.
 *
 * `useResizableHeight` holds the height: `style` goes on the box (nothing until the person drags, so the box is drawn as it always was),
 * and the handle is drawn right after the box.
 */
import { useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'

const STEP = 40
const PREFIX = 'mjrp.resize.'

function remembered(key: string): number | null {
    try {
        const kept = Number(globalThis.localStorage?.getItem(PREFIX + key))
        return Number.isFinite(kept) && kept > 0 ? kept : null
    } catch {
        return null
    }
}

function remember(key: string, height: number | null) {
    try {
        if (height === null) globalThis.localStorage?.removeItem(PREFIX + key)
        else globalThis.localStorage?.setItem(PREFIX + key, String(Math.round(height)))
    } catch {
        // nothing kept: the next time the box opens at its own size
    }
}

export interface Resizable {
    /** The style of the box: empty until the person changes its size. */
    style: CSSProperties | undefined
    height: number | null
    min: number
    max: number
    set: (height: number | null) => void
}

/** The height of one box, kept under `key`; `min` and `max` in pixels. */
export function useResizableHeight(key: string, min: number, max = 1400): Resizable {
    const [height, setHeight] = useState<number | null>(() => {
        const kept = remembered(key)
        return kept === null ? null : Math.min(max, Math.max(min, kept))
    })
    const set = (next: number | null) => {
        const clamped = next === null ? null : Math.min(max, Math.max(min, Math.round(next)))
        setHeight(clamped)
        remember(key, clamped)
    }
    return { style: height === null ? undefined : { height, maxHeight: 'none' }, height, min, max, set }
}

interface Props {
    box: React.RefObject<HTMLElement | null>
    size: Resizable
    /** What a screen reader hears, and the tip under the mouse. */
    label: string
    name: string
}

export function ResizeHandle({ box, size, label, name }: Props) {
    const start = useRef<{ y: number; height: number } | null>(null)
    const current = () => size.height ?? box.current?.getBoundingClientRect().height ?? size.min
    const down = (event: PointerEvent<HTMLDivElement>) => {
        if (event.button !== 0) return
        event.preventDefault()
        event.currentTarget.setPointerCapture?.(event.pointerId)
        start.current = { y: event.clientY, height: box.current?.getBoundingClientRect().height ?? current() }
    }
    const move = (event: PointerEvent<HTMLDivElement>) => {
        if (!start.current) return
        size.set(start.current.height + event.clientY - start.current.y)
    }
    const up = () => { start.current = null }
    const key = (event: KeyboardEvent<HTMLDivElement>) => {
        if (event.key === 'ArrowDown') size.set(current() + STEP)
        else if (event.key === 'ArrowUp') size.set(current() - STEP)
        else if (event.key === 'Home') size.set(null)
        else return
        event.preventDefault()
    }
    return (
        <div
            className="resize-handle" role="separator" aria-orientation="horizontal" aria-label={label} title={label} tabIndex={0}
            aria-valuemin={size.min} aria-valuemax={size.max} aria-valuenow={size.height === null ? undefined : size.height}
            data-resize-handle={name}
            onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onLostPointerCapture={up}
            onDoubleClick={() => size.set(null)} onKeyDown={key}
        >
            <span className="resize-handle__bar" aria-hidden="true" />
        </div>
    )
}
