// cópia carimbada do kit do admin do MJRP Harness · admin-kit v1.3.1 · não edite aqui — edite no harness (kits/admin-kit/) e rode `new_project.py --refresh-admin-kit`
// The kit's README (F342, REQ-02) names every piece a project can import from the screens' entrance, and the starting menu
// it points to exists: a component added to `ui/react.ts` without a line in the README fails here. The README stays in the
// harness: in a project's copy, where there is none, the test says so and skips.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

const KIT = path.resolve(import.meta.dirname, '..');
const SKIP = existsSync(path.join(KIT, 'README.md')) ? false : 'the README stays in the harness: nothing to read in a project';
const readme = SKIP ? '' : readFileSync(path.join(KIT, 'README.md'), 'utf8');
const surface = JSON.parse(readFileSync(path.join(KIT, 'api-surface.json'), 'utf8')).surface;

test('o README nomeia cada peça que a entrada das telas exporta', { skip: SKIP }, () => {
    const pieces = surface['ui/react.ts'].filter((name) => !name.startsWith('type '));
    assert.ok(pieces.includes('KitApp'));
    assert.deepEqual(pieces.filter((name) => !readme.includes(`\`${name}\``)), []);
});

test('o README diz as três camadas, o menu padrão na ordem, e aponta arquivos que existem', { skip: SKIP }, () => {
    for (const layer of ['**Components**', '**Schema**', '**Skin**']) assert.ok(readme.includes(layer), layer);
    const order = ['Visão geral', 'Identidade e marca', 'Ícone e aba', 'Texto em arquivo (.md)', 'Topo e menu'].map((name) => readme.indexOf(name));
    assert.ok(order.every((at) => at >= 0), 'the five names of the default menu');
    assert.deepEqual(order, [...order].sort((a, b) => a - b), 'in the default order');
    for (const file of readme.match(/`(?:tests|ui|core)\/[\w./-]+\.\w+`/g) ?? []) assert.ok(existsSync(path.join(KIT, file.slice(1, -1))), `${file} exists`);
});
