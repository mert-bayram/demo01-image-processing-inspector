import test from 'node:test';
import assert from 'node:assert/strict';
import { makeSample } from '../src/generate.js';
import { observeImage } from '../src/observe.js';
import { fill } from '../src/draw.js';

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
