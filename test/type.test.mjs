import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { runInNewContext } from 'node:vm';
import { crc32 } from 'node:zlib';

const app = new URL('../app/', import.meta.url);

async function browserFunctions(filename, names) {
  const source = await readFile(new URL(filename, app), 'utf8');
  return runInNewContext(`${source}\n({ ${names.join(', ')} })`, { Blob, TextEncoder });
}

const { replaceLayerText, logicalLineRange, wrapLayer, fitArtwork } = await browserFunctions(
  'composition.js', ['replaceLayerText', 'logicalLineRange', 'wrapLayer', 'fitArtwork'],
);
const { addPngMetadata } = await browserFunctions('png-metadata.js', ['addPngMetadata']);

test('all app resources resolve under a subdirectory without external dependencies', async () => {
  const html = await readFile(new URL('index.html', app), 'utf8');
  const css = await readFile(new URL('style.css', app), 'utf8');
  const refs = [
    ...[...html.matchAll(/<(?:script|link)[^>]+(?:src|href)="([^"]+)"/g)].map((match) => match[1]),
    ...[...css.matchAll(/url\(["']?([^"'\)]+)["']?\)/g)].map((match) => match[1]),
  ].filter((ref) => ref !== "data:,");
  assert.equal(refs.length, 8);
  assert.ok(refs.includes("fonts/HelpMenuInk-Black.woff2"));
  const hostedApp = new URL('https://example.test/subdirectory/type/');
  for (const ref of refs) {
    assert.ok(new URL(ref, hostedApp).href.startsWith(hostedApp.href), ref);
    assert.ok((await readFile(new URL(ref, app))).length > 0, ref);
  }
});

test('inserting letters inherits type settings and keeps styles on surviving characters', () => {
  const layer = { text: 'AB', letterStyles: [{ size: 55, ink: 'red', flipX: true }, { font: 'alpha' }] };
  replaceLayerText(layer, 'AXB', { start: 1, end: 1 });
  assert.equal(layer.text, 'AXB');
  assert.deepEqual({ ...layer.letterStyles[1] }, { size: 55 });
  assert.deepEqual(layer.letterStyles[0], { size: 55, ink: 'red', flipX: true });
  assert.deepEqual(layer.letterStyles[2], { font: 'alpha' });
});

test('the selected logical line includes its newline', () => {
  assert.deepEqual({ ...logicalLineRange('one\ntwo\nthree', 5, 6) }, { start: 4, end: 8 });
});

test('word wrapping and explicit breaks track source offsets', () => {
  const text = 'AB CD\nE';
  const glyphs = Array.from(text, (value, offset) => ({ value, offset, advance: 1 }));
  const rows = wrapLayer(glyphs, 3, { text });
  assert.deepEqual(Array.from(rows, ({ start, end, logicalStart }) => [start, end, logicalStart]), [
    [0, 3, 0], [3, 5, 0], [6, 7, 6],
  ]);
});

test('fit scales oversized artwork to the safe area without enlarging small artwork', () => {
  const fit = fitArtwork([{ left: -20, right: 180, top: 0, bottom: 50 }], 100, 100);
  assert.equal(fit.scale, 0.45);
  assert.equal(fit.x - 20 * fit.scale, 5);
  assert.equal(fit.x + 180 * fit.scale, 95);
  assert.equal(fitArtwork([{ left: 30, right: 40, top: 30, bottom: 40 }], 100, 100).scale, 1);
});

test('PNG export inserts valid UTF-8 text chunks and preserves existing image chunks', async () => {
  const pixel = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a/7sAAAAASUVORK5CYII=',
    'base64',
  );
  const project = JSON.stringify({ text: 'Let’s make art.' });
  const image = await addPngMetadata(new Blob([pixel], { type: 'image/png' }), {
    Software: 'TYPE',
    'TYPE Project': project,
  });
  const png = Buffer.from(await image.arrayBuffer());
  assert.equal(image.type, 'image/png');
  const fields = [];
  const original = [png.subarray(0, 8)];
  for (let start = 8; start < png.length;) {
    const end = start + png.readUInt32BE(start) + 12;
    if (png.toString('ascii', start + 4, start + 8) === 'iTXt') {
      assert.equal(crc32(png.subarray(start + 4, end - 4)), png.readUInt32BE(end - 4));
      const separator = png.indexOf(0, start + 8);
      fields.push([png.toString('utf8', start + 8, separator), png.toString('utf8', separator + 5, end - 4)]);
    } else {
      original.push(png.subarray(start, end));
    }
    start = end;
  }
  assert.deepEqual(fields, [['Software', 'TYPE'], ['TYPE Project', project]]);
  assert.deepEqual(Buffer.concat(original), pixel);
});

test('PNG metadata rejects an invalid image', async () => {
  await assert.rejects(addPngMetadata(new Blob(['invalid']), {}), /did not produce a PNG/);
});
