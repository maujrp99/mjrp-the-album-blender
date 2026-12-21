/**
 * F83 wave 8a - the recording of EVERY call the Apple Music export makes to MusicKit (and what it tells the person), the golden the
 * move of the export modules has to leave identical.
 *
 * The real chain runs: the exports (controllers/playlistExportEntries.js, then controllers/playlistExports.js), AppleMusicExportService,
 * MusicKitService, MusicKitAuth/Catalog/Library and the session ledger. Only the SDK is a stand-in (test/support/musicKitRecorder.js:
 * `window.MusicKit` and the token `fetch`), plus the toast and the pause between two creations. Every call becomes one line of ONE
 * ordered log: the token request, `configure`, `getInstance`, `authorize`, each `api.music(method, path, params, body)`, each pause,
 * each progress text, each toast, each file handed to the browser.
 *
 * The golden (test/fixtures/exportMusicKitRecording.json) was recorded ONCE, before the modules moved (RECORD_EXPORT=1): after the move
 * this test compares to it. The one line that changes with the move is `loadExports`.
 *
 * F98 (UAT-307, UAT-308) recorded it a second time, because the export changed on purpose, and compared the two recordings line by line
 * (reports/evidence/F98/raw/golden-musickit-recording.txt). Of the 28 scenarios:
 *   - the calls to MusicKit are the same in 26. They changed in «every creation fails (401...)»: a 401 is Apple Music refusing the person,
 *     so the export stops at the first creation (1 POST, it was 3); and in «the step reads the folders, the person has not authorized»,
 *     where only the words of the error changed (it has a name now);
 *   - what the person is told changed in 21: the report of the export is handed over (a new `report` line, which a window draws), and the
 *     row of notices became the one notice of an export nobody was there to read;
 *   - 6 scenarios are as they were (the folders read by the step, the file, nothing to export).
 *
 * F136 recorded it a third time, on purpose (the export uses only songs the store of the account sells). Of the 28 scenarios: the calls to
 * MusicKit changed in ONE, «a playlist with 300 tracks that carry their Apple Music id», which now asks the store first whether it sells
 * those ids (one GET /v1/catalog/us/songs?ids=…, all sold); what the person is told changed in 20 only by three new fields of the report
 * (`unavailable: []`, `replaced: 0`, `region`).
 *
 * F137 recorded it a fourth time, on purpose (the button counts the tracks while the export checks them). Of the 28 scenarios, 18 changed,
 * and only in their `progress` lines: «Exporting <name>...» became «Exporting <name>... N of M tracks», once before the first track and
 * once after each one. With the progress lines taken out, every scenario is the one of F136.
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { installMusicKitRecorder } from '../../support/musicKitRecorder.js'
import { exportRecordingScenarios, playlistsOf } from '../../support/exportRecordingScenarios.js'

const GOLDEN = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../fixtures/exportMusicKitRecording.json')
const RECORDING = process.env.RECORD_EXPORT === '1'

/** THE seam the move changes: where the export functions are asked for. */
const loadExports = () => import('../../../public/js/controllers/playlistExportEntries.js')

const log = vi.hoisted(() => ({ events: [] }))
vi.mock('../../../public/js/stores/toasts.js', () => {
    const say = (type) => (text, ms) => log.events.push(['toast', type, text, ms === undefined ? null : ms])
    const toast = { info: say('info'), success: say('success'), error: say('error'), warning: say('warning') }
    return { default: toast, toast }
})

const FROM_SCREEN = playlistsOf([{ title: 'Greatest Hits', tracks: ['One', 'Two'] }, { title: 'Deep Cuts', tracks: ['Three', 'Four'] }])

/** The file the browser was handed: its name, and the text it holds. */
function captureDownloads() {
    const blobs = new Map()
    let n = 0
    const originalCreate = URL.createObjectURL
    const originalRevoke = URL.revokeObjectURL
    const originalClick = HTMLAnchorElement.prototype.click
    URL.createObjectURL = (blob) => { const url = `blob:stand-in/${++n}`; blobs.set(url, blob); return url }
    URL.revokeObjectURL = () => { }
    HTMLAnchorElement.prototype.click = function () {
        const blob = blobs.get(this.href)
        const reader = new FileReader()
        const index = log.events.push(['download', this.download, 'pending']) - 1
        reader.onload = () => { log.events[index] = ['download', log.events[index][1], String(reader.result)] }
        reader.readAsText(blob)
        log.reading = new Promise(resolve => { reader.onloadend = resolve })
    }
    return () => { URL.createObjectURL = originalCreate; URL.revokeObjectURL = originalRevoke; HTMLAnchorElement.prototype.click = originalClick }
}

