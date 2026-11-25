/**
 * What the Painel uses to save the switches of the features (F93, REQ-01): the repository that writes `published/site`.
 */
import { publishedSiteWriter } from '../../repositories/publishedSite.js'

export const switchesWriter = () => publishedSiteWriter()
