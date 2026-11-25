/**
 * One request to Claude's Messages API, answered as a message or as a typed failure (F82, REQ-13; F99, REQ-03).
 * The only file of the server that knows Anthropic's SDK: the translation of a text (lib/translation/claudeTranslator.js)
 * and the draft of a ranking source (lib/rankingSourceDraft/claudeSourceDrafter.js) ask through it.
 *
 *   ANTHROPIC_API_KEY  the key, put in the environment by Cloud Run from the secret store (the owner's decision of
 *                      2026-11-23: a key only he creates). Read at each request and never logged. Absent: the failure
 *                      `notConfiguredReason`, and the SDK is not even loaded - the server starts and runs without it
 *
 * ask(buildBody) answers { ok: true, message } or a typed failure of lib/outcome.js, with the name a screen shows in `reason`:
 *   <notConfiguredReason>  no key; or Anthropic refuses the key (401, 403)
 *   credit-exhausted       Anthropic's billing error (402 billing_error; the 400 "credit balance" of older answers)
 *   service-unavailable    asked to wait (429), overloaded (529), broke (5xx), no connection, no answer in time
 * One try, with a deadline: a screen is waiting, and asking again is the person's choice. A bug of ours is thrown on
 * (the routes answer `internal`). The log says the kind of failure and the HTTP status: never what was asked, what was
 * answered, the key or a message of the provider.
 */
const { failure } = require('../outcome')

const SERVICE_UNAVAILABLE = 'service-unavailable'
const CREDIT_EXHAUSTED = 'credit-exhausted'
const NO_ANSWER_IN_TIME = Object.freeze({ kind: 'timeout', code: 'upstream_timeout', reason: SERVICE_UNAVAILABLE })
const NO_CONNECTION = Object.freeze({ kind: 'no-connection', code: 'upstream_failed', reason: SERVICE_UNAVAILABLE })
// A request the provider refuses (a model that does not exist, a body it does not accept): asking again changes nothing
const REQUEST_REFUSED = Object.freeze({ kind: 'request-refused', code: 'upstream_failed', reason: SERVICE_UNAVAILABLE, retryable: false })

/**
 * An answer of the API that is an error, read by its HTTP status and by the `type` the API gives it;
 * the first line that matches says the failure. `kind` is for the log.
 */
const apiFailures = (notConfiguredReason) => [
  // The older answer to an account with no credit is a 400 that only its message tells apart
  { kind: 'billing', code: 'upstream_unauthorized', reason: CREDIT_EXHAUSTED, when: ({ status, type, message }) => status === 402 || type === 'billing_error' || (status === 400 && /credit balance/i.test(message)) },
  { kind: 'key-refused', code: 'upstream_unauthorized', reason: notConfiguredReason, when: ({ status, type }) => [401, 403].includes(status) || ['authentication_error', 'permission_error'].includes(type) },
  { kind: 'busy', code: 'upstream_busy', reason: SERVICE_UNAVAILABLE, when: ({ status, type }) => [429, 503, 529].includes(status) || ['rate_limit_error', 'overloaded_error'].includes(type) },
  { ...NO_ANSWER_IN_TIME, when: ({ status }) => [408, 504].includes(status) },
  { kind: 'provider-error', code: 'upstream_failed', reason: SERVICE_UNAVAILABLE, when: ({ status }) => status >= 500 }
]

/** What is read of an error of the API: never logged whole (its message is the provider's). */
const factsOf = (error) => ({ status: Number(error.status) || 0, type: String(error.type || ''), message: String(error.message || '') })

/** The text of an answer of the Messages API, or '' (thinking blocks are not text). */
const textOf = (message) => ((message && Array.isArray(message.content)) ? message.content : [])
  .filter((block) => block && block.type === 'text' && typeof block.text === 'string')
  .map((block) => block.text)
  .join('')
  .trim()

/**
 * @param {Object} deps
 * @param {Object} [deps.env] - the environment (ANTHROPIC_API_KEY), read at each request
 * @param {Function} [deps.sdk] - the Anthropic class of `@anthropic-ai/sdk`; loaded on the first request when not given
 * @param {Object} [deps.logger]
 * @param {number} deps.timeoutMs
 * @param {string} deps.logEvent - the name of the line of log of a failure
 * @param {string} deps.notConfiguredReason - the name of «no key, or a key Anthropic refuses» on the caller's route
 */
function createClaudeMessages ({ env = process.env, sdk, logger = console, timeoutMs, logEvent, notConfiguredReason }) {
  let Anthropic = sdk || null
  let client = null
  let clientKey = null
  const known = apiFailures(notConfiguredReason)

  const keyOf = () => String(env.ANTHROPIC_API_KEY || '').trim()
  const configured = () => keyOf().length > 0
  const warn = (kind, status) => { if (logger && logger.warn) logger.warn(logEvent, { kind, status: status || null }) }

  function clientFor (key) {
    if (!Anthropic) Anthropic = require('@anthropic-ai/sdk')
    if (!client || clientKey !== key) {
      client = new Anthropic({ apiKey: key })
      clientKey = key
    }
    return client
  }

  /** An error of the SDK as a typed failure; anything else (a bug of ours) is thrown on. */
  function failureOf (error) {
    const { APIError, APIConnectionError, APIConnectionTimeoutError } = Anthropic
    if (!(error instanceof APIError)) throw error
    const say = ({ kind, code, reason, retryable }, status) => { warn(kind, status); return failure(code, { reason, retryable }) }

    if (error instanceof APIConnectionTimeoutError) return say(NO_ANSWER_IN_TIME)
    if (error instanceof APIConnectionError) return say(NO_CONNECTION)
    const facts = factsOf(error)
    return say(known.find((line) => line.when(facts)) || REQUEST_REFUSED, facts.status)
  }

  /**
   * @param {() => Object} buildBody - the body of the request, built only when there is a key
   * @returns {Promise<{ ok: true, message: Object } | Object>} a typed failure of lib/outcome.js otherwise
   */
  async function ask (buildBody) {
    const key = keyOf()
    if (!key) return failure('not_configured', { reason: notConfiguredReason })
    const body = buildBody()
    try {
      return { ok: true, message: await clientFor(key).messages.create(body, { timeout: timeoutMs, maxRetries: 0 }) }
    } catch (error) {
      return failureOf(error)
    }
  }

  return { configured, ask, warn }
}

module.exports = { createClaudeMessages, textOf, SERVICE_UNAVAILABLE, CREDIT_EXHAUSTED }
