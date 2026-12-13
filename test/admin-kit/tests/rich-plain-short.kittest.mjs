// cópia carimbada do kit do admin do MJRP Harness · admin-kit v1.3.1 · não edite aqui — edite no harness (kits/admin-kit/) e rode `new_project.py --refresh-admin-kit`
// The core's rules for a short field and for a plain text that becomes rich (F386, REQ-02 and REQ-03; TASK-05, TASK-07): what the
// project's validator calls on a text that reaches it. Table-driven: one row a case, no text of the kit pinned.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const CORE = path.resolve(import.meta.dirname, '..', process.env.ADMIN_KIT_CORE ?? 'core');
const { DIALECT, escapePlain, needsEscape, parseRich, plainText, shortProblem } = await import(pathToFileURL(path.join(CORE, 'index.js')).href);

test('o campo curto: um parágrafo só, com negrito, itálico, link e tamanho; lista, quebra e outra marca são recusadas', () => {
    const cases = [
        ['', true], ['Olá', true], ['**forte** e _leve_', true], ['[grande]{.large} aqui', true], ['[**forte** e _leve_]{.xlarge}', true], ['[um link](https://a.b/x)', true], ['[um link](/livro/x)', true],
        ['a\n\nb', 'break'], ['a  \nb', 'break'], ['a\\\nb', 'break'],
        ['- item', 'block'], ['1. item', 'block'], ['> citação', 'block'], ['### título', 'block'], ['---', 'block'], ['![d](/a.jpg)', 'block'], ['a\n\n- b', 'block'],
        ['++sublinhado++', 'mark'], ['~~riscado~~', 'mark'], ['==destaque==', 'mark'], ['x^2^', 'mark'], ['H~2~O', 'mark'], ['[**a** ==b==]{.small}', 'mark'],
    ];
    for (const [text, expected] of cases) {
        const got = shortProblem(text);
        assert.deepEqual(expected === true ? got : got.reason, expected === true ? { ok: true } : expected, JSON.stringify(text));
    }
});

/** A few thousand texts of the signs the dialect cares about, always the same ones. */
function samples(count) {
    const alphabet = ['a', 'b', ' ', '*', '_', '[', ']', '(', ')', '`', '~', '^', '=', '+', '\\', '#', '>', '-', '1', '.', '!', '{', '}', ':', '/', '"', "'", '<', '|', 'é'];
    let seed = 20261201;
    const next = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;
    return Array.from({ length: count }, () => Array.from({ length: 1 + Math.floor(next() * 10) }, () => alphabet[Math.floor(next() * alphabet.length)]).join('').trim()).filter(Boolean);
}

test('escapePlain: um texto simples de uma linha volta igual depois de escrito e lido, e o que já lia igual não muda de leitura', () => {
    assert.equal(DIALECT, 1);
    // The V0's samples are in the corpus, which stays in the harness: a child's copy of this test has the random ones only.
    const file = path.join(import.meta.dirname, 'corpus', 'albumblender.json');
    const v0 = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).entries.map((entry) => entry.text.replace(/\s*\n[\s\S]*/, '').trim()).filter(Boolean) : [];
    for (const text of [...samples(3000), ...v0]) assert.equal(plainText(parseRich(escapePlain(text))), text, JSON.stringify(text));
    for (const text of ['#', '1. a', '*a*', '[a](b)', '- x']) assert.ok(needsEscape(text), text);
    for (const text of ['Hello', 'a b', 'Albums (↑)', '50% off']) assert.ok(!needsEscape(text), text);
});
