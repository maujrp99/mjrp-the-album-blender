// cópia carimbada do kit do admin do MJRP Harness · admin-kit v1.3.1 · não edite aqui — edite no harness (kits/admin-kit/) e rode `new_project.py --refresh-admin-kit`
// The default menu of an admin (F342, REQ-01): the sections every panel starts with, in the default order, then the project's
// own; and the same schema drawn by `KitApp`: the menu, the overview, the tab's block with the kit's sample tab and the
// project's own piece mounted in the «text as a file» section through the custom element.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';

import { SKIP, importComponent } from './support/client-harness.mjs';
import { createRoot, installDeepRender, tags, textOf, all } from './support/deep-render.mjs';
import { DEFAULT_MENU_EN, DEFAULT_MENU_IDS, browserIdentityBlock, defaultMenu } from './example/default-menu.mjs';
import { EXAMPLE_SCHEMA } from './example/example-schema.mjs';
import { memoryNavigation } from './example/example-navigation.mjs';

installDeepRender();

const place = {
    id: 'tab-site', title: 'Browser tab · the site', iconKey: 'tab-icon', titleKey: 'tab-title', slot: 'tab-icon', iconLabel: 'Tab icon',
    standard: { src: '/icon.svg', text: 'The standard icon.' }, titleLabels: { en: 'Tab title in English', es: 'Tab title in Spanish' },
    standardTitle: { en: 'Cookbook' }, rule: 'PNG, 512 px.',
};
const parts = () => ({
    identity: [{ id: 'company', title: 'The company', elements: [{ kind: 'field', id: 'company', label: 'Company name', key: 'company', type: 'short', single: true, required: true }] }],
    browser: [place],
    copyFile: 'texts-file',
    header: [{ id: 'menu', title: 'The menu', elements: [{ kind: 'field', id: 'nav-recipes', label: 'Recipes in the menu', key: 'navRecipes', type: 'short' }] }],
});

test('a ordem padrão: identidade, ícone e aba, texto em arquivo, topo e menu, e depois as seções do projeto', () => {
    const sections = defaultMenu(parts(), EXAMPLE_SCHEMA.sections);
    assert.deepEqual(sections.map((section) => section.id), [...DEFAULT_MENU_IDS, 'front', 'recipes', 'recipe']);
    assert.deepEqual(sections.slice(0, 4).map((section) => section.menuTitle ?? section.title), ['Identity and brand', 'Icon and tab', 'Text as a file (.md)', 'Header and menu']);
    assert.deepEqual(sections.slice(0, 4).map((section) => section.path), ['identity', 'tab', 'file', 'header']);
    assert.deepEqual(sections[2].blocks, [{ id: 'copy-file', title: '', elements: [{ kind: 'custom', id: 'texts-file' }] }]);
});

test('as palavras do projeto trocam o nome e o endereço, parte por parte; a parte dita `false` fica fora', () => {
    const words = { identity: { title: 'Identidade e marca', path: 'identidade' }, copyFile: { title: 'Texto em arquivo', menuTitle: 'Texto em arquivo (.md)', path: 'arquivo' } };
    const sections = defaultMenu({ ...parts(), header: false, words });
    assert.deepEqual(sections.map((section) => [section.id, section.menuTitle ?? section.title, section.path]), [
        ['identity', 'Identidade e marca', 'identidade'], ['browser', DEFAULT_MENU_EN.browser.title, 'tab'], ['copy-file', 'Texto em arquivo (.md)', 'arquivo'],
    ]);
    assert.deepEqual(defaultMenu({ identity: false, browser: false, copyFile: false, header: false }), []);
});

test('duas seções com o mesmo id ou o mesmo endereço são recusadas', () => {
    assert.throws(() => defaultMenu(parts(), [{ id: 'header', path: 'other', title: 'Mine', blocks: [] }]), /share the id «header»/);
    assert.throws(() => defaultMenu(parts(), [{ id: 'mine', path: 'tab', title: 'Mine', blocks: [] }]), /share the path «tab»/);
});

test('o bloco de uma aba: a aba de amostra do kit, o ícone com o padrão, a regra e o título em cada idioma lado a lado', () => {
    const block = browserIdentityBlock(place);
    assert.deepEqual(block.elements.map((element) => [element.kind, element.id]), [['custom', 'browser-identity-tab'], ['image', 'tab-icon'], ['note', 'tab-icon-rule'], ['field', 'tab-title-en'], ['field', 'tab-title-es']]);
    assert.deepEqual(block.elements[0].data, { iconKey: 'tab-icon', titleKey: 'tab-title', standard: '/icon.svg', fallback: 'Cookbook', wide: '1' });
    assert.deepEqual(block.elements.slice(3).map((field) => [field.key, field.language, field.placeholder]), [['tab-title', 'en', 'Cookbook'], ['tab-title', 'es', undefined]]);
    assert.equal(browserIdentityBlock({ ...place, rule: undefined }).elements.length, 4);
});

// ── drawn by KitApp ────────────────────────────────────────────────────────────────────────────────────────────────────

