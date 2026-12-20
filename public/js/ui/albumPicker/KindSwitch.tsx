/**
 * KindSwitch - the two sides of the album picker, «Artist | Album» (F115): what the text of the field names. One piece for the Start
 * screen and for the window to edit a series; each gives its own classes (the Start screen draws with css/views/home.css, the window with
 * the site's utility classes) and the words it speaks.
 *
 * A group of two radio buttons: the one chosen is the one the Tab key reaches, and the arrows move the choice (the pattern of a radio
 * group). Each button carries `data-search-kind` with its side.
 */
import { useRef, type KeyboardEvent } from 'react'
import { SearchKind } from '../../models/scanState.js'
import { Icon } from '../Icon'
import type { SearchKindValue } from './pickerController'

const SIDES = [
    { kind: SearchKind.ARTIST as SearchKindValue, icon: 'User' },
    { kind: SearchKind.ALBUM as SearchKindValue, icon: 'Disc' }
]

interface Props {
    kind: SearchKindValue
    onChange: (kind: SearchKindValue) => void
    /** The name of the group, and the word of each side, in the language of the screen. */
    label: string
    words: Record<SearchKindValue, string>
    className: string
    buttonClassName: (on: boolean) => string
    iconClassName: string
    /** An id for the group, when the screen has one for it. */
    id?: string
}

export function KindSwitch({ kind, onChange, label, words, className, buttonClassName, iconClassName, id }: Props) {
    const buttons = useRef<Array<HTMLButtonElement | null>>([])
    const onKey = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
        const step = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : event.key === 'ArrowLeft' || event.key === 'ArrowUp' ? -1 : 0
        if (!step) return
        event.preventDefault()
        const next = (index + step + SIDES.length) % SIDES.length
        onChange(SIDES[next].kind)
        buttons.current[next]?.focus()
    }
    return (
        <div id={id} className={className} role="radiogroup" aria-label={label}>
            {SIDES.map((side, index) => {
                const on = side.kind === kind
                return (
                    <button
                        key={side.kind} ref={(button) => { buttons.current[index] = button }}
                        type="button" role="radio" aria-checked={on} tabIndex={on ? 0 : -1}
                        className={buttonClassName(on)} data-search-kind={side.kind}
                        onClick={() => onChange(side.kind)} onKeyDown={(event) => onKey(event, index)}
                    >
                        <Icon name={side.icon} className={iconClassName} />
                        <span>{words[side.kind]}</span>
                    </button>
                )
            })}
        </div>
    )
}
