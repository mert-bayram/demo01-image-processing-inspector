import { image, fill, box, disk, letter } from './draw.js';
import { savePng } from './png.js';

export const geometry = { plate: [80, 75, 480, 290], label: [275, 165, 90, 95] };
const caption = {
  S: ['01111','10000','10000','01110','00001','00001','11110'],
  E: ['11111','10000','10000','11110','10000','10000','11111'],
  N: ['10001','11001','10101','10101','10011','10001','10001'],
  T: ['11111','00100','00100','00100','00100','00100','00100'],
  I: ['11111','00100','00100','00100','00100','00100','11111'],
  K: ['10001','10010','10100','11000','10100','10010','10001'],
  D: ['11110','10001','10001','10001','10001','10001','11110'],
  M: ['10001','11011','10101','10101','10001','10001','10001'],
  O: ['01110','10001','10001','10001','10001','10001','01110'],
};
function drawCaption(im) {
  const text = 'SENTETIK DEMO';
  let x = 205;
  for (const char of text) {
    if (char !== ' ') for (let row = 0; row < 7; row++) for (let col = 0; col < 5; col++)
      if (caption[char][row][col] === '1') fill(im, x + col * 2, 20 + row * 2, 2, 2, [75, 84, 89]);
    x += 14;
  }
}
export function makeSample(kind) {
  if (!['good', 'faulty'].includes(kind)) throw new Error('good veya faulty gerekli');
  const im = image(640, 440, [229, 234, 237]);
  drawCaption(im);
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
