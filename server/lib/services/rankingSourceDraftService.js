/**
 * The draft of a ranking source in the Painel's chat (F99, REQ-03): what may be asked, and the answer under the contract
 * of lib/outcome.js. The model is asked by the drafter it is given (lib/rankingSourceDraft/claudeSourceDrafter.js); this
 * file knows no provider. It writes nothing anywhere: saving a source is the Painel's, after the preview.
 *
 * The request: { message, draft? }
 *   message  what the owner asks, in his words: text, not empty, up to MAX_MESSAGE_CHARS characters
 *   draft    optional: the definition he has now, to be changed. It is judged by the validator BEFORE the model is
 *            asked, and only the validated copy travels
 *
 * The answer is always judged by the one validator of the language (shared/content/rankingSource.js):
 *   success({ status: 'drafted', definition, explanation, suggestedName, reads, waitsFor })
 *       definition  as the validator wrote it (every default written)
 *       explanation what the order does, in plain words (the model's)
 *       reads       the signals it reads; waitsFor: the enrichments whoever generates must wait for
 *   success({ status: 'refused', from, why, errors, unmet, explanation }, 'not_found')   no definition comes back
 *       from 'request'  why 'out_of_language'   the model says what was asked does not fit; `unmet` says each thing
 *       from 'answer'   why 'not_in_language'   the model's definition is refused by the validator; `errors` says why
 *       from 'draft'    why 'not_in_language'   the definition sent is refused by the validator; the model is not asked
 *       from 'draft' | 'answer'   why 'unknown_version'   the definition is of a later version of the language than this
 *                       server reads: refused WHOLE and said apart, never read in part (ADR-0025)
 * A refusal is an answer (200): the chat shows it. «The AI could not be asked» is never a refusal: it is a failure, with
 * its name in `error.reason` (REASONS).
 */
const { success, failure, OUTCOMES } = require('../outcome')
const { OUTCOME_OUT_OF_LANGUAGE } = require('../rankingSourceDraft/claudeSourceDrafter')

const MAX_MESSAGE_CHARS = 2000
// A definition at the limits of the language is under 1000 characters: more than this is not one
const MAX_DRAFT_CHARS = 4000
const MAX_EXPLANATION_CHARS = 1000
// The fields of a name in the Painel hold 80 characters
const MAX_NAME_CHARS = 80
const MAX_UNMET = 6
const MAX_UNMET_CHARS = 300

const REASONS = Object.freeze({
  SESSION_EXPIRED: 'session-expired', // 401: sign in again
  NOT_AN_ADMINISTRATOR: 'not-an-administrator', // 403
  NOT_CONFIGURED: 'draft-not-configured', // 503 no key in the server; 502 the provider refuses the key
  CREDIT_EXHAUSTED: 'credit-exhausted', // 502: the provider's billing error
  SERVICE_UNAVAILABLE: 'service-unavailable', // 502, 503, 504: ask again later
  MESSAGE_TOO_LONG: 'message-too-long', // 413
  TOO_MANY_REQUESTS: 'too-many-requests', // 429, with Retry-After
  DAILY_LIMIT: 'daily-draft-limit-reached', // 429, with Retry-After until the next midnight of America/Sao_Paulo (50 a day)
  INVALID_REQUEST: 'invalid-request', // 400: a bug of the caller
  UNUSABLE: 'draft-unusable' // 502: the model's answer is not an answer in the shape asked
})

const WHY = Object.freeze({ OUT_OF_LANGUAGE: 'out_of_language', NOT_IN_LANGUAGE: 'not_in_language', UNKNOWN_VERSION: 'unknown_version' })

const INVALID = () => failure('invalid_request', { reason: REASONS.INVALID_REQUEST })
const TOO_LONG = () => failure('invalid_request', { status: 413, reason: REASONS.MESSAGE_TOO_LONG })

