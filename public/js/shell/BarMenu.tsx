/**
 * BarMenu - the home's bar, inside the app (F88, the level «Transformar» on the computer; F83 sync of main: was components/navigation/barMenu.js
 * and bars.js): five stops over ONE row of equalizer bars, ⟲ between the two sides, the fire on the stretch of the current screen. The look is
 * public/splash/bar-menu.css, shared with the home (public/splash.html); each bar's height, speed and offset come from the home's own function
 * (public/splash/menu.js, threadBarStyle) and the icon of each stop from the home's phoneBar.js, so the passage from the home to the app does not
 * change the bar. Here the fire marks WHERE THE PERSON IS (on the home it follows the reading).
 *
 * The same component is the phone's bottom menu (`icons`, no ⟲, 64 bars to start with). The row is drawn again for the width the bar has (the
 * hand-made `fitBars`), at the first draw and at each resize of the window. `wakeBars` lets the last bars of the lit stretch move for a short
 * while, never when the person asked the system for less motion.
 */
import { useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties, type MouseEvent } from 'react'
import { threadBarStyle } from '../../splash/menu.js'
import { t } from '../i18n/t.js'
import { currentTab, tabsIn, type PhoneTab } from './phoneTabs'
import { publishedIdentity } from '../services/content/publishedIdentity.js'
import { MENU_TEXT } from './menuText'
import { StopIcon } from './StopIcon'
import { useFireTravel } from './fireTravel'
import { usePassageDestination } from './passageDestination'

/** How many bars a bar of the computer has before it is measured (about its width over six). */
export const DEFAULT_BARS = 104
/** How many bars the phone's bottom menu has before it is measured. */
export const PHONE_BARS = 64
const MIN_BARS = 30
const PIXELS_PER_BAR = 6
/** The bars move for this long after the screen changes (the home's rest time), then rest. */
export const BAR_REST_MS = 10000
/** What the row of bars says of the passage between the screens (F94): moving while a screen is on its way, flat when it did not come. */
const PHASE_CLASS: Record<string, string> = { waiting: ' waiting', failed: ' flat' }
/** Side B starts at this stop: Playlists. */
const SIDE_B_FROM = 3
/** How many bars at the end of the lit stretch move. */
const MOVING_BARS = 4

/** `--h:60%;--d:1.2s;--o:-0.3s` as the object React writes custom properties from. */
function styleOf(text: string): CSSProperties {
    const style: Record<string, string> = {}
    for (const declaration of text.split(';')) {
        const at = declaration.indexOf(':')
        if (at > 0) style[declaration.slice(0, at)] = declaration.slice(at + 1)
    }
    return style as CSSProperties
}

/** The index of the stop the path stands for, -1 on a screen no stop stands for. */
const stopIndexOf = (path: string, tabs: readonly PhoneTab[]): number => {
    const tab = currentTab(path)
    return tab ? tabs.indexOf(tab) : -1
}

/** The stops in the order the owner published (F100): the bar follows it when it arrives, and when the Painel saves another. */
function useStops(): readonly PhoneTab[] {
    const identity = useSyncExternalStore(publishedIdentity.subscribe, publishedIdentity.get)
    return useMemo(() => tabsIn(identity.order), [identity])
}

/** The row of bars: the stretch of the current stop is lit in fire and its last bars move; `allLit`, the row in fire the stretch travels in (F94). */
function Bars({ count, index, stops, allLit = false }: { count: number; index: number; stops: number; allLit?: boolean }) {
    const from = index / stops
    const to = (index + 1) / stops
    const end = Math.round(to * count)
    return (
        <>
            {Array.from({ length: count }, (_, k) => {
                const lit = allLit || (index >= 0 && k / count >= from && k / count < to)
                const moving = !allLit && lit && k >= end - MOVING_BARS && k < end
                return <i key={k} className={`${lit ? 'on' : ''}${moving ? ' cur' : ''}`} style={styleOf(threadBarStyle(k))} />
            })}
        </>
    )
}

