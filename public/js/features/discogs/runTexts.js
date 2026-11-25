/**
 * runTexts - what the feature «Discogs values» SAYS (F93 TASK-02, NFR-03; F75): the kind of a read value and the hint of its
 * origin line, the notices and the end of a run of «Update values», a read that failed. Moved out of the inventory's own
 * texts (i18n/inventoryTexts.js) with the feature; the words themselves are the feature's dictionary (texts.js).
 *
 * Everything the inventory's own texts export is exported here too, so who writes of a read value has one place to ask.
 */
import { t, tPlural } from '../../i18n/t.js'
import { failureText, say } from '../../i18n/inventoryTexts.js'
import { ValueBasis, discogsHintOf } from './readValue.js'
import { StopReason, readingNoticeOf, waitingNoticeOf, valuesOutcome as valuesOutcomeOf } from './valueRun.js'

export * from '../../i18n/inventoryTexts.js'

/** What kind of Discogs value this is, in words: a lowest asking price is never called a mean (and the other way round). */
export const discogsKindNote = (value) => t(discogsHintOf(value).kind === ValueBasis.LOWEST_FOR_SALE ? 'inventory.value.kind.lowest' : 'inventory.value.kind.suggestion')

/** The `title` of an origin line: what the value is, and when it was read, said once. */
export function discogsHint(value) {
    const { moment } = discogsHintOf(value)
    const kind = discogsKindNote(value)
    return moment ? t('inventory.value.hintRead', { kind, moment }) : t('inventory.value.hint', { kind })
}

// ---- "Update values" -------------------------------------------------------------------------------

/** What the button says while the run goes. */
export const valuesProgressText = ({ done, total }) => t('inventory.run.progress', { done, total })

const durationText = (minutes) => tPlural('inventory.run.duration', minutes, { minutes })

/** The notice of a run under way. */
export function readingNotice(progress) {
    const { done, total, minutes } = readingNoticeOf(progress)
    return {
        strong: `${valuesProgressText({ done, total })}.`,
        rest: tPlural('inventory.run.readingRest', total, { count: total, duration: durationText(minutes) }),
        action: t('inventory.run.stop')
    }
}

/** The notice of an inventory with albums that have no value and no fresh reading. */
export function waitingNotice(count) {
    const { minutes } = waitingNoticeOf(count)
    return {
        strong: tPlural('inventory.run.waiting', count, { count }),
        rest: tPlural('inventory.run.waitingRest', count, { duration: durationText(minutes) }),
        action: tPlural('inventory.run.readNow', count)
    }
}

const STOP_KEYS = Object.freeze({
    [StopReason.TOKEN_REFUSED]: 'inventory.run.out.stopped.tokenRefused',
    [StopReason.SIGN_IN]: 'inventory.run.out.stopped.signIn',
    [StopReason.LIMIT]: 'inventory.run.out.stopped.limit',
    [StopReason.OFF]: 'inventory.run.out.stopped.off'
})

function sayRunPart(part) {
    switch (part.code) {
        case 'read': return tPlural('inventory.run.out.read', part.total, { read: part.read, total: part.total })
        case 'noEdition': return tPlural('inventory.run.out.noEdition', part.count, { count: part.count })
        case 'noSuggestion': return tPlural('inventory.run.out.noSuggestion', part.count, { count: part.count })
        case 'failed': {
            const list = part.failures.map(({ failure, count }) => `${failureText(failure)} (${count})`).join(', ')
            return tPlural('inventory.run.out.failed', part.count, { count: part.count, list })
        }
        case 'unkept': return tPlural('inventory.run.out.unkept', part.count, { count: part.count })
        case 'stopped': return t(STOP_KEYS[part.reason])
        default: return t('inventory.run.out.aborted', { done: part.done, total: part.total })
    }
}

/**
 * The honest end of a run.
 * @param {Object} count - of emptyCount / countAfter, with `stopped` and `aborted`
 * @returns {{ ok: boolean, text: string }}
 */
export function valuesOutcome(count) {
    const { ok, parts } = valuesOutcomeOf(count)
    return { ok, text: say(parts, sayRunPart) }
}

/** What the person is told of ONE value read but not saved to the inventory (REQ-14). */
export const unkeptValueText = () => t('inventory.run.unkeptValue')

/** What the person is told when one album was read from its window and failed. */
export const readFailedText = (failure) => t('inventory.value.notRead', { reason: failureText(failure) })