const isMap = (value) => value !== null && typeof value === 'object' && !Array.isArray(value)
const noDraft = (draft) => draft === undefined || draft === null
/** The size of a draft as text; a draft that cannot be written as text has no size. */
const sizeOf = (draft) => { try { return JSON.stringify(draft).length } catch { return Infinity } }

/** What makes a request unusable, in the order it is checked: [the body breaks the rule, the answer]. */
const RULES = Object.freeze([
  [(body) => typeof body.message !== 'string' || body.message.trim() === '', INVALID],
  [(body) => body.message.length > MAX_MESSAGE_CHARS, TOO_LONG],
  [(body) => !noDraft(body.draft) && !isMap(body.draft), INVALID],
  [(body) => !noDraft(body.draft) && sizeOf(body.draft) > MAX_DRAFT_CHARS, INVALID]
])

/** The failure a request is refused with, or null when it can be asked. */
function refusalOf (body) {
  if (!isMap(body)) return INVALID()
  const broken = RULES.find(([breaks]) => breaks(body))
  return broken ? broken[1]() : null
}

const cut = (text, max) => String(text).trim().slice(0, max)
/** The name the model suggests: text cut to the size of the field, or '' (an answer may lack it). */
const nameOf = (answer) => (typeof answer.suggestedName === 'string' ? cut(answer.suggestedName, MAX_NAME_CHARS) : '')

/**
 * @param {Object} deps
 * @param {Object} deps.drafter - { draft({ message, draft, language }) -> { ok: true, answer } | failure }
 * @param {() => Promise<Object>} deps.loadLanguage - the module shared/content/rankingSource.js (lib/contentCore.js)
 */
function createRankingSourceDraftService ({ drafter, loadLanguage }) {
  const refused = (from, why, { errors = [], unmet = [], explanation = null } = {}) =>
    success({ status: 'refused', from, why, errors, unmet, explanation }, OUTCOMES.NOT_FOUND)

  /** The refusal of a definition the validator did not take: a later version is said apart from «not in the language». */
  const refusedByValidator = (from, errors, language) => refused(
    from,
    errors.some(error => error.reason === language.REASON_UNKNOWN_VERSION) ? WHY.UNKNOWN_VERSION : WHY.NOT_IN_LANGUAGE,
    { errors }
  )

  /**
   * @param {*} body - the body of the request, as it came
   * @returns {Promise<Object>} a typed result of lib/outcome.js
   */
  async function draft (body) {
    const broken = refusalOf(body)
    if (broken) return broken

    const language = await loadLanguage()
    let current = null
    if (!noDraft(body.draft)) {
      const judged = language.validateRankingSource(body.draft)
      if (!judged.ok) return refusedByValidator('draft', judged.errors, language)
      current = judged.definition
    }

    const result = await drafter.draft({ message: body.message.trim(), draft: current, language })
    if (!result.ok) return result

    const { answer } = result
    const explanation = cut(answer.explanation, MAX_EXPLANATION_CHARS)
    if (answer.outcome === OUTCOME_OUT_OF_LANGUAGE || answer.definition === null || answer.definition === undefined) {
      const unmet = answer.unmet.filter(item => typeof item === 'string' && item.trim() !== '').slice(0, MAX_UNMET).map(item => cut(item, MAX_UNMET_CHARS))
      return refused('request', WHY.OUT_OF_LANGUAGE, { unmet, explanation: explanation || null })
    }

    // What the model wrote is only a proposal: the one validator says whether it is a definition
    const judged = language.validateRankingSource(answer.definition)
    if (!judged.ok) return refusedByValidator('answer', judged.errors, language)

    return success({
      status: 'drafted',
      definition: judged.definition,
      explanation,
      suggestedName: nameOf(answer),
      reads: language.signalsReadBy(judged.definition),
      waitsFor: language.enrichmentSourcesOf(judged.definition)
    })
  }

  return { draft }
}

module.exports = { createRankingSourceDraftService, MAX_MESSAGE_CHARS, MAX_DRAFT_CHARS, MAX_EXPLANATION_CHARS, MAX_NAME_CHARS, MAX_UNMET, REASONS, WHY }