async function play(scenario) {
    log.events.length = 0
    log.reading = null
    vi.resetModules()
    const realFetch = window.fetch
    installMusicKitRecorder(window, log.events, scenario.behavior)
    const restoreDownloads = captureDownloads()
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-11-22T12:00:00Z'))
    try {
        const exportsModule = await loadExports()
        const { AppleMusicExportService } = await import('../../../public/js/services/AppleMusicExportService.js')
        const { playlistsStore } = await import('../../../public/js/stores/playlists.js')
        const { albumSeriesStore } = await import('../../../public/js/stores/albumSeries.js')
        AppleMusicExportService.pause = async (ms) => { log.events.push(['pause', ms]) }

        const optionsOf = (given) => {
            if (!given.fromScreen) return { ...given, playlists: playlistsOf(given.playlists) }
            playlistsStore.reset()
            playlistsStore.setPlaylists(FROM_SCREEN, 'sA')
            playlistsStore.setBatchName('Mix')
            albumSeriesStore.setSeries([{ id: 'sA', name: 'Road trip' }])
            albumSeriesStore.setActiveSeries('sA')
            return {}
        }
        const progress = (text) => log.events.push(['progress', text])
        // F98: the report the export hands over is part of the recording; answering «not drawn» keeps the notice in it too
        const report = (given) => { log.events.push(['report', given]); return false }
        let last = null

        for (const [index, step] of scenario.steps.entries()) {
            log.events.push(['step', index + 1])
            if (step.apple) { last = step.apple; await exportsModule.exportToAppleMusic(progress, optionsOf(step.apple), report) }
            else if (step.again) await exportsModule.exportToAppleMusic(progress, optionsOf(last), report)
            else if (step.twice) { const options = optionsOf(step.twice); await Promise.all([exportsModule.exportToAppleMusic(progress, options, report), exportsModule.exportToAppleMusic(progress, options, report)]) }
            else if (step.folders) {
                try { log.events.push(['folders', await exportsModule.listAppleFolders()]) } catch (error) { log.events.push(['folders failed', error.message]) }
            } else if (step.json) {
                await exportsModule.exportJson(step.json.fromScreen ? (optionsOf(step.json), {}) : { ...step.json, playlists: playlistsOf(step.json.playlists) })
                await log.reading
            }
        }
        return JSON.parse(JSON.stringify(log.events))
    } finally {
        vi.useRealTimers()
        restoreDownloads()
        window.fetch = realFetch
        delete window.MusicKit
    }
}

const golden = RECORDING ? {} : JSON.parse(fs.readFileSync(GOLDEN, 'utf8'))

describe('the MusicKit calls of the exports, in order (the golden of the move)', () => {
    beforeEach(() => {
        vi.spyOn(console, 'log').mockImplementation(() => { })
        vi.spyOn(console, 'error').mockImplementation(() => { })
        vi.spyOn(console, 'warn').mockImplementation(() => { })
    })
    afterEach(() => vi.restoreAllMocks())

    for (const scenario of exportRecordingScenarios) {
        it(scenario.name, async () => {
            const events = await play(scenario)
            if (RECORDING) { golden[scenario.name] = events; return }
            expect(events).toEqual(golden[scenario.name])
        })
    }

    it('every scenario has a recording and none is left over', () => {
        if (RECORDING) return
        expect(Object.keys(golden).sort()).toEqual(exportRecordingScenarios.map(scenario => scenario.name).sort())
    })

    it.skipIf(!RECORDING)('writes the golden (RECORD_EXPORT=1)', () => {
        fs.writeFileSync(GOLDEN, `${JSON.stringify(golden, null, 1)}\n`)
    })
})
