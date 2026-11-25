/**
 * screenPassage - where the passage from one screen to the next is (F94): pure state (ADR-0017), written by the passage the router is given
 * (utils/screenPassage.js) and read by the menu bar of the shell (shell/BarMenu.tsx), which does not import the router.
 *
 *   phase  `idle`      nothing on its way: the bars rest, or move for a while after a change (BarMenu's wakeBars)
 *          `leaving`   a stop was touched: the stop lights at once and the fire runs to it
 *          `waiting`   the screen is slow to come (its skeleton is shown): the lit stretch of the bars moves, «waiting»
 *          `failed`    the screen could not come («No connection»): the bars of the stretch go flat
 *   to     the address the passage goes to (path, no query): the bar lights the stop of it before the screen is there
 */
const PHASES = Object.freeze(['idle', 'leaving', 'waiting', 'failed'])

export function createScreenPassageStore() {
    let state = Object.freeze({ phase: 'idle', to: null })
    const listeners = new Set()
    return {
        /** @param {'idle'|'leaving'|'waiting'|'failed'} phase @param {string|null} [to] - kept when left out */
        set(phase, to = state.to) {
            if (!PHASES.includes(phase)) throw new Error(`screenPassage: no phase «${phase}»`)
            if (phase === state.phase && to === state.to) return
            state = Object.freeze({ phase, to })
            listeners.forEach(listener => listener(state))
        },
        getState: () => state,
        subscribe(listener) {
            listeners.add(listener)
            return () => listeners.delete(listener)
        }
    }
}

/** The passage of the site. */
export const screenPassageStore = createScreenPassageStore()