let KitApp;
const browser = {
    requestAnimationFrame: (callback) => { callback(0); return 1; }, cancelAnimationFrame() {}, scrollTo() {},
    addEventListener() {}, removeEventListener() {}, innerHeight: 0, scrollY: 0, setInterval: () => 1, clearInterval() {},
    document: { getElementById: () => null, querySelector: () => null, documentElement: { scrollHeight: 0 }, addEventListener() {}, removeEventListener() {} },
};
const kept = {};
before(async () => {
    for (const key of Object.keys(browser)) { kept[key] = Object.getOwnPropertyDescriptor(globalThis, key); globalThis[key] = browser[key]; }
    if (!SKIP) ({ KitApp } = await importComponent('components/KitApp.tsx'));
});
after(() => {
    for (const key of Object.keys(browser)) { if (kept[key]) Object.defineProperty(globalThis, key, kept[key]); else delete globalThis[key]; }
});

function panel(at) {
    const texts = new Proxy({ problems: {}, unsaved: '{count} unsaved' }, { get: (target, key) => (key === 'rich' || key === 'required' ? undefined : key in target ? target[key] : `«${String(key)}»`) });
    const seen = [];
    const ports = {
        texts, navigation: memoryNavigation(at), imageRule: (slot) => `rule of ${slot}`, hrefOf: (p) => `/kit/${p}`, signInHref: '/in',
        load: async () => ({ ok: true, value: { values: { company: 'Cookbook Ltd', 'tab-title': { en: 'My cookbook' }, headline: { en: 'Good food' } }, version: 'v1' } }),
        save: async () => ({ ok: true, value: { version: 'v2' } }),
    };
    // The project's own screen, inside the shell: it gets the scope, the saved content and the way to change it.
    const extensions = {
        'texts-file': ({ values, saved, dirty, onChange }) => {
            seen.push({ dirty, saved: saved.company });
            return { type: 'button', props: { className: 'own-piece', onClick: () => onChange({ ...values, company: 'Changed by the piece' }), children: `own screen · ${values.company}` } };
        },
    };
    const schema = { ...EXAMPLE_SCHEMA, sections: defaultMenu(parts(), EXAMPLE_SCHEMA.sections) };
    const root = createRoot({ type: KitApp, props: { schema, ports, extensions, brand: { name: 'Cookbook', small: 'admin' }, group: 'Sections', overview: DEFAULT_MENU_EN.overview, tone: 'day', onTone() {} } });
    return { root, seen };
}
const menuOf = (tree) => tags(all(tree, (node) => node.props?.className === 'ak-nav')[0], 'a').map((link) => textOf(link));

test('no KitApp: o menu abre pela visão geral e segue a ordem padrão; a visão geral lista as mesmas seções', { skip: SKIP }, async () => {
    const { root } = panel({ path: '' });
    const tree = await root.settle();
    assert.deepEqual(menuOf(tree), ['Overview', 'Identity and brand', 'Icon and tab', 'Text as a file (.md)', 'Header and menu', 'Front page', 'Recipes']);
    assert.equal(textOf(tags(tree, 'h1')[0]), 'OverviewThe whole site, top to bottom');
    assert.deepEqual(all(tree, (node) => node.props?.className === 'ak-map-row').map((row) => row.props.href), ['/kit/identity', '/kit/tab', '/kit/file', '/kit/header', '/kit/front', '/kit/recipes']);
    root.unmount();
});

test('no KitApp: «Icon and tab» mostra a aba de amostra do kit com o título gravado e um campo por idioma', { skip: SKIP }, async () => {
    const { root } = panel({ path: 'tab' });
    const tree = await root.settle();
    const sample = all(tree, (node) => String(node.props?.className).startsWith('ak-tabs'))[0];
    assert.equal(sample.props['aria-label'], '«tabSample»: My cookbook');
    assert.deepEqual(tags(sample, 'img').map((image) => image.props.src), ['/icon.svg', '/icon.svg']);
    assert.equal(all(tree, (node) => node.type === 'input' && node.props.value === 'My cookbook').length, 1);
    root.unmount();
});

test('no KitApp: a tela própria do projeto entra na seção pelo elemento custom, lê o gravado e muda o conteúdo pelo painel', { skip: SKIP }, async () => {
    const { root, seen } = panel({ path: 'file' });
    let tree = await root.settle();
    assert.equal(textOf(tags(tree, 'h1')[0]), 'Text as a file«Download the texts, edit them elsewhere and send them back»'.replace(/[«»]/g, ''));
    const piece = all(tree, (node) => node.props?.className === 'own-piece')[0];
    assert.equal(textOf(piece), 'own screen · Cookbook Ltd');
    assert.deepEqual(seen.at(-1), { dirty: false, saved: 'Cookbook Ltd' });
    piece.props.onClick();
    tree = root.draw();
    assert.equal(textOf(all(tree, (node) => node.props?.className === 'own-piece')[0]), 'own screen · Changed by the piece');
    assert.deepEqual(seen.at(-1), { dirty: true, saved: 'Cookbook Ltd' }, 'a peça vê que há algo sem salvar e ainda tem o gravado para desfazer');
    assert.equal(textOf(all(tree, (node) => String(node.props?.className).startsWith('ak-savest'))[0]), '«unsavedOne»');
    root.unmount();
});
