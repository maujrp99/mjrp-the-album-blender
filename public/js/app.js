/**
 * App Entry Point
 * Initializes Router, Auth, and Views
 * 
 * V3 Architecture: Uses AuthService to gate routing behind auth readiness.
 */

import '../css/index.css'
import '../css/tailwind.css' // Tailwind, built with the site; after the app's own styles (F59)
import '../css/filter-bar.css' // the Mauctus filter bar and icon buttons, shared by the lists (F114)
import '../css/series-shelf.css' // the series as a row of stacked covers and a shelf that slides (F134)
import '../splash/bar-menu.css' // the home's bar, shared with the entry page (F88)
import '../css/top-menu.css' // the top menu of the computer (F88); before the phone's, which hides it
import '../css/mobile.css' // the phone (F76): after everything, every rule inside the phone's media query
import '../css/mobile/screens.css' // one file per screen of the phone, each inside the same media query
import '../css/safe-area.css' // a phone lying down: the page keeps clear of the island (F76)
import './services/platform/platformWiring.js' // the id port gets the browser's source before any module runs (F78)
import { canonicalLocalUrl } from './utils/localAddress.js'
import { installStaleBuildGuard } from './utils/staleBuild.js'
import { loadScreen } from './utils/loadScreen.js'

// One local address (F50): a page opened at `localhost` goes to the same place at 127.0.0.1,
// where the logins, the Spotify redirect and the caches live.
const localUrl = canonicalLocalUrl(window.location)
if (localUrl) window.location.replace(localUrl)

// A tab opened before a publication asks for files that are gone: the app loads again, once (F73)
installStaleBuildGuard(window)
import './firebase-init.js' // Firebase starts before anything that uses it
import './services/auth/userSession.js' // the user store starts hearing who is signed in (F58)
import './services/inventory/inventoryWiring.js' // the inventory is read when the person signs in, whatever screen is open (F83 wave 6a: the screen loads on demand)
import { AuthService } from './services/AuthService.js'

import { router } from './router.js'
import { createScreenPassage } from './utils/screenPassage.js'
import { rememberTaps } from './utils/tapOrigin.js'

import toast from './stores/toasts.js'
import { t } from './i18n/t.js'
import { startLanguage } from './i18n/language.js'

// app.js exports nothing: no module imports the file that mounts the app (UAT-19). Who needs the
// database or the login is handed it where it is put together (the *Wiring.js files of services/).

// The shell: the top bar and the footer of the computer, the shell of the phone, the window to sign in (F83 wave 3, in React). Its code is in
// the main script and React comes with it, as a file of its own (react-vendor), at the start; the screens in React come after the first screen.
import { startShell } from './shell/Shell.tsx'
import { setAdminCheck } from './shell/adminLink'
import { clearAppAlbumCaches } from './services/albums/albumLoading.js'
import { userStore } from './stores/UserStore.js'
import { startUsageMeasurement } from './services/usage/usageWiring.js'
import { startPublishedContent } from './services/content/contentWiring.js'
import { usageFeature } from './services/features/featureWiring.js'
import { publishedIdentity } from './services/content/publishedIdentity.js'
import { openSignInWhenAsked } from './utils/signInFromLink.js'
import { START_PATH, leaveToHome } from './utils/startRoute.js'
import { isSignedIn } from './utils/isSignedIn.js'
import { openLoginWindow } from './stores/loginWindow.js'
import { prefetchScreensAfterTheFirstScreen } from './utils/prefetchScreens.js'
import { checkAppleWhenIdle } from './shell/appleState.ts'
import { screenName } from './shell/phoneTabs.ts'
import { GENRE_VIEW, VIEW_STORAGE_KEY as INVENTORY_VIEW_KEY } from './models/inventoryViewKey.js'

// The account panel's link to the Painel asks the real administrator check (F100): its file comes down only when somebody signed in opens the panel
setAdminCheck(() => import('./services/content/adminCheck.js').then(m => m.isAdministratorNow()))

// The passage between the screens (F94, the way «C»): one mechanism for every screen, given to the router here, where the names of the
// screens (the shell's) can be read. The album window grows out of the cover that was touched: the last touch is remembered.
router.setPassage(createScreenPassage({ nameOf: screenName }))
rememberTaps(document)

const initUI = () => {
    // The top bar, the footer and the shell of the phone, in React, in their own places outside #app
    startShell({ router, userStore, clearCaches: clearAppAlbumCaches })
}

// The language of this visit (F81): the person's choice on this device, else the country of access (a file of the site itself
// that the hosting answers by country), else the browser's. Asked now, while the page is still being read; the first draw waits for it.
const languageReady = startLanguage().catch(() => 'en')

