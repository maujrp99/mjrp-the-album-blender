/**
 * The link to the Painel in the account panel (F100): shown only to the administrator's account (the owner, 2026-12-12: «inclua
 * um link para o admin associado ao meu login… pode aparecer qdo clica no perfil»). The answer is the same record that guards
 * /admin (adminCheck.js), asked once per signed-in account; a guest, another account or a check that failed show nothing.
 */
import { useEffect, useState } from 'react'
import { isSignedIn } from '../utils/isSignedIn.js'
import type { ShellUser } from './context'

export type AdminCheck = () => Promise<boolean>

/** No check wired (the tests, a screen drawn alone): nobody is the administrator. The site wires the real one (app.js). */
let wiredCheck: AdminCheck = () => Promise.resolve(false)
export function setAdminCheck(check: AdminCheck): void { wiredCheck = check }
const realCheck: AdminCheck = () => wiredCheck()

export function useIsAdministrator(user: ShellUser | null, check: AdminCheck = realCheck): boolean {
    const [admin, setAdmin] = useState(false)
    const who = isSignedIn(user) ? (user?.uid || user?.email || 'signed-in') : null
    useEffect(() => {
        setAdmin(false)
        if (!who) return
        let live = true
        check().then(answer => { if (live) setAdmin(answer === true) }, () => {})
        return () => { live = false }
    }, [who, check])
    return admin
}
