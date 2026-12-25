// Drives the real index.html through headless Chrome for everything that needs
// a canvas, images or a DOM — see tests/harness.html and tests/harness-ui.html
// for what runs inside the page, and tests/pure.test.mjs for the rest.
// Set CHROME_PATH if Chrome is elsewhere.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { serveDir } from './serve.mjs';
import { chromePath, runInChrome } from './chrome.mjs';

const repoRoot = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

for (const [title, page] of [
  ['browser harness: BC-1/BC-2/BC-3/BC-6/BC-9 exercised against the real shipped index.html', 'harness.html'],
  ['browser harness: the December 2026 fixes (BC-R1-xx) through the page', 'harness-ui.html'],
]) test(title, { skip: chromePath ? false : 'no Chrome found' }, async (t) => {
  const { port, stop } = await serveDir(repoRoot);
  try {
    const results = await runInChrome(`http://127.0.0.1:${port}/tests/${page}`,
      { flags: ['--window-size=1300,900', '--force-device-scale-factor=2'] });
    for (const r of results) {
      t.diagnostic((r.pass ? 'PASS' : 'FAIL') + ' — ' + r.name + (r.detail ? ' :: ' + r.detail : ''));
    }
    const failed = results.filter(r => !r.pass);
    assert.equal(failed.length, 0, 'failing sub-checks: ' + JSON.stringify(failed, null, 2));
  } finally {
    await stop();
  }
});
