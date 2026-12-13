// cópia carimbada do kit do admin do MJRP Harness · admin-kit v1.3.1 · não edite aqui — edite no harness (kits/admin-kit/) e rode `new_project.py --refresh-admin-kit`
// The top bar of `KitApp` with «Discard» (UAT-642, UAT-648), measured in a real browser. It lives apart from
// `kit-app-screen.kittest.mjs` because that file replaces the timers and the clock of the process, which Playwright needs.
import { test } from 'node:test';
import assert from 'node:assert/strict';

import { SKIP } from './support/client-harness.mjs';
import { BAR_SKIP, barHeights, openEngines } from './support/bar-browser.mjs';

// The bar's height is a layout fact, so it is measured in a real browser (`support/bar-browser.mjs`): at rest, with the button
// out and with the question asked, in both languages, from the phone to a wide screen, the height is the same (UAT-642 below
// 580 px, UAT-648 from 580 px up), and nothing of the bar spills past its edge.
test('«Descartar» (UAT-648): a barra tem a mesma altura em repouso, com o botão e com a pergunta, de 360 a 1100 px', { skip: BAR_SKIP || SKIP, timeout: 600000 }, async () => {
    const engines = await openEngines();
    assert.ok(engines.length > 0, 'at least one browser engine opens');
    try {
        for (const { name, browser } of engines) {
            for (const language of ['pt', 'en']) {
                for (const width of [360, 420, 579, 580, 600, 640, 700, 768, 800, 960, 961, 1024, 1100]) {
                    const { rest, button, question, spill, cut, titleWidth } = await barHeights({ browser, width, language });
                    const where = `${name}, ${language}, ${width} px`;
                    assert.equal(button, rest, `${where}: the button leaves the bar as it was (rest ${rest}, button ${button})`);
                    assert.equal(question, rest, `${where}: the question leaves the bar as it was (rest ${rest}, question ${question})`);
                    assert.equal(spill, 0, `${where}: nothing of the bar goes past its edge`);
                    assert.deepEqual(cut, [], `${where}: the question, the save state, «Save» and the language keys are shown whole`);
                    assert.ok(titleWidth >= 48, `${where}: the title keeps room to be read (${titleWidth} px)`);
                }
            }
        }
    } finally {
        for (const { browser } of engines) await browser.close();
    }
});
