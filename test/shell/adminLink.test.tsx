/**
 * The link to the Painel in the account panel (F100): only the administrator's account sees it (the owner, 2026-12-12).
 */
import { afterEach, describe, expect, it } from 'vitest'
import { act } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { useIsAdministrator, type AdminCheck } from '../../public/js/shell/adminLink'
import type { ShellUser } from '../../public/js/shell/context'

function Probe({ user, check }: { user: ShellUser | null; check: AdminCheck }) {
    return <p>{useIsAdministrator(user, check) ? 'admin' : 'not admin'}</p>
}

const owner: ShellUser = { uid: 'owner', email: 'owner@example.com', isAnonymous: false }
let root: Root | null = null
let host: HTMLDivElement | null = null

async function draw(user: ShellUser | null, check: AdminCheck): Promise<string> {
    if (!host) { host = document.createElement('div'); document.body.append(host); root = createRoot(host) }
    await act(async () => { root!.render(<Probe user={user} check={check} />) })
    await act(async () => { await Promise.resolve() })
    return host.textContent ?? ''
}

afterEach(() => { act(() => root?.unmount()); host?.remove(); root = null; host = null })

describe('useIsAdministrator', () => {
    it('is true for the account the record calls administrator', async () => {
        expect(await draw(owner, async () => true)).toBe('admin')
    })

    it('is false for another account, a failed check, a guest and nobody, and a guest is never asked', async () => {
        let asked = 0
        const counting: AdminCheck = async () => { asked++; return true }
        expect(await draw(owner, async () => false)).toBe('not admin')
        expect(await draw({ ...owner, uid: 'other' }, () => Promise.reject(new Error('offline')))).toBe('not admin')
        expect(await draw({ uid: 'guest', isAnonymous: true }, counting)).toBe('not admin')
        expect(await draw(null, counting)).toBe('not admin')
        expect(asked).toBe(0)
    })
})
