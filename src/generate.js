import { image, fill, box, disk, letter } from './draw.js';
import { savePng } from './png.js';

export const geometry = { plate: [80, 75, 480, 290], label: [275, 165, 90, 95] };
export function makeSample(kind) {
  if (!['good', 'faulty'].includes(kind)) throw new Error('good veya faulty gerekli');
  const im = image(640, 440, [229, 234, 237]);
  fill(im, 73, 82, 494, 292, [178, 184, 188]);
  fill(im, 80, 75, 480, 290, [184, 192, 197]);
  box(im, 80, 75, 480, 290, [107, 116, 122], 3);
  for (let y = 80; y < 360; y += 4) fill(im, 84, y, 472, 1, [180, 188, 193]);
  const positions = [[140, 135], [500, 135], [140, 305], [500, 305]];
  for (const [cx, cy] of kind === 'good' ? positions : positions.slice(0, 3)) {
    disk(im, cx + 2, cy + 3, 22, [112, 119, 123]);
    disk(im, cx, cy, 19, [53, 61, 67]);
    disk(im, cx, cy, 14, [65, 74, 80]);
    fill(im, cx - 11, cy - 2, 22, 4, [140, 148, 151]);
    fill(im, cx - 2, cy - 11, 4, 22, [140, 148, 151]);
  }
  fill(im, 275, 165, 90, 95, [246, 245, 230]);
  box(im, 275, 165, 90, 95, [94, 101, 103], 2);
  letter(im, kind === 'good' ? 'B' : 'A', 297, 181, 9, [32, 38, 42]);
  return im;
}
export function writeSamples(dir) {
  savePng(`${dir}/good.png`, makeSample('good'));
  savePng(`${dir}/faulty.png`, makeSample('faulty'));
}
