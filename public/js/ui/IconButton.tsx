/**
 * IconButton - the square button of one icon of the Mauctus products (F114, REQ-04; mauctus `controls.md` § Botão de ícone and § Ícones).
 *
 * A 36 px box with a 44 px touch target around it, 8 px corners, a line icon of 16 px in the colour of the text, an `aria-label` that says
 * the verb and the object, and the same words as a tip (after 400 ms of a resting mouse, at once with the keyboard's focus, never on touch:
 * the tip is CSS, `.icon-button__tip`). The state is the button's, not the icon's: pressed is orange with a dark icon, open is white at 14 %.
 * A small count can sit in the corner (the number of filters on).
 */
import type { ReactNode } from 'react'
import { Icon } from './Icon'

export interface IconButtonProps {
    icon: string
    label: string
    onClick: () => void
    id?: string
    pressed?: boolean
    expanded?: boolean
    count?: number
    className?: string
    attrs?: Record<string, string>
    children?: ReactNode
}

export function IconButton({ icon, label, onClick, id, pressed, expanded, count, className = '', attrs = {}, children }: IconButtonProps) {
    return (
        <span className="icon-button-wrap">
            <button
                type="button"
                id={id}
                className={`icon-button${className ? ` ${className}` : ''}`}
                aria-label={label}
                aria-pressed={pressed === undefined ? undefined : pressed}
                aria-expanded={expanded === undefined ? undefined : expanded}
                onClick={onClick}
                {...attrs}
            >
                <Icon name={icon} className="icon-button__icon" />
                {count ? <span className="icon-button__count" aria-hidden="true">{String(count)}</span> : null}
                {children}
            </button>
            <span className="icon-button__tip" role="tooltip" aria-hidden="true">{label}</span>
        </span>
    )
}
