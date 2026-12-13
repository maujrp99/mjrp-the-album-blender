// cópia carimbada do kit do admin do MJRP Harness · admin-kit v1.3.1 · não edite aqui — edite no harness (kits/admin-kit/) e rode `new_project.py --refresh-admin-kit`
// The table of texts, the approval and the previous value (F386, REQ-01; TASK-02, TASK-03). The risks: a search or an approval that
// reaches the wrong keys, a «before» shown for a text that did not change, a table that draws thousands of rows (R9, ~2,300 texts),
// and a table that decides what the project must write. Two layers: the model in plain functions (a row a case), and the table
// clicked on the stage with no browser (the same stage as the rich field's), compared by what it asks of the project.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import { SKIP, importComponent, installClientHarness } from './support/client-harness.mjs';
import { STAGE_STUBS, all, hasClass, one, stage } from './support/editor-stage.mjs';
import { installTsHooks } from './support/ts-hooks.mjs';

installTsHooks();
installClientHarness(STAGE_STUBS);
const UI = path.resolve(import.meta.dirname, '..', process.env.ADMIN_KIT_UI ?? 'ui');
const model = await import(pathToFileURL(path.join(UI, 'texts.ts')).href);
const { TextsTable } = SKIP ? {} : await importComponent('components/TextsTable.tsx');

const LANGS = ['pt', 'en'];
const screenOf = (key) => key.split('.')[0];
const pair = (pt, en, state) => ({ pt, en, ...(state ? { state } : {}) });
const VALUES = {
    'home.title': pair('Começar', 'Start'),
    'home.sub': pair('Tudo à vista', 'All in sight', 'pending'),
    'blend.run': pair('Misturar álbuns', 'Blend albums', 'pending'),
    'blend.old': pair('Antigo', 'Old'),
};
const source = (values = VALUES) => ({ values, screenOf });

test('o modelo: a busca (chave, texto, sem acento, qualquer idioma), o filtro de espera, as telas, o anterior só do que mudou e a aprovação', () => {
    const find = (query, onlyPending = false) => model.findTexts(source(), LANGS, { query, onlyPending });
    assert.deepEqual(find('MISTURAR'), ['blend.run']);
    assert.deepEqual(find('album'), ['blend.run'], 'sem acento: «álbuns» e «albums»');
    assert.deepEqual(find('home.s'), ['home.sub'], 'na chave');
    assert.deepEqual(find('', true), ['home.sub', 'blend.run'], 'só os que esperam');
    assert.deepEqual(find('antigo', true), ['blend.old'], 'a busca vence o filtro');
    assert.deepEqual(model.screensOf(source()).map(({ id, waiting }) => [id, waiting]), [['home', 1], ['blend', 1]]);
    assert.deepEqual(model.screensOf(source(), ['blend']).map(({ id }) => id), ['blend', 'home']);

    const after = { ...VALUES, 'home.title': pair('Comece', 'Start'), 'new.key': pair('x', 'y') };
    const was = model.previousOf(VALUES, after);
    assert.deepEqual(Object.keys(was).sort(), ['home.title', 'new.key'], 'só as chaves mudadas');
    assert.deepEqual(was['home.title'], VALUES['home.title']);
    assert.equal(was['new.key'], undefined, 'chave nova não tem anterior');
    assert.deepEqual(model.editedKeys(VALUES, model.withApproved(source(), ['home.sub']), LANGS), [], 'aprovar não muda o texto');

    const approved = model.withApproved(source(), ['home.sub', 'home.title', 'blend.old']);
    assert.equal(approved['home.sub'].state, undefined);
    assert.deepEqual(approved['home.title'], VALUES['home.title'], 'só toca quem espera');
    assert.equal(model.withApproved(source(), ['blend.run'], 'ok')['blend.run'].state, 'ok');
    assert.deepEqual(model.pageOf([1, 2, 3, 4, 5], 1, 2), { items: [3, 4], pages: 3, page: 1 });
    assert.deepEqual(model.pageOf([1, 2, 3], 9, 2), { items: [3], pages: 2, page: 1 }, 'a página fora do fim cai na última');
});

/** The table mounted: what the project hears is in `heard`. */
function mount(props = {}) {
    const heard = { edits: [], approvals: [] };
    const table = stage(TextsTable, {
        values: VALUES, saved: VALUES, languages: LANGS, screenOf, orphans: new Set(['blend.old']),
        onEdit: (...args) => heard.edits.push(args), onApprove: (keys) => heard.approvals.push(keys), ...props,
    });
    const view = { tree: table.render() };
    const draw = () => { view.tree = table.render(); return view.tree; };
    const get = (predicate) => { const hit = one(view.tree, predicate); assert.ok(hit, 'the element is on the page'); return hit; };
    const rows = () => all(view.tree, (node) => node.props['data-key']).map((node) => node.props['data-key']);
    const act = (row, name) => get((node) => node.props['data-key'] === row).children && one(get((node) => node.props['data-key'] === row), (node) => node.props['data-act'] === name);
    return { heard, table, view, draw, get, rows, act };
}

