/**
 * fireTravel - the fire of the menu bar runs from the stop of now to the new one in 280 ms (F94, TRN-03 of the way «C»: the bar leads the change),
 * on the computer's bar and on the phone's bottom menu. While it runs, the row of bars shows no lit stretch of its own and a second row, all in fire,
 * is clipped to a stretch that travels; when it ends the row lights the new stop and the second row goes.
 *
 * The bar is drawn anew at the end of each navigation (its `key` is the count of navigations): which stop was lit last, and the run on its way, are
 * kept here, by bar, so a bar drawn anew in the middle of a run goes on from where the run is. No run with «reduce motion», in a browser that cannot
 * animate, from a screen no stop stands for, or to one.
 */
import { useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { MOTION, canAnimate, lessMotion } from '../utils/motion.js'

export interface Travel {
    from: number
    to: number
    start: number
}

const litLast = new Map<string, number>()
const runs = new Map<string, Travel>()

/** The stretch of stop `index` of `stops`, as the clip of a row of bars. */
export const stretchOf = (index: number, stops: number): string => `inset(0 ${100 - ((index + 1) * 100) / stops}% 0 ${(index * 100) / stops}%)`

/** The run of this bar still on its way to `index`, if there is one (a bar drawn anew in the middle of it). */
function runOnItsWay(bar: string, index: number): Travel | null {
    const run = runs.get(bar)
    return run && run.to === index && performance.now() - run.start < MOTION.fire.ms ? run : null
}

const mayRun = (from: number | undefined, to: number): from is number =>
    from !== undefined && from >= 0 && to >= 0 && from !== to && !lessMotion() && canAnimate(document.documentElement)

/**
 * @param bar - which bar: 'top' (the computer) or 'phone'
 * @param index - the stop lit now (-1: none)
 * @param stops - how many stops the bar has
 * @returns the run on its way (null when none) and the ref of the row in fire that travels
 */
export function useFireTravel(bar: string, index: number, stops: number): { travel: Travel | null; fire: RefObject<HTMLDivElement | null> } {
    const fire = useRef<HTMLDivElement>(null)
    const [travel, setTravel] = useState<Travel | null>(() => runOnItsWay(bar, index))

    useLayoutEffect(() => {
        const from = litLast.get(bar)
        litLast.set(bar, index)
        if (mayRun(from, index)) {
            const run = { from, to: index, start: performance.now() }
            runs.set(bar, run)
            setTravel(run)
        } else if (from !== index) {
            setTravel(null)
        }
    }, [bar, index])

    useLayoutEffect(() => {
        const row = fire.current
        if (!travel || !row) return
        const animation = row.animate([{ clipPath: stretchOf(travel.from, stops) }, { clipPath: stretchOf(travel.to, stops) }], { duration: MOTION.fire.ms, easing: MOTION.fire.ease, fill: 'forwards' })
        animation.currentTime = Math.min(MOTION.fire.ms, performance.now() - travel.start)
        animation.finished.then(() => setTravel(null), () => { })
        return () => animation.cancel()
    }, [travel, stops])

    return { travel, fire }
}
