import fs from 'node:fs';
import path from 'node:path';
import { loadPng, savePng } from './png.js';
import { box, glyphs } from './draw.js';

const sites = [[140, 135], [500, 135], [140, 305], [500, 305]];
const labelRegion = [275, 165, 90, 95];
function brightness(im, x, y) {
  const i = (y * im.width + x) * 3;
  return (im.data[i] + im.data[i + 1] + im.data[i + 2]) / 3;
}
function longestRun(start, end, matches) {
  let best = { start: -1, length: 0 }, current = -1;
  for (let value = start; value <= end + 1; value++) {
    if (value <= end && matches(value)) {
      if (current === -1) current = value;
    } else if (current !== -1) {
      const length = value - current;
      if (length > best.length) best = { start: current, length };
      current = -1;
    }
  }
  return best;
}
function locatePlate(im) {
  // The two scan lines avoid the screws and label in the controlled camera setup.
  const background = brightness(im, 10, 10);
  const inside = (x, y) => brightness(im, x, y) < background - 8;
  const horizontal = longestRun(35, 605, x => inside(x, 100));
  const vertical = longestRun(35, 405, y => inside(100, y));
  if (horizontal.length < 470 || horizontal.length > 520 ||
      vertical.length < 280 || vertical.length > 320) return null;
  // The generated plate starts at (80,75); its shadow begins at x=73.
  return { dx: horizontal.start - 73, dy: vertical.start - 75 };
}
function findScrews(im, { dx, dy }) {
  const regions = [];
  let ambiguous = false;
  for (const [siteX, siteY] of sites) {
    const cx = siteX + dx, cy = siteY + dy;
    const darkLimit = brightness(im, cx + 31, cy) - 55;
    let n = 0, minX = Infinity, minY = Infinity, maxX = -1, maxY = -1;
    for (let y = cy - 23; y <= cy + 23; y++) for (let x = cx - 23; x <= cx + 23; x++) {
      if (brightness(im, x, y) < darkLimit) {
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
function readLabel(im, { dx, dy }) {
  const darkLimit = brightness(im, 280 + dx, 170 + dy) - 80;
  let minX = Infinity, minY = Infinity, maxX = -1, maxY = -1;
  for (let y = 175 + dy; y < 250 + dy; y++) for (let x = 285 + dx; x < 355 + dx; x++) {
    if (brightness(im, x, y) < darkLimit) {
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
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) { total++; if (brightness(im, x, y) < darkLimit) ink++; }
    samples.push(ink / total > 0.55 ? '1' : '0');
  }
  const scores = Object.entries(glyphs).map(([char, rows]) => ({ char, distance: [...rows.join('')].filter((v, i) => v !== samples[i]).length }));
  scores.sort((a, b) => a.distance - b.distance);
  return scores[0].distance <= 2 && scores[1].distance - scores[0].distance >= 4 ? scores[0].char : null;
}
export function observeImage(im, imageName, productCode = 'DEMO-01') {
  const evidence = { image: imageName, screw_regions: [], label_region: null };
  if (im.width !== 640 || im.height !== 440) return { product_code: productCode, screw_count: null, label: null, evidence, uncertain: true };
  const plate = locatePlate(im);
  if (!plate) return { product_code: productCode, screw_count: null, label: null, evidence, uncertain: true };
  const screws = findScrews(im, plate);
  const label = readLabel(im, plate);
  evidence.screw_regions = screws.regions;
  evidence.label_region = [labelRegion[0] + plate.dx, labelRegion[1] + plate.dy, labelRegion[2], labelRegion[3]];
  return { product_code: productCode, screw_count: screws.count, label, evidence, uncertain: screws.ambiguous || label === null };
}
export function observeFile(input, jsonOutput, markedOutput, productCode = 'DEMO-01') {
  const im = loadPng(input);
  const relativeImage = path.relative(path.dirname(path.resolve(jsonOutput)), path.resolve(input)).split(path.sep).join('/');
  const result = observeImage(im, relativeImage, productCode);
  const marked = { ...im, data: Buffer.from(im.data) };
  for (const [x, y, w, h] of result.evidence.screw_regions) box(marked, x - 4, y - 4, w + 8, h + 8, [11, 190, 90], 3);
  if (result.evidence.label_region) {
    const [x, y, w, h] = result.evidence.label_region;
    box(marked, x - 4, y - 4, w + 8, h + 8, result.label === null ? [235, 153, 19] : [15, 105, 230], 3);
  }
  savePng(markedOutput, marked);
  fs.writeFileSync(jsonOutput, `${JSON.stringify(result, null, 2)}\n`);
  return result;
}
