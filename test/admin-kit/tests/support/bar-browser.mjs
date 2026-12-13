// cópia carimbada do kit do admin do MJRP Harness · admin-kit v1.3.1 · não edite aqui — edite no harness (kits/admin-kit/) e rode `new_project.py --refresh-admin-kit`
// The top bar of `KitApp` measured in a real browser (UAT-648): the mini DOM of the other tests has no layout, and the bar's
// height is a layout fact. The page is the kit's own (`KitApp` with the example schema, `kit.css`, `required.css`, the example
// skin), bundled by esbuild and driven by Playwright; both come from the Control Center's `web/node_modules`, so a copy of the
// kit with no such folder gets a `SKIP` reason and the test does not run. Nothing is served and nothing leaves the machine.
import { createRequire } from 'node:module';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const KIT = path.resolve(import.meta.dirname, '..', '..');
// The harness's own checkout, or the main checkout when this one is a worktree (`.claude/worktrees/<name>`), or the folder in MJRP_CC_WEB.
const WEB = [path.resolve(KIT, '..', '..', 'apps', 'control-center', 'web'), path.resolve(KIT, '..', '..', '..', '..', '..', 'apps', 'control-center', 'web'), process.env.MJRP_CC_WEB].filter(Boolean)
    .find((folder) => existsSync(path.join(folder, 'node_modules', 'playwright-core')) && existsSync(path.join(folder, 'node_modules', 'esbuild')));
const need = (name) => createRequire(path.join(WEB, 'package.json'))(name);

export const BAR_SKIP = !WEB ? 'no playwright-core and esbuild beside the Control Center (apps/control-center/web/node_modules)'
    : !existsSync(path.join(KIT, 'node_modules', 'react-dom')) ? 'react-dom is not installed (npm install)' : false;

const WORDS = {
    pt: { menu: 'Menu', saved: 'Tudo salvo', unsaved: '{count} alterações sem salvar', unsavedOne: '1 alteração sem salvar', save: 'Salvar', saving: 'Salvando', day: 'Dia', night: 'Noite', discard: { label: 'Descartar', confirm: 'Descartar tudo sem salvar?' } },
    en: { menu: 'Menu', saved: 'All saved', unsaved: '{count} unsaved changes', unsavedOne: '1 unsaved change', save: 'Save', saving: 'Saving', day: 'Day', night: 'Night', discard: { label: 'Discard', confirm: 'Discard everything unsaved?' } },
};

const ENTRY = (language, withDiscard) => `
import { createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { KitApp } from ${JSON.stringify(path.join(KIT, 'ui', 'react.ts'))};
import { EXAMPLE_SCHEMA } from ${JSON.stringify(path.join(KIT, 'tests', 'example', 'example-schema.mjs'))};
import { memoryNavigation } from ${JSON.stringify(path.join(KIT, 'tests', 'example', 'example-navigation.mjs'))};
const words = ${JSON.stringify(WORDS[language])};
const texts = new Proxy({ problems: {}, ...words }, { get: (target, key) => (key === 'rich' ? undefined : key in target ? target[key] : '«' + String(key) + '»') });
const values = { headline: { en: 'Good food', es: '', state: 'ok' }, recipes: [] };
const ports = {
    texts, navigation: memoryNavigation({ path: 'front' }), imageRule: () => '', hrefOf: (p) => '/kit/' + p, signInHref: '/in',
    load: async () => ({ ok: true, value: { values, version: 'v1' } }),
    save: async () => ({ ok: true, value: { version: 'v2' } }),
};
createRoot(document.getElementById('root')).render(h(KitApp, {
    schema: EXAMPLE_SCHEMA, ports, brand: { name: 'Cookbook', small: 'admin' }, group: 'Sections', overview: { title: 'Overview', subtitle: 'All of it' },
    tone: 'day', onTone: () => {}, ...(${withDiscard} ? { discard: words.discard } : {}),
}));`;

