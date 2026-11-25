/**
 * passageDestination - the address the menu speaks of while one screen gives way to the next (F94; UAT-326, UAT-329). The stop touched lights at
 * once and the menu goes on speaking of the screen being gone to until it is drawn again with the address of that screen: when the passage ends
 * (`idle`) the menu still holds the address of the screen left, and going back to it for a moment made the fire of the bar run a second time and
 * left the line of the screen left under the bar while its skeleton waited.
 */
import { useState } from 'react'
import { useStore } from '../react-bridge/useStore'
import { screenPassageStore } from '../stores/screenPassage.js'

interface Going {
    /** The address the menu had when the passage began. */
    from: string
    to: string
}

const goingTo = (path: string, passage: { phase: string; to: string | null }): Going | null =>
    (passage.phase !== 'idle' && passage.to ? { from: path, to: passage.to } : null)

const same = (kept: Going | null, now: Going): boolean => kept?.from === now.from && kept.to === now.to

/**
 * @param path - the address the menu was drawn with (no query)
 * @returns the address to show (the destination of the passage, kept until `path` changes) and the phase of the passage
 */
export function usePassageDestination(path: string): { shownPath: string; phase: string } {
    const passage = useStore(screenPassageStore, store => store.getState())
    const [kept, setKept] = useState<Going | null>(null)
    const onItsWay = goingTo(path, passage)
    if (onItsWay && !same(kept, onItsWay)) setKept(onItsWay)
    const going = onItsWay ?? (kept?.from === path ? kept : null)
    return { shownPath: going ? going.to : path, phase: passage.phase }
}