/**
 * Bootstrap the application.
 * Waits for auth to be ready before routing.
 */
async function bootstrap() {
    console.log('🚀 App Bootstrap Starting...')

    // 0. The language (F81): known before anything is drawn, so no screen shows the other language first
    await languageReady

    // 1. Initialize UI (the shell) - doesn't depend on auth
    initUI()

    // 2. Wait for authentication to be ready
    const user = await AuthService.waitForAuth()

    if (!user) {
        console.warn('⚠️ App started without authenticated user. Some features may not work.')
        toast.warning(t('notices.app.authIssue'))
    }

    // 3. (F69) Nothing is started here when Spotify connects: the album load asks the popularity
    //    of the albums it has, through its own queue (services/albums/popularityOnConnect.js).

    // 4. Now safe to handle routes (auth and stores are ready)
    console.log('✅ Auth ready, handling route...')

    if (!window.location.pathname || window.location.pathname === '/' || window.location.pathname === '/index-v2.html') {
        router.redirect(START_PATH)
    } else {
        router.handleRouteChange()
    }

    // «Sign in» on the entry page (F80) leads to /start?signin: the sign-in window opens here
    openSignInWhenAsked({
        location: window.location,
        signedIn: isSignedIn(user),
        openSignIn: openLoginWindow,
        setAddress: (address) => router.setAddress(address, { replace: true })
    })

    console.log('🚀 App Bootstrap Complete')
}

// Start app when DOM is ready
document.addEventListener('DOMContentLoaded', bootstrap)

// What the owner published in the CMS (F82): the copy kept in the browser is applied now, the database is asked in the
// background and the first screen never waits for it; the texts that arrive make the screens draw again.
startPublishedContent()
// the order of the menu, the titles of the tabs, the icon and the mark the owner published (F100): the bars follow them when they arrive
void publishedIdentity.open()

// The measurement of use (F77): off unless the build has a project key and nobody turned it off.
// Started before the first route, so the first screen is measured; it never holds the app.
startUsageMeasurement({ router, loadPosthog: usageFeature.load, turnedOffInTheCms: usageFeature.turnedOff })

// Apple Music's state (the owner uses it): asked once, in the background, when the page is idle after the
// first paint; the account button, the panel and the phone's sheet read that one answer (F88).
checkAppleWhenIdle()

// Register Routes
// The Start screen (F83 wave 4, in React) is the first screen the person sees, so its file starts to come down now, while the login
// is asked, and not when the route asks for it; the route waits for it. It is also one of the screens that come down in the background.
const loadStart = loadScreen(() => import('./screens/start/index.ts'))
const startRoute = async () => {
    const { startView } = await loadStart()
    return startView()
}
loadStart().catch(() => {}) // no network or a slow one: the route asks again and says so
router.register(START_PATH, startRoute)
// F85 (MJRP, 2026-11-21): /home is the entry page, not a screen of the app. If the app is ever asked
// for it, it leaves to the browser (a full load); a server that answers /home with the app would loop,
// so the second ask inside the window stays and goes to /start.
router.register('/home', () => {
    if (!leaveToHome(window)) router.redirect(START_PATH + window.location.search)
    return null
})
// The albums screen (F83 wave 5a, in React): its file comes when the route asks for it and in the background. The controller of the
// session (one for the whole visit, with the load going on in the service) lives in the screen's file.
const loadAlbums = loadScreen(() => import('./screens/albums/index.ts'))
const albumsRoute = async () => {
    const { albumsView } = await loadAlbums()
    return albumsView()
}
router.register('/albums', albumsRoute)
router.register('/albums/:seriesId', albumsRoute)
// The inventory screen (F83 wave 6a, in React): its file comes when the route asks for it and in the background. The controller (one for each visit,
// hand-written) lives in the screen's file; the inventory itself is read when the person signs in (services/inventory/inventoryWiring.js, above).
const loadInventory = loadScreen(() => import('./screens/inventory/index.ts'))
router.register('/inventory', async () => {
    const { inventoryView } = await loadInventory()
    return inventoryView()
})

// TopNav v2: New entity type routes (Coming Soon). The first screen in React (F83): its file, and React with it, come when
// the person opens one of the three; the main script carries neither.
const loadComingSoon = loadScreen(() => import('./screens/coming-soon/index.ts'))
const comingSoonRoute = (kind) => async () => {
    const { comingSoonView } = await loadComingSoon()
    return comingSoonView(kind)
}
router.register('/artists', comingSoonRoute('artists'))
// Series by genre (F111): the inventory by genre, where each genre makes a series of its albums; the view is kept as the person's choice
router.register('/genres', () => {
    try { localStorage.setItem(INVENTORY_VIEW_KEY, GENRE_VIEW) } catch { /* a browser that keeps nothing still shows the inventory */ }
    router.redirect('/inventory')
    return null
})
router.register('/tracks', comingSoonRoute('tracks'))
// The Blend screen (F83 wave 7b, in React): its file comes when the route asks for it and in the background. The controller that generates
// (controllers/BlendingController.js, hand-written) is shared with the playlists screen: the bundler makes it a file of its own.
const loadBlend = loadScreen(() => import('./screens/blend/index.ts'))
router.register('/blend', async () => {
    const { blendView } = await loadBlend()
    return blendView()
})

