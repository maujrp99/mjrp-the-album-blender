/**
 * The handlers of the administrator's routes (F82), apart from Express so they are tested with no
 * server (routes/admin.js only mounts them). Each asks a service for a typed result and hands it
 * to `respond` (lib/outcome.js): the handlers build no answer of their own.
 */
const { respond } = require('../../lib/outcome')
const { LOOKS_LIKE_A_LINK } = require('../../lib/services/appleAlbumService')

/**
 * @param {Object} deps
 * @param {Object} deps.translateService - lib/services/translateService.js
 * @param {Object} [deps.appleAlbumService] - lib/services/appleAlbumService.js
 * @param {Object} [deps.rankingSourceDraftService] - lib/services/rankingSourceDraftService.js
 * @param {Object} [deps.logger] - { info(msg, meta) }
 * @param {Function} [deps.now] - () => ms
 */
function createAdminHandlers ({ translateService, appleAlbumService, rankingSourceDraftService, logger = console, now = () => Date.now() }) {
  /**
   * POST /api/admin/translate - one text into the other language. One line of log per request:
   * with what answer, in how long, in which direction and of what size. Nothing of the text, of
   * its context, of the translation or of the person is in it.
   */
  async function translate (req, res) {
    const startedAt = now()
    const body = req.body && typeof req.body === 'object' ? req.body : {}
    const result = await translateService.translate(req.body)
    logger.info('cms_translate', {
      event: 'cms_translate',
      answer: result.ok ? result.outcome : (result.reason || result.code),
      ms: now() - startedAt,
      target: typeof body.target === 'string' ? body.target.slice(0, 8) : null,
      kind: typeof body.kind === 'string' ? body.kind.slice(0, 8) : null,
      chars: typeof body.text === 'string' ? body.text.length : null
    })
    return respond(res, result)
  }

  /**
   * POST /api/admin/apple-albums - the albums of Apple Music's catalogue for a search or for an album's link (the
   * entry page's crate, F82 REQ-03). One line of log per request: with what answer, in how long, whether it was a link
   * or a search, of what size and with how many albums. Nothing of what was searched or of the person is in it.
   */
  async function appleAlbums (req, res) {
    const startedAt = now()
    const query = req.body && typeof req.body === 'object' && typeof req.body.query === 'string' ? req.body.query : null
    const result = await appleAlbumService.search(req.body)
    logger.info('cms_apple_albums', {
      event: 'cms_apple_albums',
      answer: result.ok ? result.outcome : (result.reason || result.code),
      ms: now() - startedAt,
      kind: query === null ? null : (LOOKS_LIKE_A_LINK.test(query.trim()) ? 'link' : 'term'),
      chars: query === null ? null : query.length,
      count: result.ok ? result.data.albums.length : null
    })
    return respond(res, result)
  }

  /**
   * POST /api/admin/ranking-sources/draft - a ranking source drafted by the AI from what the owner says in the chat
   * (F99, REQ-03). One line of log per request: with what answer (drafted, why it was refused, or the failure), in how
   * long, of what size and whether a definition came with it. Nothing of the message, of the definition, of the
   * explanation or of the person is in it.
   */
  async function draftRankingSource (req, res) {
    const startedAt = now()
    const body = req.body && typeof req.body === 'object' ? req.body : {}
    const result = await rankingSourceDraftService.draft(req.body)
    logger.info('cms_ranking_source_draft', {
      event: 'cms_ranking_source_draft',
      answer: result.ok ? (result.data.status === 'drafted' ? 'drafted' : `refused:${result.data.from}:${result.data.why}`) : (result.reason || result.code),
      ms: now() - startedAt,
      chars: typeof body.message === 'string' ? body.message.length : null,
      hadDraft: body.draft !== undefined && body.draft !== null
    })
    return respond(res, result)
  }

  return { translate, appleAlbums, draftRankingSource }
}

module.exports = { createAdminHandlers }
