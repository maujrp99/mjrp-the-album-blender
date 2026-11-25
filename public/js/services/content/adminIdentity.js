/**
 * What the Painel uses to save the identity of the app (F100; UAT-335): the repository that writes `published/identity`.
 */
import { publishedIdentityWriter } from '../../repositories/publishedIdentity.js'

export const identityWriter = () => publishedIdentityWriter()