// The Painel (F82, REQ-01): only for the administrator. The gate (a small file of its own, asked for when somebody opens /admin) reads the
// person's own record (cmsAdmins/{uid}) BEFORE the Painel's file is asked for; anybody else sees «Page not found» and that file is never
// requested. Neither file is among the screens that come down in the background: the main script carries only this door.
const loadAdminGate = loadScreen(() => import('./screens/admin/gate.ts'))
const loadAdmin = loadScreen(() => import('./screens/admin/adminPanel.ts'))
const adminRoute = async () => (await loadAdminGate()).adminRoute(loadAdmin)
// one address pattern for the Painel and its sections (the router reads it as a regular expression): /admin, /admin/texts/<screen>, /admin/crate,
// /admin/recipes (F92), and any section of the kit's shell (F100): /admin is the overview; a section the Painel does not know opens the overview
router.register('/admin(/texts/:screen|/[a-z]+)?', adminRoute)

// Sprint 11 Phase 1: Spotify Auth Callback
router.register('/callback', async () => {
    const { SpotifyAuthService } = await import('./services/SpotifyAuthService.js')
    const toast = (await import('./stores/toasts.js')).default

    await SpotifyAuthService.handleCallback().then(success => {
        if (success) {
            toast.success(t('notices.app.spotifyConnected'))
        } else {
            toast.error(t('notices.app.spotifyFailed'))
        }
    })

    router.redirect(START_PATH)
    return null
})

// Redirect routes
router.register('/album-series', () => {
    router.redirect('/albums')
    return null
})
// The screens loaded late: the file comes with a deadline of 10 s (F83: after it, «no connection», not «new version»).
// loadScreen gives each file a deadline and, after a lost network, asks for it again in a way the browser does not refuse
const loadSavedPlaylists = loadScreen(() => import('./screens/saved-playlists/index.ts'))
const savedPlaylistsRoute = async () => {
    const { savedPlaylistsView } = await loadSavedPlaylists()
    return savedPlaylistsView()
}
const loadPlaylists = loadScreen(() => import('./screens/playlists/index.ts'))
const playlistsRoute = async () => {
    const { playlistsView } = await loadPlaylists()
    return playlistsView()
}
// The playlists screen (F83 wave 2): the set the blend made, or a saved batch being edited (/playlists/edit), the same screen
router.register('/playlists', playlistsRoute)
router.register('/playlists/edit', playlistsRoute)
router.register('/playlist-series', savedPlaylistsRoute)
router.register('/saved-playlists', savedPlaylistsRoute)
router.register('/series', () => {
    router.redirect('/albums')
    return null
})

// The screens in React come down in the background once the first screen is on the page (F83, REQ-10): changing screens still works
// with no network after the first load, as it did when everything was in the main script. React itself is already there: the shell is React.
prefetchScreensAfterTheFirstScreen(router, [loadStart, loadAlbums, loadInventory, loadSavedPlaylists, loadPlaylists, loadBlend, loadComingSoon])

// Global Error Handler
window.addEventListener('error', (e) => {
    console.error('Global Error:', e.error)
})

// Expose stores/router globally, for the browser console and for browser-driven checks
if (typeof window !== 'undefined') {
    import('./stores/albumSeries.js').then(m => { window.albumSeriesStore = m.albumSeriesStore })
    import('./stores/albums.js').then(m => { window.albumsStore = m.albumsStore })
    // window.playlistsStore is exposed by controllers/BlendingController.js, when a screen that uses it loads (the bundler made the store a file of its own
    // in wave 7b: importing it here would make every first screen download that file)
    import('./stores/albumLoad.js').then(m => { window.albumLoadStore = m.albumLoadStore })
    import('./services/albums/albumLoading.js').then(m => {
        window.albumLoadService = m.albumLoadService
        // F55: `await albumIdentityAudit()` in the console counts, read-only, the albums that are not the album asked for
        window.albumIdentityAudit = m.countWrongAlbums
    })
    import('./services/SpotifyAuthService.js').then(m => { window.SpotifyAuthService = m.SpotifyAuthService })
    import('./services/SpotifyService.js').then(m => { window.SpotifyService = m.SpotifyService })
    window.router = router
}
