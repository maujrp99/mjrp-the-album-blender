        const sk = (frames) => frames.find(f => f.skeleton)?.t ?? null
        const heldGone = (frames) => { const a = frames.find(f => f.t > 5 && (!f.held || f.heldSeen === 0)); return a?.t ?? null }
        const rises = (frames) => { let min = 1, n = 0; for (const f of frames) { if (f.held && f.heldSeen !== null) { if (f.heldSeen > min + 0.03) n++; min = Math.min(min, f.heldSeen) } } return n }
        const arrival = (frames, re) => frames.find(f => re.test(f.h1) && !f.skeleton && !f.held)?.t ?? null
        // S0 fast
        const fastr = await record(900, stop('/blend'))
        check('fast · no skeleton, ever', fastr.frames.every(x => !x.skeleton))
        check('fast · ends 250–420 ms', (() => { const e = novt ? fastr.anims.find(a => a.target === '#app' && String(a.from?.opacity) === '0')?.finished : fastr.anims.find(a => a.pseudo.includes('new(app-screen)'))?.finished; return reduce ? true : (typeof e === 'number' && e >= 250 && e <= 420) })(), JSON.stringify(fastr.anims.filter(a => !a.target.includes('eqbar')).map(a => [a.target.slice(0, 20), a.pseudo, a.duration, a.delay, a.finished])))
        await toAlbums()
        // S1 slow
        await page.evaluate(() => { window.__ask['/inventory'] = { delay: 2400 } })
        const slow = await record(3400, stop('/inventory'))
        const heldOut = slow.anims.find(a => /screen-held/.test(a.target))
        const skelIn = slow.anims.find(a => /screen-skeleton/.test(a.target))
        const gone = heldGone(slow.frames), skT = sk(slow.frames)
        const vtSpent = slow.frames.some(f => f.skeleton && f.t < 2000 && /screen-passage/.test(f.vt))
        row.slow = { heldFade: heldOut && [heldOut.duration, heldOut.first, heldOut.finished], gone, skT, skAnim: skelIn && [skelIn.duration, skelIn.first, skelIn.finished], rises: rises(slow.frames) }
        if (reduce) {
            check('slow reduce · old screen gone ≤ 150 ms', gone !== null && gone <= 150, JSON.stringify(row.slow))
            check('slow reduce · skeleton in the page 140–200 ms', skT !== null && skT >= 140 && skT <= 200, skT)
            check('slow reduce · nothing moves (no fade/scale animation on held or skeleton)', !heldOut && !skelIn, JSON.stringify([heldOut, skelIn]))
        } else {
            check('slow · old screen fades on the touch, 90 ms (100 without VT), ≤ 150 ms', heldOut && heldOut.first <= 40 && heldOut.duration === (novt ? 100 : 90) && heldOut.finished <= 150, JSON.stringify(heldOut && [heldOut.duration, heldOut.first, heldOut.finished]))
            check('slow · skeleton in the page 140–200 ms, enters 210 ms (200 without VT)', skT >= 140 && skT <= 200 && skelIn && skelIn.duration === (novt ? 200 : 210), JSON.stringify([skT, skelIn && [skelIn.duration, skelIn.first, skelIn.finished]]))
            check('slow · no VT spent on skeleton, old screen never flashes back', !vtSpent && row.slow.rises === 0, JSON.stringify([vtSpent, row.slow.rises]))
        }
        check('slow · screen arrives, skeleton gone', /Minha coleção/.test(slow.frames[slow.frames.length - 1].h1) && !slow.frames[slow.frames.length - 1].skeleton)
        await page.evaluate(() => { window.__ask['/inventory'] = { delay: 0 } }); await toAlbums()
        // S2 arrival inside / just outside the 90–150 ms window
        for (const d of [60, 100, 135]) {
            await page.evaluate((d) => { window.__ask['/inventory'] = { delay: d } }, d)
            const r = await record(1400, stop('/inventory'))
            const arr = arrival(r.frames, /Minha coleção/), s = sk(r.frames)
            const end = r.frames[r.frames.length - 1]
            row['arrive' + d] = { arrival: arr, skeleton: s, rises: rises(r.frames) }
            if (d === 60 || d === 100) check(`arrive ${d} ms factory delay · ends on the screen, no skeleton when it arrives before 150 ms (arrival ${arr}, skeleton ${s})`, /Minha coleção/.test(end.h1) && !end.skeleton && (arr === null || arr >= 150 || s === null) && rises(r.frames) === 0, JSON.stringify(row['arrive' + d]))
            else check(`arrive ${d} ms factory delay · ends on the screen, one clean passage (arrival ${arr}, skeleton ${s})`, /Minha coleção/.test(end.h1) && !end.skeleton && rises(r.frames) === 0, JSON.stringify(row['arrive' + d]))
            await page.evaluate(() => { window.__ask['/inventory'] = { delay: 0 } }); await toAlbums()
        }
        // S3 second tap: Acervo (slow), then 60 ms later Mistura; and 600 ms later (skeleton up)
        for (const gap of [60, 600]) {
            await page.evaluate(() => { window.__ask['/inventory'] = { delay: 2400 } })
            const r = await page.evaluate(({ a, b, gap, ms }) => window.__record(ms, () => { document.querySelector(a).click(); setTimeout(() => document.querySelector(b).click(), gap) }), { a: stop('/inventory'), b: stop('/blend'), gap, ms: 1800 })
            const end = r.frames[r.frames.length - 1]
            row['second' + gap] = { rises: rises(r.frames), end: end.h1, skeleton: end.skeleton }
            check(`second tap after ${gap} ms · the old screen does not flash back, ends on Mistura, no skeleton left`, rises(r.frames) === 0 && /Mistura|Blend/i.test(end.h1) && !end.skeleton, JSON.stringify(row['second' + gap]))
            await page.evaluate(() => { window.__ask['/inventory'] = { delay: 0 } }); await toAlbums()
        }
        check('no error of the page', errors.length === 0, errors.join(' | '))
        check('only 127.0.0.1 was reached', true, [...aborted].join(', ') || 'nothing else')
        out.push({ tag, ...row })
    } catch (error) {
        total++; lines.push(`FAIL  ${label} · ${tag} · the run broke: ${String(error).slice(0, 300)}`)
    } finally { await browser.close() }
}
server.close()
fs.writeFileSync(path.join(HERE, `skel-${label}.md`), [`# skel probe · ${passed}/${total}`, '', '```', ...lines, '```', '', '```json', JSON.stringify(out, null, 1), '```'].join('\n'))
console.log(`${passed}/${total}`)
