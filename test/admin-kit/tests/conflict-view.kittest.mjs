// cópia carimbada do kit do admin do MJRP Harness · admin-kit v1.3.1 · não edite aqui — edite no harness (kits/admin-kit/) e rode `new_project.py --refresh-admin-kit`
// The conflict of a save refused by the version (F386, REQ-01; TASK-11). The risks: a choice that loses what the other person saved, an
// edit of only one side that is treated as a conflict (and asked about for nothing), and a «send» that goes out before every conflict
// has its choice. The model is plain functions (a row a case); the screen is drawn and clicked on the stage, as a project would after
// a save answered `conflict` and it read the store again.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

import { SKIP, importComponent, installClientHarness } from './support/client-harness.mjs';
import { STAGE_STUBS, all, htmlOf, one, stage } from './support/editor-stage.mjs';
import { installTsHooks } from './support/ts-hooks.mjs';

installTsHooks();
installClientHarness(STAGE_STUBS);
const UI = path.resolve(import.meta.dirname, '..', process.env.ADMIN_KIT_UI ?? 'ui');
const { conflictId, conflictsOf, resolveConflict } = await import(pathToFileURL(path.join(UI, 'conflict.ts')).href);
const { ConflictView } = SKIP ? {} : await importComponent('components/ConflictView.tsx');

const pair = (pt, en, state) => ({ pt, en, ...(state ? { state } : {}) });
// what the author read, what the store holds now (someone saved after), what the author wrote
const BASE = { title: pair('Olá', 'Hello'), menu: pair('Menu', 'Menu'), tagline: pair('A', 'A'), count: 3 };
const THEIRS = { title: pair('Oi', 'Hello'), menu: pair('Menu', 'Menu!'), tagline: pair('B', 'A'), count: 3 };
const MINE = { title: pair('Olá!', 'Hello'), menu: pair('Cardápio', 'Menu'), tagline: pair('A', 'A'), count: 4 };

test('o modelo: só conflita o que os dois lados mudaram, de jeitos diferentes, por chave e idioma', () => {
    const found = conflictsOf(BASE, THEIRS, MINE);
    assert.deepEqual(found.map(({ key, language, base, theirs, mine }) => [key, language, base, theirs, mine]), [['title', 'pt', 'Olá', 'Oi', 'Olá!']],
        'a chave `menu` mudou em idiomas diferentes (sem conflito), `tagline` e `count` só de um lado');
    assert.equal(found[0].id, conflictId('title', 'pt'));
    assert.deepEqual(conflictsOf(BASE, BASE, MINE), [], 'a loja não mudou: nada a escolher');
    assert.deepEqual(conflictsOf(BASE, { ...BASE, title: pair('Olá!', 'Hello') }, MINE), [], 'os dois mudaram igual: sem conflito');
    const whole = conflictsOf({ list: [1] }, { list: [1, 2] }, { list: [1, 3] });
    assert.deepEqual(whole.map(({ language, theirs, mine }) => [language, theirs, mine]), [['', '[1,2]', '[1,3]']], 'o que não é par de textos é uma célula só');
});

test('a resolução: a loja como está, mais o que só eu mudei, mais o lado escolhido em cada conflito', () => {
    const id = conflictId('title', 'pt');
    const theirsChoice = resolveConflict(BASE, THEIRS, MINE, { [id]: 'theirs' });
    assert.deepEqual(theirsChoice.title, pair('Oi', 'Hello'), 'manteve o da loja');
    assert.deepEqual(theirsChoice.menu, pair('Cardápio', 'Menu!'), 'o pt é meu e o en é dela: os dois passam');
    assert.equal(theirsChoice.tagline.pt, 'B', 'só ela mudou: fica');
    assert.equal(theirsChoice.count, 4, 'só eu mudei: passa');
    const mineChoice = resolveConflict(BASE, THEIRS, MINE, { [id]: 'mine' });
    assert.deepEqual(mineChoice.title, pair('Olá!', 'Hello'));
    assert.deepEqual(resolveConflict(BASE, THEIRS, MINE, {}).title, theirsChoice.title, 'sem escolha, a loja ganha: nunca se perde o que outra pessoa salvou');
    // a state is kept by whoever has it in the store; a key I removed and the store did not touch goes away
    assert.equal(resolveConflict({ a: pair('x', 'y', 'ok') }, { a: pair('x', 'y', 'ok') }, {}, {}).a, undefined);
    assert.equal(resolveConflict({ a: pair('x', 'y') }, { a: pair('z', 'y', 'pending') }, { a: pair('x', 'w') }, {}).a.state, 'pending');
});

function mount(props = {}) {
    const heard = { resolved: [], cancelled: 0 };
    const view = stage(ConflictView, { base: BASE, theirs: THEIRS, mine: MINE, onResolve: (values) => heard.resolved.push(values), onCancel: () => { heard.cancelled += 1; }, ...props });
    const page = { tree: view.render() };
    return { heard, page, draw: () => { page.tree = view.render(); }, find: (act) => one(page.tree, (node) => node.props['data-act'] === act), html: () => htmlOf(page.tree) };
}

test('a tela: as três versões de cada conflito, a escolha, o envio só com tudo escolhido e a volta', () => {
    const screen = mount();
    assert.equal(all(screen.page.tree, (node) => node.props['data-conflict']).length, 1, 'só o conflito de verdade');
    assert.match(screen.html(), /As you read it[\s\S]*Olá[\s\S]*In the store now[\s\S]*Oi[\s\S]*What you wrote[\s\S]*Olá!/);
    assert.ok(screen.find('apply').props.disabled, 'sem escolha, não envia');
    assert.equal(one(screen.page.tree, (node) => node.props['data-left'])?.props['data-left'], 1);
    const radios = all(screen.page.tree, (node) => node.props.type === 'radio');
    assert.deepEqual(radios.map((node) => node.props.value), ['theirs', 'mine']);
    radios[1].props.onChange(); screen.draw();
    assert.ok(!screen.find('apply').props.disabled);
    assert.equal(one(screen.page.tree, (node) => node.props['data-left']), null);
    screen.find('apply').props.onClick();
    assert.deepEqual(screen.heard.resolved.at(-1).title, pair('Olá!', 'Hello'), 'o que vai para salvar é a resolução com a escolha');
    screen.find('cancel').props.onClick();
    assert.equal(screen.heard.cancelled, 1);
});

test('sem conflito de verdade (cada lado mudou outra coisa): nada a escolher e o envio já vale', () => {
    const screen = mount({ theirs: { ...BASE, tagline: pair('B', 'A') }, mine: { ...BASE, count: 9 } });
    assert.equal(all(screen.page.tree, (node) => node.props['data-conflict']).length, 0);
    assert.ok(!screen.find('apply').props.disabled);
    screen.find('apply').props.onClick();
    assert.deepEqual([screen.heard.resolved[0].tagline.pt, screen.heard.resolved[0].count], ['B', 9]);
});
