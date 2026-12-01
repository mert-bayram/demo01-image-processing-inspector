import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { writeSamples } from './generate.js';
import { observeFile } from './observe.js';
import { image } from './draw.js';
import { loadPng, savePng } from './png.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const samples = path.join(root, 'examples');
const results = path.join(root, 'results');
fs.mkdirSync(samples, { recursive: true });
fs.mkdirSync(results, { recursive: true });
writeSamples(samples);
for (const name of ['good', 'faulty']) {
  const value = observeFile(path.join(samples, `${name}.png`), path.join(results, `observed_${name}.json`), path.join(results, `marked_${name}.png`));
  console.log(`${name}: ${value.screw_count ?? '?'} vida, etiket ${value.label ?? '?'}, uncertain=${value.uncertain}`);
}
const overview = image(1280, 440);
for (const [index, name] of ['good', 'faulty'].entries()) {
  const source = loadPng(path.join(results, `marked_${name}.png`));
  for (let y = 0; y < 440; y++) source.data.copy(overview.data, (y * 1280 + index * 640) * 3, y * 640 * 3, (y + 1) * 640 * 3);
}
savePng(path.join(results, 'demo_overview.png'), overview);
