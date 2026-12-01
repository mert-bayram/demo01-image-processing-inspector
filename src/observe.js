import fs from 'node:fs';
import path from 'node:path';
import { loadPng, savePng } from './png.js';
import { box, glyphs } from './draw.js';

const sites = [[140, 135], [500, 135], [140, 305], [500, 305]];
const labelRegion = [275, 165, 90, 95];
function dark(im, x, y, limit = 100) {
  const i = (y * im.width + x) * 3;
  return (im.data[i] + im.data[i + 1] + im.data[i + 2]) / 3 < limit;
}
function findScrews(im) {
  const regions = [];
  let ambiguous = false;
  for (const [cx, cy] of sites) {
    let n = 0, minX = Infinity, minY = Infinity, maxX = -1, maxY = -1;
    for (let y = cy - 23; y <= cy + 23; y++) for (let x = cx - 23; x <= cx + 23; x++) {
      if (dark(im, x, y)) {
        n++;
        minX = Math.min(minX, x); minY = Math.min(minY, y);
        maxX = Math.max(maxX, x); maxY = Math.max(maxY, y);
      }
    }
    if (n >= 500 && maxX - minX >= 30 && maxY - minY >= 30) regions.push([minX, minY, maxX - minX + 1, maxY - minY + 1]);
    else if (n > 100) ambiguous = true;
  }
  return { regions, count: ambiguous ? null : regions.length, ambiguous };
}
function readLabel(im) {
  let minX = Infinity, minY = Infinity, maxX = -1, maxY = -1;
  for (let y = 175; y < 250; y++) for (let x = 285; x < 355; x++) {
    if (dark(im, x, y, 85)) {
      minX = Math.min(minX, x); minY = Math.min(minY, y);
      maxX = Math.max(maxX, x); maxY = Math.max(maxY, y);
    }
  }
  if (!Number.isFinite(minX) || maxX - minX < 25 || maxY - minY < 40) return null;
  const samples = [];
  for (let row = 0; row < 7; row++) for (let col = 0; col < 5; col++) {
    let total = 0, ink = 0;
    const x0 = minX + Math.floor(col * (maxX - minX + 1) / 5);
    const x1 = minX + Math.floor((col + 1) * (maxX - minX + 1) / 5);
    const y0 = minY + Math.floor(row * (maxY - minY + 1) / 7);
    const y1 = minY + Math.floor((row + 1) * (maxY - minY + 1) / 7);
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { total++; if (dark(im, x, y, 85)) ink++; }
    samples.push(ink / total > 0.55 ? '1' : '0');
  }
  const scores = Object.entries(glyphs).map(([char, rows]) => ({ char, distance: [...rows.join('')].filter((v, i) => v !== samples[i]).length }));
  scores.sort((a, b) => a.distance - b.distance);
  return scores[0].distance <= 2 && scores[1].distance - scores[0].distance >= 4 ? scores[0].char : null;
}
export function observeImage(im, imageName, productCode = 'DEMO-01') {
  const evidence = { image: imageName, screw_regions: [], label_region: null };
  if (im.width !== 640 || im.height !== 440) return { product_code: productCode, screw_count: null, label: null, evidence, uncertain: true };
  const screws = findScrews(im);
  const label = readLabel(im);
  evidence.screw_regions = screws.regions;
  evidence.label_region = labelRegion;
  return { product_code: productCode, screw_count: screws.count, label, evidence, uncertain: screws.ambiguous || label === null };
}
export function observeFile(input, jsonOutput, markedOutput, productCode = 'DEMO-01') {
  const im = loadPng(input);
  const result = observeImage(im, path.basename(input), productCode);
  const marked = { ...im, data: Buffer.from(im.data) };
  for (const [x, y, w, h] of result.evidence.screw_regions) box(marked, x - 4, y - 4, w + 8, h + 8, [11, 190, 90], 3);
  const [x, y, w, h] = labelRegion;
  box(marked, x - 4, y - 4, w + 8, h + 8, result.label === null ? [235, 153, 19] : [15, 105, 230], 3);
  savePng(markedOutput, marked);
  fs.writeFileSync(jsonOutput, `${JSON.stringify(result, null, 2)}\n`);
  return result;
}
