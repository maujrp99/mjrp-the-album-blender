// cópia carimbada do kit do admin do MJRP Harness · admin-kit v1.3.1 · não edite aqui — edite no harness (kits/admin-kit/) e rode `new_project.py --refresh-admin-kit`
// The switch of a feature (F386, REQ-01; TASK-09). The risks: a state that could not be read shown as «off» (and then turned on over
// an unknown), a change that happens without the question, and a second lock that is not said. Each state is drawn; the question is
// clicked on the stage (the same one as the rich field's), and the project hears only the confirmed change.
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { SKIP, importComponent, installClientHarness } from './support/client-harness.mjs';
import { STAGE_STUBS, all, htmlOf, one, stage } from './support/editor-stage.mjs';

installClientHarness(STAGE_STUBS);
const { SwitchCard } = SKIP ? {} : await importComponent('components/SwitchCard.tsx');

function mount(props = {}) {
    const flips = [];
    const card = stage(SwitchCard, { id: 'values', name: 'Values', state: 'off', what: 'Shows the values.', where: 'Album page', off: 'No values.', onFlip: (next) => flips.push(next), ...props });
    const view = { tree: card.render() };
    const draw = () => { view.tree = card.render(); return view.tree; };
    const find = (act) => one(view.tree, (node) => node.props['data-act'] === act);
    return { flips, view, draw, find, html: () => htmlOf(view.tree) };
}

test('cada estado: ligada, desligada e «não foi possível ler» (que nunca aparece como desligada e não se muda)', () => {
    for (const [state, checked, tag, disabled] of [['on', true, 'On', false], ['off', false, 'Off', false], ['unknown', false, 'Could not be read', true]]) {
        const page = mount({ state });
        const toggle = page.find('switch-toggle');
        assert.equal(toggle.props['aria-checked'], checked, state);
        assert.equal(Boolean(toggle.props.disabled), disabled, state);
        assert.equal(one(page.view.tree, (node) => node.props['data-switch-tag'])?.children[0].text, tag, state);
        assert.equal(page.view.tree[0].props['data-state'], state);
        assert.equal(htmlOf(toggle).includes('>Off<'), state === 'off', `só a desligada diz «Off» na chave: ${state}`);
    }
    assert.match(mount().html(), /What it does[\s\S]*Shows the values[\s\S]*Where it shows[\s\S]*Album page[\s\S]*With it off[\s\S]*No values/);
});

test('o clique pergunta antes; só o «sim» muda, e a mudança vai para o lado contrário do estado', () => {
    for (const [state, next] of [['off', true], ['on', false]]) {
        const page = mount({ state });
        assert.equal(page.find('switch-yes'), null, 'sem a pergunta antes do clique');
        page.find('switch-toggle').props.onClick(); page.draw();
        assert.deepEqual(page.flips, [], 'perguntar não muda');
        assert.match(page.html(), state === 'off' ? /Turn on Values\?/ : /Turn off Values\?/);
        page.find('switch-no').props.onClick(); page.draw();
        assert.equal(page.find('switch-yes'), null);
        assert.deepEqual(page.flips, [], 'o «não» não muda');
        page.find('switch-toggle').props.onClick(); page.draw();
        page.find('switch-yes').props.onClick(); page.draw();
        assert.deepEqual(page.flips, [next]);
        assert.equal(page.find('switch-yes'), null, 'a pergunta fecha');
    }
});

test('sem a pergunta (confirm: false), o clique muda na hora, para o lado contrário', () => {
    const page = mount({ state: 'on', confirm: false });
    page.find('switch-toggle').props.onClick(); page.draw();
    assert.deepEqual(page.flips, [false]);
    assert.equal(page.find('switch-yes'), null);
    const unreadable = mount({ state: 'unknown', confirm: false });
    assert.ok(unreadable.find('switch-toggle').props.disabled, 'ilegível não gira nem sem a pergunta');
});

test('a chave espera enquanto a mudança corre; o resultado e a segunda trava aparecem como o projeto os dá', () => {
    assert.ok(mount({ busy: true }).find('switch-toggle').props.disabled);
    const page = mount({ lock: { title: 'Server lock', text: 'closed now', warn: true }, outcome: { step: 'failed', message: 'It did not save.' } });
    const lock = one(page.view.tree, (node) => 'data-switch-lock' in node.props);
    assert.match(htmlOf(lock), /Server lock[\s\S]*closed now/);
    assert.match(String(lock.props.className), /warn/);
    const result = one(page.view.tree, (node) => node.props['data-switch-save']);
    assert.equal(result.props['data-switch-save'], 'failed');
    assert.equal(result.props.role, 'alert');
    assert.equal(all(mount().view.tree, (node) => 'data-switch-lock' in node.props).length, 0, 'sem trava, sem linha');
});
