/**
 * adminCheck - «is the account at this browser the administrator?» put together with the real login and the real record (F82, F100).
 * The gate of /admin and the link to the Painel in the account panel ask the same question; this file is asked for only
 * when somebody is signed in, so the main script does not carry the database read.
 */
import { AuthService } from '../AuthService.js'
import { ADMINISTRATOR, createAdminAccess } from './adminAccess.js'
import { readAdminRecord } from './adminContent.js'

export const isAdministrator = createAdminAccess({ currentUser: () => AuthService.getCurrentUser(), readAdmin: readAdminRecord })

/** True only when the answer is exactly «administrator»; a guest, another account and a check that failed are false. */
export const isAdministratorNow = async () => (await isAdministrator()) === ADMINISTRATOR
