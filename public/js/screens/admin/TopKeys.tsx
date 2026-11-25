/**
 * The state of the save, «Descartar» and «Salvar» in the TOP BAR of the Painel, at the same place on every screen (F100,
 * UAT-331; the prototype's ADM-03 and ADM-04). The top bar is the admin kit's (a stamped copy never edited here), and
 * version 1.0.1 has no place for a project's own keys, so the keys of the section on screen are drawn THROUGH A PORTAL into
 * it: the shell says which element the bar is (`TopBarContext`), and a section's save bar hands its keys to `TopKeys`.
 * Without a shell (a section drawn alone), the keys stay where they are written.
 *
 * When the copy of the kit brings KitApp's own `discard` and a slot for the keys, this file goes away.
 */
import { createContext, useContext, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

/** The element of the kit's top bar, once it is on the page. */
export const TopBarContext = createContext<Element | null>(null)

export function TopKeys({ children }: { children: ReactNode }) {
    const bar = useContext(TopBarContext)
    return bar ? createPortal(children, bar) : <>{children}</>
}
