// BC-7: BatchCrop is offline-first — nothing should point off-origin. This
// mirrors DataMask's equivalent check so both sister tools are guarded the
// same way against a network dependency creeping back in (e.g. a font link).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

test('no external http(s) URLs in src/href attributes', () => {
  const offenders = [];
  const attrRe = /(?:src|href)\s*=\s*["']([^"']+)["']/g;
  let m;
  while ((m = attrRe.exec(html))) {
    const url = m[1];
    if (/^https?:\/\//i.test(url)) offenders.push(url);
  }
  assert.deepEqual(offenders, [], 'found external URLs: ' + offenders.join(', '));
});

test('no Google Fonts / other webfont network dependency', () => {
  assert.doesNotMatch(html, /fonts\.googleapis\.com|fonts\.gstatic\.com/);
});

test('a Content-Security-Policy meta tag blocking network is present', () => {
  const m = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/);
  assert.ok(m, 'no CSP meta tag found');
  assert.match(m[1], /default-src 'none'/);
  assert.match(m[1], /connect-src 'none'/);
});

test('JSZip is vendored locally, not loaded from a CDN', () => {
  assert.match(html, /<script src="vendor\/jszip\.min\.js">/);
  assert.ok(fs.existsSync(path.join(__dirname, '..', 'vendor', 'jszip.min.js')), 'vendor/jszip.min.js is missing');
});

test('the blog page loads nothing from another host', () => {
  const blog = fs.readFileSync(path.join(__dirname, '..', 'blog.html'), 'utf8');
  assert.doesNotMatch(blog, /fonts\.googleapis\.com|fonts\.gstatic\.com|CDN/);
  assert.match(blog, /default-src 'none'/);
});
