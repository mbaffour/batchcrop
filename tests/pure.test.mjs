// Pure-logic checks that don't need a browser: extract the actual function
// source out of the shipped index.html (never re-implement it by hand — we
// want to test the real, currently-committed code) and exercise it with a
// stub `S` in place of the app's real closed-over state.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');

function extractFunction(name) {
  // Matches `function <name>(...) { ... }` with brace-balanced body — a
  // simple regex can't balance braces, so scan manually from the match.
  const start = html.indexOf(`function ${name}(`);
  assert.ok(start >= 0, `function ${name} not found in index.html`);
  let i = html.indexOf('{', start);
  let depth = 0, end = i;
  for (; end < html.length; end++) {
    if (html[end] === '{') depth++;
    else if (html[end] === '}') { depth--; if (depth === 0) { end++; break; } }
  }
  return html.slice(start, end);
}

function loadWithStubState(fnNames, stubS) {
  const src = fnNames.map(extractFunction).join('\n\n');
  const context = { S: stubS, console };
  vm.createContext(context);
  vm.runInContext(src + '\n' + fnNames.map(n => `this.${n} = ${n};`).join('\n'), context);
  return context;
}

test('getFilename: extension follows S.fmt and label is sanitised', () => {
  const ctx = loadWithStubState(['safeName', 'getFilename'], { fmt: 'jpeg' });
  assert.equal(ctx.getFilename({ label: 'scan 01' }, 0, ''), 'scan_01.jpg');
  assert.equal(ctx.getFilename({ label: '' }, 2, ''), 'image_3.jpg');
  assert.equal(ctx.getFilename({ label: 'plateA' }, 0, 'run1'), 'run1_plateA.jpg');
});

test('getFilename: svg/png/webp map to the right extensions', () => {
  for (const [fmt, ext] of [['png', 'png'], ['webp', 'webp'], ['svg', 'svg']]) {
    const ctx = loadWithStubState(['safeName', 'getFilename'], { fmt });
    assert.equal(ctx.getFilename({ label: 'x' }, 0, ''), `x.${ext}`);
  }
});

test('uniqueName (BC-4): first occurrence is unchanged, collisions get suffixed', () => {
  const ctx = loadWithStubState(['uniqueName'], {});
  const used = new Set();
  assert.equal(ctx.uniqueName('well_A1.png', used), 'well_A1.png');
  // A second file that sanitises to the same name (the classic
  // plate1/well_A1.tif vs plate2/well_A1.tif collision from the audit).
  assert.equal(ctx.uniqueName('well_A1.png', used), 'well_A1_2.png');
  assert.equal(ctx.uniqueName('well_A1.png', used), 'well_A1_3.png');
  // A name that already looks like "_2" from sanitisation must not collide
  // with the auto-suffixed one.
  used.add('well_A1_2.png');
  assert.equal(ctx.uniqueName('well_A1.png', new Set(['well_A1.png', 'well_A1_2.png'])), 'well_A1_3.png');
});

test('uniqueName: files without an extension still get suffixed correctly', () => {
  const ctx = loadWithStubState(['uniqueName'], {});
  const used = new Set(['noext']);
  assert.equal(ctx.uniqueName('noext', used), 'noext_2');
});

test('MAX_CROP_DIM constant exists and is a sane hard ceiling (BC-3)', () => {
  assert.match(html, /const MAX_CROP_DIM = 16384;/);
});

test('applyBtn handler clamps to both MAX_CROP_DIM and the active image bounds (BC-3, source check)', () => {
  const src = html.slice(html.indexOf("document.getElementById('applyBtn').addEventListener"));
  const handler = src.slice(0, src.indexOf('});') + 3);
  assert.match(handler, /Math\.min\(w, el\.naturalWidth\)/);
  assert.match(handler, /Math\.min\(h, el\.naturalHeight\)/);
  assert.match(handler, /Math\.min\(wReq, MAX_CROP_DIM\)/);
});

test('doExport (BC-5): uses canvasToBlob/zip.file(blob) instead of base64 toDataURL, and yields between images', () => {
  const fn = extractFunction('doExport');
  assert.doesNotMatch(fn, /toDataURL\(mime, q\)\.split/, 'should no longer buffer base64 strings');
  assert.match(fn, /canvasToBlob\(cropCanvas\(img, matte, cfg\), mime, q\)/);
  assert.match(fn, /await new Promise\(r => setTimeout\(r, 0\)\)/, 'should yield to the UI thread between images');
});

test('buildSVG (BC-1): embeds a cropCanvas()-derived raster, not the original file bytes', () => {
  const fn = extractFunction('buildSVG');
  assert.doesNotMatch(fn, /img\.el\.src/, 'must not embed the original image element\'s data URL');
  assert.match(fn, /cropCanvas\(img, matte, cfg\)\.toDataURL\('image\/png'\)/);
  assert.match(fn, /width="\$\{w\}" height="\$\{h\}"/, 'the <svg> should be sized to the crop, not the original image');
});

test('cropCanvas (BC-2): accepts a matte fill applied before the shape clip', () => {
  const fn = extractFunction('cropCanvas');
  assert.match(fn, /if \(matte\) \{ cx\.fillStyle = matte; cx\.fillRect\(0, 0, w, h\); \}/);
});

test('BC-R1-06: letters of any alphabet and strain symbols survive in file names', () => {
  const ctx = loadWithStubState(['safeName', 'getFilename'], { fmt: 'png' });
  const name = label => ctx.getFilename({ label }, 0, '');
  assert.equal(name('ΔlacZ'), 'ΔlacZ.png');
  assert.equal(name('WT+ 30 °C'), 'WT+_30_°C.png');
  assert.equal(name('培養'), '培養.png');
  assert.equal(name('a/b\\c:d*e?f"g<h>i|j'), 'a_b_c_d_e_f_g_h_i_j.png');
  assert.equal(name('con'), '_con.png');
  assert.equal(name('..x.'), '_.x.png');
});

test('BC-R1-06: names differing only in case do not overwrite each other', () => {
  const ctx = loadWithStubState(['uniqueName'], {});
  const used = new Set();
  assert.equal(ctx.uniqueName('Plate_A.png', used), 'Plate_A.png');
  assert.equal(ctx.uniqueName('plate_a.png', used), 'plate_a_2.png');
});

test('BC-R1-13: crops.csv quotes fields and does not start a formula', () => {
  const ctx = loadWithStubState(['cropsCsv'], {});
  const [head, row] = ctx.cropsCsv([['=x.png', 'a,b.png', 1, 2, 3, 4, 5, 6, 'rect', 'png', 'no', '1.2.0']]).split('\n');
  assert.equal(head, 'file,source_name,x,y,w,h,source_w,source_h,shape,format,padded,batchcrop_version');
  assert.equal(row, `'=x.png,"a,b.png",1,2,3,4,5,6,rect,png,no,1.2.0`);
  // BC-V1-03: a leading minus starts a formula too; numbers, even negative ones, are left alone.
  const [, minus] = ctx.cropsCsv([['-1+cmd.png', '-2.png', -3, 0]]).split('\n');
  assert.equal(minus, `'-1+cmd.png,'-2.png,-3,0`);
});