function Stop({ tab, current, icons, onStop }: { tab: PhoneTab; current: boolean; icons: boolean; onStop?: (event: MouseEvent<HTMLAnchorElement>, tab: PhoneTab) => void }) {
    return (
        <a className={`stop${current ? ' cur' : ''}`} href={`/${tab.route}`} data-link="" data-tab={tab.id} data-for={tab.id} aria-current={current ? 'page' : undefined} onClick={onStop ? (event) => onStop(event, tab) : undefined}>
            {icons ? <StopIcon id={tab.id} /> : null}
            <span className="lb">{t(icons ? tab.labelKey : `shell.nav.${tab.id === 'home' ? 'start' : tab.id}`)}</span>
        </a>
    )
}

/**
 * F94: the stop touched lights at once, before its screen is there, and stays lit when the passage ends (UAT-326: the fire runs once); the bars
 * say «waiting» and «did not come».
 */
function usePassage(path: string): { shownPath: string; phaseClass: string } {
    const { shownPath, phase } = usePassageDestination(path)
    return { shownPath, phaseClass: PHASE_CLASS[phase] ?? '' }
}

export interface BarMenuProps {
    /** The path of the address (no query). */
    path: string
    bars?: number
    /** An icon above each label (the phone's bottom menu). */
    icons?: boolean
    /** The ⟲ between the two sides. */
    flip?: boolean
    onStop?: (event: MouseEvent<HTMLAnchorElement>, tab: PhoneTab) => void
}

/** The bar: a navigation with the five stops, the flip mark and the row of bars, drawn again for the width the row has. */
export function BarMenu({ path, bars = DEFAULT_BARS, icons = false, flip = true, onStop }: BarMenuProps) {
    const row = useRef<HTMLDivElement>(null)
    const [count, setCount] = useState(bars)
    useLayoutEffect(() => {
        const fit = () => setCount(Math.max(MIN_BARS, Math.round((row.current?.getBoundingClientRect().width || 600) / PIXELS_PER_BAR)))
        fit()
        window.addEventListener('resize', fit)
        return () => window.removeEventListener('resize', fit)
    }, [])
    const { shownPath, phaseClass } = usePassage(path)
    const current = currentTab(shownPath)
    const tabs = useStops()
    const index = stopIndexOf(shownPath, tabs)
    const { travel, fire } = useFireTravel(icons ? 'phone' : 'top', index, tabs.length)
    return (
        <nav className="ms" aria-label={t('shell.phone.tabsLabel')}>
            {tabs.map(tab => <Stop key={tab.id} tab={tab} current={tab === current} icons={icons} onStop={onStop} />)}
            {flip ? <span className={`flipmark${index >= SIDE_B_FROM ? ' on' : ''}`} aria-hidden="true" title={MENU_TEXT.flipMark}>⟲</span> : null}
            <div className={`eqbar${phaseClass}`} aria-hidden="true" ref={row}><Bars count={count} index={travel ? -1 : index} stops={tabs.length} /></div>
            {travel ? <div className="eqbar eqtravel" aria-hidden="true" ref={fire}><Bars count={count} index={index} stops={tabs.length} allLit /></div> : null}
        </nav>
    )
}

let restTimer: ReturnType<typeof setTimeout> | null = null

/** The last bars of the lit stretch move, and rest after BAR_REST_MS. With less motion asked for they never move. */
export function wakeBars(): void {
    const root = document.documentElement
    if (restTimer) clearTimeout(restTimer)
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
        root.classList.remove('moving')
        return
    }
    root.classList.add('moving')
    restTimer = setTimeout(() => root.classList.remove('moving'), BAR_REST_MS)
}

/** Lets the bars rest at once (the shell is gone). */
export function restBars(): void {
    if (restTimer) clearTimeout(restTimer)
    restTimer = null
    document.documentElement.classList.remove('moving')
}
