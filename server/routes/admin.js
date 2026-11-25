/**
 * Admin Routes (F82): what the Painel (the CMS) asks of this server. Thin routes: the handlers live
 * in routes/handlers/admin.js and every answer is built by lib/outcome.js. The door (the
 * administrator only) and the limit are mounted in index.js, on `/api/admin` (lib/auth/guards.js).
 */
const express = require('express')
const { asyncRoute } = require('../lib/asyncRoute')
const { createAdminHandlers } = require('./handlers/admin')
const { createTranslateService } = require('../lib/services/translateService')
const { createClaudeTranslator } = require('../lib/translation/claudeTranslator')
const { createAppleAlbumService } = require('../lib/services/appleAlbumService')
const { createAppleCatalog } = require('../lib/appleMusic/catalogClient')
const { createRankingSourceDraftService } = require('../lib/services/rankingSourceDraftService')
const { createClaudeSourceDrafter } = require('../lib/rankingSourceDraft/claudeSourceDrafter')
const { loadRankingSource } = require('../lib/contentCore')

const router = express.Router()

let handlers

/**
 * @param {Object} deps
 * @param {Object} [deps.logger]
 * @param {Object} [deps.env] - the environment (ANTHROPIC_API_KEY, TRANSLATE_MODEL, RANKING_DRAFT_MODEL)
 */
function initAdminRoutes ({ logger = console, env = process.env } = {}) {
  handlers = createAdminHandlers({
    translateService: createTranslateService({ translator: createClaudeTranslator({ env, logger }) }),
    appleAlbumService: createAppleAlbumService({ catalog: createAppleCatalog({ logger }) }),
    rankingSourceDraftService: createRankingSourceDraftService({ drafter: createClaudeSourceDrafter({ env, logger }), loadLanguage: loadRankingSource }),
    logger
  })
}

/** POST /api/admin/translate - one text of the site into the other language (the administrator) */
router.post('/admin/translate', asyncRoute((req, res) => handlers.translate(req, res)))

/** POST /api/admin/apple-albums - the albums of Apple Music's catalogue for a search or an album's link (the administrator) */
router.post('/admin/apple-albums', asyncRoute((req, res) => handlers.appleAlbums(req, res)))

/**
 * POST /api/admin/ranking-sources/draft - a ranking source drafted by the AI from the chat, as data in the closed language,
 * judged by the one validator; nothing is saved (the administrator; a limit of its own, mounted in index.js)
 */
router.post('/admin/ranking-sources/draft', asyncRoute((req, res) => handlers.draftRankingSource(req, res)))

module.exports = { router, initAdminRoutes }
