/**
 * featureGate - the one place that says whether a feature with a switch is on, and the one caller of the registry's
 * `import()` (F93, REQ-03, REQ-06, REQ-07, REQ-09; NFR-03). A screen asks `load(id)`: on, it gets the module of the
 * feature; anything else, it gets `null` and the module is NEVER asked for, so nothing of it reaches the browser.
 *
 * What the CMS says (`switches()`, the site's reader of `published/site`):
 *   off      the key is false, read now or in the copy kept in the browser (a copy can only turn OFF)
 *   on       the key was READ now and is true (never from the copy)
 *   default  the document was read and says nothing of the key, or there is no document: the default of the key
 *   unknown  no reading (not read yet, the read failed, it took too long, the document is out of shape) and no copy
 *            that turns the key off. Unknown is not off: the reason is kept.
 * What each key does with it is declared in shared/content/switches.js:
 *   ask-server    (Discogs) off in the CMS is off, and the server is not even asked; on or unknown, the server is the
 *                 authority (its two locks): on, off or its own «unknown», which shows nothing and is said apart
 *   follow-build  (usage measurement) the CMS can only turn it OFF; anything else follows the build, and it never
 *                 waits for the read, so the first screen of a new visitor is measured
 *   closed        on only when the CMS, read now, says on
 * Pure: every piece comes from outside (services/features/featureWiring.js puts the real ones together).
 */
import { SWITCHES, switchValue } from '@shared/content/switches.js'

export const FeatureState = Object.freeze({ ON: 'on', OFF: 'off', UNKNOWN: 'unknown' })
const { ON, OFF, UNKNOWN } = FeatureState

const answer = (state, reason) => Object.freeze({ state, reason })

/** What the CMS says of a key, from what the reader holds now. */
export function cmsSays(id, { values, source, reason }) {
    if (values?.[id] === false) return answer(OFF, source === 'copy' ? 'cms_off_copy' : 'cms_off')
    if (source === 'published') return switchValue(id, values) ? answer(ON, 'cms_on') : answer(OFF, 'cms_default')
    if (reason === 'not_found') return SWITCHES[id].default ? answer(ON, 'cms_default') : answer(OFF, 'cms_default')
    return answer(UNKNOWN, reason || 'not_read')
}

/**
 * @param {Object} pieces
 * @param {Record<string, { id: string, load: Function|null }>} pieces.registry - features/registry.js
 * @param {() => { values: Object, source: string, reason: string }} pieces.switches - the reader's switches, now
 * @param {() => Promise<*>} pieces.settled - settles when the first read of the switches ended, one way or another
 * @param {Record<string, (options: { signal?: AbortSignal }) => Promise<'on'|'off'|'unknown'>>} [pieces.askServer] - by feature
 * @param {Record<string, () => boolean>} [pieces.buildSays] - by feature: what the build of the site says
 * @param {{ warn: Function }} [pieces.logger]
 */
export function createFeatureGate({ registry, switches, settled, askServer = {}, buildSays = {}, logger = console }) {
    const known = new Map()
    const listeners = new Set()
    const feature = (id) => {
        if (!Object.hasOwn(registry, id) || !Object.hasOwn(SWITCHES, id)) throw new Error(`featureGate: "${id}" is not a feature with a switch`)
        return registry[id]
    }
    const keep = (id, said) => {
        const before = known.get(id)
        known.set(id, said)
        if (said.state === UNKNOWN) logger.warn(`[featureGate] "${id}" is unknown (${said.reason}), not off: it is not shown`)
        if (before?.state !== said.state) listeners.forEach(listener => listener(id, said))
        return said
    }

    /** The file of the registry that asks the server about a feature, or null (none, or it did not come). */
    async function lockOf(id) {
        const { lock } = registry[id]
        if (typeof lock !== 'function') return null
        try { return await lock() } catch { return null }
    }

    async function fromServer(id, cms, signal) {
        if (cms.state === OFF) return cms // the owner turned it off: the server is not asked, and the file that asks is not downloaded
        const ask = askServer[id] ?? (await lockOf(id))?.ask
        if (!ask) return answer(UNKNOWN, 'no_server')
        let said
        try { said = await ask({ signal }) } catch { said = null }
        if (said === ON) return answer(ON, cms.state === ON ? 'both_locks' : 'server_on')
        if (said === OFF) return answer(OFF, 'server_off')
        return answer(UNKNOWN, said === UNKNOWN ? 'server_unknown' : 'server_no_answer')
    }

    return {
        /**
         * What is known NOW, with no waiting and no question: the last answer of `resolve`, else what the CMS says.
         * @returns {{ state: 'on'|'off'|'unknown', reason: string }}
         */
        state(id) {
            feature(id)
            if (known.has(id)) return known.get(id)
            const cms = cmsSays(id, switches())
            const rule = SWITCHES[id].whenUnknown
            if (cms.state === OFF) return cms
            // the server was not asked yet: «on» in the CMS alone turns nothing on (two locks)
            if (rule === 'ask-server') return answer(UNKNOWN, 'server_not_asked')
            if (rule === 'follow-build') return buildSays[id]?.() ? answer(ON, 'build_on') : answer(OFF, 'build_off')
            return cms.state === UNKNOWN ? answer(OFF, `closed_${cms.reason}`) : cms
        },
        /** Did the CMS turn this off, as far as the browser knows now (the copy included)? Never waits. */
        turnedOff: (id) => { feature(id); return cmsSays(id, switches()).state === OFF },
        /**
         * Whether the feature is on, asked properly (it may wait for the read of the switches, and ask the server).
         * @param {string} id
         * @param {{ signal?: AbortSignal }} [options]
         * @returns {Promise<{ state: 'on'|'off'|'unknown', reason: string }>} never throws
         */
        async resolve(id, { signal = null } = {}) {
            feature(id)
            const rule = SWITCHES[id]
            if (rule.whenUnknown === 'follow-build') {
                const cms = cmsSays(id, switches())
                if (cms.state === OFF) return keep(id, cms)
                return keep(id, buildSays[id]?.() ? answer(ON, 'build_on') : answer(OFF, 'build_off'))
            }
            try { await settled() } catch { /* a read that failed is a state the reader already holds */ }
            const cms = cmsSays(id, switches())
            if (rule.whenUnknown === 'ask-server') return keep(id, await fromServer(id, cms, signal))
            return keep(id, cms.state === UNKNOWN ? answer(OFF, `closed_${cms.reason}`) : cms)
        },
        /**
         * The module of the feature when it is on, else null. The `import()` of the registry is called here and nowhere
         * else, and only for a feature that is on.
         * @returns {Promise<Object|null>} null too when the file did not come (said in the console)
         */
        async load(id, options) {
            const { load } = feature(id)
            const said = await this.resolve(id, options)
            if (said.state !== ON || typeof load !== 'function') return null
            try {
                return await load()
            } catch (error) {
                logger.warn(`[featureGate] the module of "${id}" did not come:`, error)
                return null
            }
        },
        /** The file that asks the server about a feature (the Painel shows its answer), or null. */
        lock: (id) => { feature(id); return lockOf(id) },
        /** Be told when the state of a feature changes. @returns {() => void} stops listening */
        onChange(listener) {
            listeners.add(listener)
            return () => { listeners.delete(listener) }
        }
    }
}
