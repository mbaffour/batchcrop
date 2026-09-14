// Drives the real index.html through headless Chrome for the fixes that
// genuinely need a Canvas/Image/DOM (BC-1, BC-2, BC-3, BC-6, BC-9) — see
// tests/harness.html for what actually runs inside the page, and
// tests/pure.test.mjs for the checks that don't need a browser at all.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { serveDir } from './serve.mjs';

const execFileP = promisify(execFile);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.join(__dirname, '..');

const CHROME_CANDIDATES = [
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  process.env.CHROME_PATH,
].filter(Boolean);

async function findChrome() {
  const fs = await import('node:fs');
  for (const p of CHROME_CANDIDATES) if (fs.existsSync(p)) return p;
  throw new Error('no headless Chrome binary found (checked: ' + CHROME_CANDIDATES.join(', ') + ')');
}

test('browser harness: BC-1/BC-2/BC-3/BC-6/BC-9 exercised against the real shipped index.html', async (t) => {
  let chrome;
  try { chrome = await findChrome(); }
  catch (e) { t.skip(e.message); return; }

  const { port, stop } = await serveDir(repoRoot);
  try {
    const url = `http://127.0.0.1:${port}/tests/harness.html`;
    const { stdout } = await execFileP(chrome, [
      '--headless=new', '--disable-gpu', '--no-sandbox',
      '--virtual-time-budget=15000',
      '--dump-dom', url,
    ], { timeout: 30000, maxBuffer: 10 * 1024 * 1024 });

    const titleMatch = stdout.match(/<title>DONE:([\s\S]*?)<\/title>/);
    assert.ok(titleMatch, 'harness did not finish (no DONE: title found) — dumped DOM:\n' + stdout.slice(0, 4000));

    const results = JSON.parse(titleMatch[1].replace(/&quot;/g, '"').replace(/&amp;/g, '&'));
    const failed = results.filter(r => !r.pass);
    for (const r of results) {
      t.diagnostic((r.pass ? 'PASS' : 'FAIL') + ' — ' + r.name + (r.detail ? ' :: ' + r.detail : ''));
    }
    assert.equal(failed.length, 0, 'failing sub-checks: ' + JSON.stringify(failed, null, 2));
  } finally {
    await stop();
  }
});
