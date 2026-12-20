/**
 * Where each text of «Textos» lives (F101, REQ-01 to REQ-03; the approved prototype A2, design/proposals/f101-texts/): the four
 * areas with their screens in the order the owner reads them, the screens of the Painel itself by the second part of an
 * `admin.*` key, the name of each screen, and the texts that have a screen of their own in the Painel (one owner per text).
 *
 * Plain data: no React, no `t()`. A screen the map does not know (a new area of the dictionary) is never lost: the model
 * puts it at the end of «Em todas as telas» (model.ts, `arrange`), and a test names the `admin.*` part with no home.
 */

/** The screens of the Painel itself, in the order of its menu, and the parts of the `admin.*` keys each one holds. */
export const PANEL_SCREENS: Readonly<Record<string, readonly string[]>> = {
    panelFrame: ['title', 'nav', 'who', 'shell', 'foot', 'leave', 'noPermission', 'read'],
    panelOverview: ['overview'],
    panelFile: ['file'],
    panelIdentity: ['identity', 'image'],
    panelTab: ['tab'],
    panelMenu: ['menu'],
    panelTexts: ['texts', 'lang', 'tag', 'orphan', 'empty', 'site', 'invalid', 'warning', 'translate', 'screens'],
    panelSave: ['bar', 'confirm', 'save', 'conflict'],
    panelCrate: ['crate'],
    panelRecipes: ['recipes'],
    panelSource: ['source'],
    panelGenres: ['genres'],
    panelSwitches: ['switches'],
    panelKit: ['kit', 'rich'],
}

/** The screen of the Painel a part of an `admin.*` key belongs to. */
const PANEL_OF: Record<string, string> = Object.fromEntries(Object.entries(PANEL_SCREENS).flatMap(([screen, parts]) => parts.map((part) => [part, screen])))

/** The frame of the Painel takes what has no screen of its own. */
export const PANEL_REST = 'panelFrame'
/** The words of the Painel itself. */
export const OWN_PREFIX = 'admin.'

/** The screen a key belongs to: `albums.card.title` is of `albums`; `admin.bar.save` is of the Painel's «save» screen. */
export function screenOf(key: string): string {
    const [area = '', part = ''] = key.split('.')
    return area === 'admin' ? PANEL_OF[part] ?? PANEL_REST : area
}

/** The `admin.*` parts the map gives a screen to (a test keeps a new part from falling silently into the frame). */
export const knownPanelParts = (): string[] => Object.keys(PANEL_OF)

export interface AreaOfScreens { id: string; screens: readonly string[] }

/** The four areas, each with its screens: the app in the order of its menu, the Painel in the order of its own. */
export const AREAS: readonly AreaOfScreens[] = [
    { id: 'app', screens: ['start', 'albums', 'blend', 'playlists', 'savedPlaylists', 'inventory', 'comingSoon'] },
    { id: 'export', screens: ['exportWindow', 'spotifyWindow', 'exportReport', 'appleReport'] },
    { id: 'common', screens: ['shell', 'notices', 'ask', 'ui'] },
    { id: 'panel', screens: Object.keys(PANEL_SCREENS) },
]
/** Where a screen nobody placed goes. */
export const REST_AREA = 'common'

/** A screen of the Painel with an entry in its menu is called what the menu calls it; the others have a name of their own. */
const NAME_KEY: Record<string, string> = {
    panelOverview: 'admin.overview.title', panelFile: 'admin.nav.file', panelIdentity: 'admin.nav.identity', panelTab: 'admin.nav.tab', panelMenu: 'admin.nav.menu',
    panelTexts: 'admin.nav.texts', panelCrate: 'admin.nav.crate', panelRecipes: 'admin.nav.recipes', panelGenres: 'admin.nav.genres', panelSwitches: 'admin.nav.switches',
}

/** The key of the dictionary that names a screen. */
export const screenNameKey = (screen: string): string => NAME_KEY[screen] ?? `admin.screens.${screen}`

/** The sections of the Painel that own texts of the site. */
export type OwnerSection = 'menu' | 'tab' | 'identity'

/**
 * One owner per text (REQ-03): these have a screen of their own in the Painel and change only there. «Textos» shows them,
 * the search finds them, the approval of the Portuguese stays here, and the row sends to the owner in place of «Editar».
 */
export const OWNED: Readonly<Record<string, OwnerSection>> = {
    'shell.phone.tabStart': 'menu', 'shell.phone.tabAlbums': 'menu', 'shell.phone.tabBlend': 'menu', 'shell.phone.tabPlaylists': 'menu', 'shell.phone.tabInventory': 'menu',
    'shell.nav.start': 'menu', 'shell.nav.albums': 'menu', 'shell.nav.blend': 'menu', 'shell.nav.playlists': 'menu', 'shell.nav.inventory': 'menu',
    'shell.tab.title': 'tab',
    'shell.logo.title': 'identity', 'shell.phone.appName': 'identity',
}

/** The screens that open with a note of who owns what: the key of the note. */
export const NOTES: Readonly<Record<string, string>> = {
    shell: 'admin.texts.note.shell', panelMenu: 'admin.texts.note.panelMenu', panelTexts: 'admin.texts.note.panelTexts',
}
