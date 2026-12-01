import test from 'node:test';
import assert from 'node:assert/strict';
import { makeSample } from '../src/generate.js';
import { observeImage } from '../src/observe.js';
import { fill } from '../src/draw.js';
import { image } from '../src/draw.js';
import { savePng } from '../src/png.js';
import { observeFile } from '../src/observe.js';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

function transformed(source, dx, dy, brightnessDelta) {
  const target = image(source.width, source.height, [229, 234, 237]);
  for (let y = 0; y < source.height; y++) for (let x = 0; x < source.width; x++) {
    const xx = x + dx, yy = y + dy;
    if (xx < 0 || yy < 0 || xx >= source.width || yy >= source.height) continue;
    const from = (y * source.width + x) * 3;
    const to = (yy * source.width + xx) * 3;
    for (let channel = 0; channel < 3; channel++) target.data[to + channel] = source.data[from + channel];
  }
  for (let i = 0; i < target.data.length; i++)
    target.data[i] = Math.max(0, Math.min(255, target.data[i] + brightnessDelta));
  return target;
}

test('doğru örnek dört vida ve B etiketi verir; dört vida bölgesi kanıtlanır', () => {
  const result = observeImage(makeSample('good'), 'good.png');
  assert.equal(result.screw_count, 4);
  assert.equal(result.label, 'B');
  assert.equal(result.evidence.screw_regions.length, 4);
  assert.deepEqual(result.evidence.label_region, [275, 165, 90, 95]);
  assert.equal(result.uncertain, false);
});
test('hatalı örnek üç vida ve A etiketi verir; eksik konum sayılmaz', () => {
  const result = observeImage(makeSample('faulty'), 'faulty.png');
  assert.equal(result.screw_count, 3);
  assert.equal(result.label, 'A');
  assert.equal(result.evidence.screw_regions.length, 3);
  assert.equal(result.evidence.screw_regions.some(([x, y]) => x > 450 && y > 250), false);
  assert.equal(result.uncertain, false);
});
test('okunamayan etiket harf uydurmaz', () => {
  const im = makeSample('good');
  fill(im, 285, 175, 70, 75, [246, 245, 230]);
  const result = observeImage(im, 'unreadable.png');
  assert.equal(result.screw_count, 4);
  assert.equal(result.label, null);
  assert.equal(result.uncertain, true);
});

test('küçük kadraj kayması ve ışık değişiminde kanıt bölgeleri fotoğrafı izler', () => {
  for (const [kind, dx, dy, light, count, label] of [
    ['good', 12, -8, 45, 4, 'B'],
    ['faulty', -10, 9, -35, 3, 'A'],
  ]) {
    const result = observeImage(transformed(makeSample(kind), dx, dy, light), `${kind}.png`);
    assert.equal(result.screw_count, count);
    assert.equal(result.label, label);
    assert.deepEqual(result.evidence.label_region, [275 + dx, 165 + dy, 90, 95]);
    assert.equal(result.uncertain, false);
  }
});

test('plaka kadrajda bulunamazsa sayı ve etiket uydurmaz', () => {
  const result = observeImage(image(640, 440), 'empty.png');
  assert.equal(result.screw_count, null);
  assert.equal(result.label, null);
  assert.equal(result.evidence.label_region, null);
  assert.equal(result.uncertain, true);
});

test('JSON fotoğraf yolu çıktı dosyasının konumuna göre çözümlenir', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'demo01-'));
  try {
    const examples = path.join(root, 'examples');
    const results = path.join(root, 'results');
    fs.mkdirSync(examples);
    fs.mkdirSync(results);
    const input = path.join(examples, 'faulty.png');
    const json = path.join(results, 'observed_faulty.json');
    savePng(input, makeSample('faulty'));
    observeFile(input, json, path.join(results, 'marked_faulty.png'));
    const observed = JSON.parse(fs.readFileSync(json, 'utf8'));
    assert.equal(observed.evidence.image, '../examples/faulty.png');
    assert.equal(path.resolve(results, observed.evidence.image), input);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
