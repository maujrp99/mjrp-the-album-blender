/**
 * A text behind an icon (MJRP, 2026-12-20: «aqui ainda tem muita info, vc precisa iconizar melhor»): the ℹ icon for a text that informs, the ⚠
 * icon for one that asks for attention, and the text itself in a balloon that opens on hover, on focus or on a press (Esc or a press outside
 * closes it). The element given is kept whole inside the balloon, with its ids, its buttons and its links: it is only hidden until asked for.
 * A short chip beside the icon («50 without a value») says what a warning is about without opening it.
 */
import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { Icon } from './Icon'

export function Tip({ kind = 'info', label, chip, children }: { kind?: 'info' | 'warn'; label: string; chip?: string; children: ReactNode }) {
    const [open, setOpen] = useState(false)
    const box = useRef<HTMLSpanElement>(null)
    useEffect(() => {
        if (!open) return undefined
        const outside = (event: MouseEvent) => { if (box.current && !box.current.contains(event.target as Node)) setOpen(false) }
        const escape = (event: KeyboardEvent) => { if (event.key === 'Escape') setOpen(false) }
        document.addEventListener('mousedown', outside)
        document.addEventListener('keydown', escape)
        return () => { document.removeEventListener('mousedown', outside); document.removeEventListener('keydown', escape) }
    }, [open])
    return (
        <span className={`inv-tip inv-tip--${kind}${open ? ' is-open' : ''}${chip ? ' inv-tip--chip' : ''}`} ref={box}>
            <button type="button" className="inv-tip__icon" aria-label={label} aria-expanded={open} onClick={() => setOpen(!open)}>
                <Icon name={kind === 'warn' ? 'AlertTriangle' : 'Info'} className="inv-tip__svg" />
                {chip ? <span className="inv-tip__chip">{chip}</span> : null}
            </button>
            <span className="inv-tip__bubble" role="tooltip">{children}</span>
        </span>
    )
}
