// cópia carimbada do kit do admin do MJRP Harness · admin-kit v1.3.1 · não edite aqui — edite no harness (kits/admin-kit/) e rode `new_project.py --refresh-admin-kit`
// The two bars and the size of the letter, in a real browser (F386, REQ-01 and REQ-03; TASK-04, TASK-05, TASK-06): the mini DOM
// of the other tests has no selection and no `contenteditable`, and these are facts of the editor in use — typing, Enter, a range
// wrapped in a span. The page is the kit's own rich field in three settings, bundled by esbuild and driven by Playwright from the
// Control Center's `web/node_modules` (a copy with no such folder gets a skip). One page, one run, the engines this machine has.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { BAR_SKIP, openEngines, pageOf } from './support/bar-browser.mjs';

const KIT = path.resolve(import.meta.dirname, '..');
const ENTRY = `
import { createElement as h } from 'react';
import { createRoot } from 'react-dom/client';
import { RichText, RichTextField } from ${JSON.stringify(path.join(KIT, 'ui', 'react.ts'))};
window.out = {};
const field = (name, props) => h('div', { id: name }, h(RichTextField, { label: name, value: props.value ?? '', onChange: (md) => { window.out[name] = md; }, ...props }));
createRoot(document.getElementById('root')).render(h('div', null,
    field('short', { bar: 'short' }),
    field('off', { off: ['img', 'video', 'book'], value: 'um' }),
    field('full', { value: 'primeiro\\n\\nsegundo' }),
    h('button', { id: 'label-button', className: 'ak-btn', type: 'button' }, h(RichText, { inline: true, value: '[Save changes]{.xlarge}' })),
    h('div', { className: 'ak-rt-menu', style: { position: 'static', width: 220 } }, h('button', { id: 'label-row', type: 'button' }, h(RichText, { inline: true, value: 'Open [it]{.xlarge}' })))));`;

const tools = (page, name) => page.locator(`#${name} .ak-rt-bar [data-cmd]`).evaluateAll((nodes) => nodes.map((node) => node.getAttribute('data-cmd')));
const bodyOf = (page, name) => page.locator(`#${name} .ak-rt-body`);
const out = (page, name) => page.evaluate((key) => window.out[key], name);
const chooseSize = async (page, name, size) => {
    await page.locator(`#${name} [data-cmd="size"]`).click();
    await page.locator(`#${name} [data-size-pick="${size}"]`).click();
};

test('a barra curta, a barra com blocos desligados e o tamanho da letra, no editor de verdade', { skip: BAR_SKIP }, async () => {
    const engines = await openEngines();
    assert.ok(engines.length > 0, 'no engine to open');
    const site = await pageOf(ENTRY);
    try {
        for (const { name: engine, browser } of engines) {
            const page = await browser.newPage();
            await page.goto(site.url);
            await bodyOf(page, 'short').waitFor();
            const at = (what) => `${engine}: ${what}`;

            // The bars: the short one has four tools; the full one less the blocks switched off has no media, and keeps the rest.
            assert.deepEqual(await tools(page, 'short'), ['bold', 'italic', 'size', 'link'], at('short bar'));
            const off = await tools(page, 'off');
            for (const gone of ['img', 'video', 'book']) assert.ok(!off.includes(gone), at(`${gone} is off`));
            for (const kept of ['quote', 'ul', 'box', 'size']) assert.ok(off.includes(kept), at(`${kept} stays`));
            await page.locator('#off [data-cmd="plus"]').click();
            assert.equal(await page.locator('#off .ak-rt-menu [data-ins]').evaluateAll((nodes) => nodes.filter((node) => ['img', 'video', 'book'].includes(node.getAttribute('data-ins'))).length), 0, at('no media in the insert menu'));
            await page.keyboard.press('Escape');

            // A short field is one line: Enter and Shift+Enter do not break it, and a pasted break becomes a space.
            await bodyOf(page, 'short').click();
            await page.keyboard.type('Hello world');
            await page.keyboard.press('Enter');
            await page.keyboard.press('Shift+Enter');
            await page.keyboard.type('!');
            assert.equal(await out(page, 'short'), 'Hello world!', at('one line'));

            // The size: the selection takes the span, a second choice swaps it, «normal» takes it off, and it never nests.
            await page.keyboard.press('ControlOrMeta+a');
            await chooseSize(page, 'short', 'large');
            assert.equal(await out(page, 'short'), '[Hello world!]{.large}', at('large'));
            await page.keyboard.press('ControlOrMeta+a');
            await chooseSize(page, 'short', 'small');
            assert.equal(await out(page, 'short'), '[Hello world!]{.small}', at('small replaces large'));
            await page.keyboard.press('ControlOrMeta+a');
            await chooseSize(page, 'short', 'normal');
            assert.equal(await out(page, 'short'), 'Hello world!', at('normal takes it off'));

            // A selection across two paragraphs is left alone: a span would hold two blocks.
            await bodyOf(page, 'full').click();
            await page.keyboard.press('ControlOrMeta+a');
            await chooseSize(page, 'full', 'xlarge');
            assert.equal(await out(page, 'full') ?? 'primeiro\n\nsegundo', 'primeiro\n\nsegundo', at('across blocks nothing changes'));

            // The biggest size in a short label (the button and the menu row of the example skin): the label stays on one line.
            for (const id of ['label-button', 'label-row']) {
                const lines = await page.locator(`#${id} .ak-rich`).evaluate((node) => new Set(Array.from(node.getClientRects(), (rect) => Math.round(rect.top))).size);
                assert.equal(lines, 1, at(`${id} does not wrap`));
            }
            await page.close();
        }
    } finally {
        await Promise.all(engines.map(({ browser }) => browser.close()));
        site.close();
    }
});