/** One page per run, from the source of its entry: the folder holds the bundle and the page, and goes away with `close()`. */
export async function pageOf(source, language = 'en') {
    const dir = mkdtempSync(path.join(tmpdir(), 'ak-bar-'));
    const entry = path.join(dir, 'entry.jsx');
    writeFileSync(entry, source);
    const esbuild = need('esbuild');
    const result = await esbuild.build({
        entryPoints: [entry], bundle: true, write: false, format: 'iife', jsx: 'automatic', loader: { '.ts': 'ts' }, nodePaths: [path.join(KIT, 'node_modules')],
        alias: { '@mjrp/admin-kit-core': path.join(KIT, 'core', 'index.js') }, define: { 'process.env.NODE_ENV': '"production"' }, logLevel: 'silent',
    }).finally(() => esbuild.stop()); // else its helper process keeps the test run from ending
    const css = ['ui/kit.css', 'ui/required.css', 'tests/example/example-skin.css'].map((file) => readFileSync(path.join(KIT, file), 'utf8')).join('\n');
    const page = path.join(dir, 'page.html');
    const script = result.outputFiles[0].text.replaceAll('</script', '<\\/script');
    writeFileSync(page, `<!doctype html><html lang="${language}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><style>${css}</style></head><body><div id="root"></div><script>${script}</script></body></html>`);
    return { url: pathToFileURL(page).href, close: () => rmSync(dir, { recursive: true, force: true }) };
}

const build = (language, withDiscard) => pageOf(ENTRY(language, withDiscard), language);

/** The engines this machine can open, `chromium` always tried first. */
export async function openEngines() {
    const playwright = need('playwright-core');
    const open = [];
    for (const name of ['chromium', 'webkit']) {
        try { open.push({ name, browser: await playwright[name].launch() }); } catch { /* engine not installed here */ }
    }
    return open;
}

/** The height of the bar at rest, with the button shown and with the question shown, at one width (`spill`: how far the bar's content goes past its edge, 0 when nothing does; `cut`: which of the question, the save state, «Save» and the language keys is clipped, with the question asked; `titleWidth`: the room the title has). */
export async function barHeights({ browser, width, language, withDiscard = true, shot = null }) {
    const site = await build(language, withDiscard);
    const page = await browser.newPage({ viewport: { width, height: 800 } });
    try {
        await page.goto(site.url);
        const field = page.locator('main input[type="text"], main textarea').first();
        await field.waitFor();
        const height = () => page.evaluate(() => document.querySelector('.ak-top').getBoundingClientRect().height);
        const spill = () => page.evaluate(() => { const bar = document.querySelector('.ak-top'); return bar.scrollWidth - bar.clientWidth; });
        const rest = await height();
        await field.fill('Better food');
        const asking = page.locator('[data-ak-discard]');
        let button = null;
        let cut = [];
        let titleWidth = null;
        let question = null;
        if (withDiscard) {
            await asking.waitFor();
            button = await height();
            await asking.click();
            await page.locator('[data-ak-discard].confirm').waitFor();
            question = await height();
            ({ cut, titleWidth } = await page.evaluate(() => {
                const bar = document.querySelector('.ak-top');
                const parts = { question: '[data-ak-discard]', state: '.ak-savest', save: '.ak-btn.pri', language: '.ak-top > :not(h1, button, span)' };
                const clipped = (node) => node.scrollWidth > node.clientWidth + 1;
                const names = Object.keys(parts).filter((name) => { const node = bar.querySelector(parts[name]); return node && clipped(node); });
                return { cut: names, titleWidth: bar.querySelector('h1').clientWidth };
            }));
            if (shot) await page.screenshot({ path: shot, clip: { x: 0, y: 0, width, height: 260 } });
        }
        return { rest, button, question, spill: await spill(), cut, titleWidth };
    } finally {
        await page.close();
        site.close();
    }
}
