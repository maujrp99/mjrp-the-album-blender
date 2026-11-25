/**
 * So many calls per person per window (F59, slice C).
 *
 * createRateLimiter({ limit, windowMs }) is an Express middleware that comes AFTER requireUser:
 * it counts by `req.user.uid`. Over the limit it answers 429 with `Retry-After` in seconds (and with
 * the name `reason`, on a route that names its failures).
 * The count lives in the memory of this server instance: with more than one instance each one
 * counts on its own, so the real ceiling is `limit` times the number of instances. That is
 * enough to stop one login from spending without end; it is not a billing guarantee.
 */
const { failure, respond } = require('./outcome')

function createRateLimiter ({ limit, windowMs, now = () => Date.now(), reason }) {
  const seen = new Map() // uid -> { count, startedAt }

  function forget (moment) {
    for (const [uid, entry] of seen) {
      if (moment - entry.startedAt >= windowMs) seen.delete(uid)
    }
  }

  function limiter (req, res, next) {
    const uid = req.user && req.user.uid
    if (!uid) return respond(res, failure('unauthorized'))

    const moment = now()
    forget(moment)

    const entry = seen.get(uid) || { count: 0, startedAt: moment }
    if (entry.count >= limit) {
      const waitSeconds = Math.max(1, Math.ceil((entry.startedAt + windowMs - moment) / 1000))
      return respond(res, failure('rate_limited', { retryAfterSeconds: waitSeconds, reason }))
    }
    entry.count += 1
    seen.set(uid, entry)
    return next()
  }

  limiter.size = () => seen.size
  return limiter
}

const DAY_ZONE = 'America/Sao_Paulo'
const dayFormat = new Intl.DateTimeFormat('en-CA', { timeZone: DAY_ZONE, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' })

/** The calendar day of a moment in America/Sao_Paulo ('YYYY-MM-DD') and the seconds left until that day ends. */
function dayOf (moment) {
  const parts = Object.fromEntries(dayFormat.formatToParts(new Date(moment)).map(part => [part.type, part.value]))
  const secondsIn = Number(parts.hour) * 3600 + Number(parts.minute) * 60 + Number(parts.second)
  return { key: `${parts.year}-${parts.month}-${parts.day}`, secondsLeft: Math.max(1, 86400 - secondsIn) }
}

/**
 * So many calls per person per CALENDAR DAY of America/Sao_Paulo (F99): the count starts again at midnight there, not
 * a day after the first call. Same place in the chain, same count by `req.user.uid`, same answer (429 `rate_limited`,
 * `Retry-After` until the next midnight there, and the name `reason`); memory of this instance, as above.
 */
function createDailyLimiter ({ limit, now = () => Date.now(), reason }) {
  const seen = new Map() // uid -> { count, day }

  function limiter (req, res, next) {
    const uid = req.user && req.user.uid
    if (!uid) return respond(res, failure('unauthorized'))

    const { key, secondsLeft } = dayOf(now())
    for (const [other, entry] of seen) {
      if (entry.day !== key) seen.delete(other)
    }

    const entry = seen.get(uid) || { count: 0, day: key }
    if (entry.count >= limit) return respond(res, failure('rate_limited', { retryAfterSeconds: secondsLeft, reason }))
    entry.count += 1
    seen.set(uid, entry)
    return next()
  }

  limiter.size = () => seen.size
  return limiter
}

module.exports = { createRateLimiter, createDailyLimiter, DAY_ZONE }