test('a tabela, clicada: a tela, a aprovação de um, dos marcados e da tela, a busca, o órfão e a edição', () => {
    const page = mount();
    assert.deepEqual(page.rows(), ['home.title', 'home.sub'], 'abre na primeira tela');
    assert.ok(page.act('home.sub', 'approve') && !page.act('home.title', 'approve'), 'só quem espera tem «Aprovar»');

    page.act('home.sub', 'approve').props.onClick();
    assert.deepEqual(page.heard.approvals, [['home.sub']]);

    page.get((node) => node.props['data-screen'] === 'blend').props.onClick(); page.draw();
    assert.deepEqual(page.rows(), ['blend.run', 'blend.old']);
    const old = page.get((node) => node.props['data-key'] === 'blend.old');
    assert.ok(one(old, (node) => node.props['data-tag'] === 'orphan'), 'a marca de órfão');
    assert.equal(one(old, (node) => node.props['data-act'] === 'edit'), null, 'o órfão não se edita');

    one(page.view.tree, (node) => node.props['aria-label'] === 'Select blend.run').props.onChange({ target: { checked: true } }); page.draw();
    page.get((node) => node.props['data-act'] === 'approve-selected').props.onClick();
    assert.deepEqual(page.heard.approvals.at(-1), ['blend.run']);
    page.draw();
    page.get((node) => node.props['data-act'] === 'approve-screen').props.onClick();
    assert.deepEqual(page.heard.approvals.at(-1), ['blend.run'], 'a tela inteira: o que espera nela');

    // the search crosses the screens; the editor opens on «Edit» and tells the project of the change
    page.get((node) => node.props.type === 'search').props.onChange({ target: { value: 'tudo' } }); page.draw();
    assert.deepEqual(page.rows(), ['home.sub']);
    page.act('home.sub', 'edit').props.onClick(); page.draw();
    const box = page.get((node) => node.type === 'textarea' && node.props.lang === 'pt');
    box.props.onChange({ target: { value: 'Tudo!' } });
    assert.deepEqual(page.heard.edits, [['home.sub', 'pt', 'Tudo!']]);
});

test('o anterior só aparece sob o texto mudado, e a tabela pagina por tela', () => {
    const changed = { ...VALUES, 'home.title': pair('Comece', 'Start') };
    const page = mount({ values: changed });
    const row = page.get((node) => node.props['data-key'] === 'home.title');
    assert.deepEqual(all(row, (node) => node.props['data-was']).map((node) => node.props['data-was']), ['pt'], 'só o idioma que mudou');
    assert.equal(all(page.get((node) => node.props['data-key'] === 'home.sub'), (node) => node.props['data-was']).length, 0);
    assert.ok(one(row, (node) => node.props['data-tag'] === 'unsaved'));

    const big = mount({ pageSize: 1 });
    assert.deepEqual(big.rows(), ['home.title']);
    big.get((node) => node.type === 'button' && node.children.some((child) => child.text === 'Next')).props.onClick(); big.draw();
    assert.deepEqual(big.rows(), ['home.sub']);
});

test('R9: 2.300 textos — a tabela desenha uma página, e achar, agrupar e paginar custa poucos milissegundos', (t) => {
    const many = Object.fromEntries(Array.from({ length: 2300 }, (_, k) => [`area${k % 40}.key${k}`, pair(`Texto número ${k} em português`, `Text number ${k} in English`, k % 7 === 0 ? 'pending' : undefined)]));
    const mark = (label, run) => { const from = performance.now(); const out = run(); const took = performance.now() - from; t.diagnostic(`${label}: ${took.toFixed(1)} ms`); return { out, took }; };
    const searched = mark('search over 2300 texts', () => model.findTexts({ values: many, screenOf }, LANGS, { query: 'número 1999', onlyPending: false }));
    const grouped = mark('group 2300 texts in screens', () => model.screensOf({ values: many, screenOf }));
    assert.equal(grouped.out.length, 40);
    const first = mark('mount and draw the first page', () => mount({ values: many, saved: many, orphans: new Set() }));
    assert.equal(first.out.rows().length, 50, 'uma página de 50, não 2.300');
    const again = mark('type in the search and draw again', () => { first.out.get((node) => node.props.type === 'search').props.onChange({ target: { value: 'número 15' } }); return first.out.draw(); });
    assert.ok(first.out.rows().length <= 50);
    for (const { took } of [searched, grouped]) assert.ok(took < 100, `a conta passou de 100 ms: ${took}`);
    for (const { took } of [first, again]) assert.ok(took < 600, `o desenho passou de 600 ms: ${took}`);
});
