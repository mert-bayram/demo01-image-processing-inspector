import fs from 'node:fs';
import zlib from 'node:zlib';

const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc(buffer) {
  let c = 0xffffffff;
  for (const b of buffer) c = crcTable[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const name = Buffer.from(type);
  const out = Buffer.alloc(data.length + 12);
  out.writeUInt32BE(data.length, 0);
  name.copy(out, 4);
  data.copy(out, 8);
  out.writeUInt32BE(crc(out.subarray(4, out.length - 4)), out.length - 4);
  return out;
}
export function savePng(path, image) {
  const { width, height, data } = image;
  const raw = Buffer.alloc(height * (1 + width * 3));
  for (let y = 0; y < height; y++) {
    const offset = y * (1 + width * 3);
    raw[offset] = 0;
    data.copy(raw, offset + 1, y * width * 3, (y + 1) * width * 3);
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 2;
  fs.writeFileSync(path, Buffer.concat([signature, chunk('IHDR', header), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}
export function loadPng(path) {
  const file = fs.readFileSync(path);
  if (!file.subarray(0, 8).equals(signature)) throw new Error('PNG gerekli');
  let width, height, channels;
  const parts = [];
  for (let p = 8; p < file.length;) {
    const length = file.readUInt32BE(p);
    const type = file.toString('ascii', p + 4, p + 8);
    const body = file.subarray(p + 8, p + 8 + length);
    if (type === 'IHDR') {
      width = body.readUInt32BE(0);
      height = body.readUInt32BE(4);
      if (body[8] !== 8 || ![2, 6].includes(body[9]) || body[12] !== 0) throw new Error('Yalnızca 8 bit RGB/RGBA, geçişsiz PNG desteklenir');
      channels = body[9] === 2 ? 3 : 4;
    }
    if (type === 'IDAT') parts.push(body);
    p += length + 12;
    if (type === 'IEND') break;
  }
  if (!width || !height || !parts.length) throw new Error('Geçersiz PNG');
  const raw = zlib.inflateSync(Buffer.concat(parts));
  const stride = width * channels;
  if (raw.length !== height * (stride + 1)) throw new Error('Geçersiz PNG veri uzunluğu');
  const decoded = Buffer.alloc(height * stride);
  for (let y = 0; y < height; y++) {
    const row = y * stride;
    const src = y * (stride + 1);
    const filter = raw[src];
    for (let x = 0; x < stride; x++) {
      const left = x >= channels ? decoded[row + x - channels] : 0;
      const up = y ? decoded[row + x - stride] : 0;
      const ul = y && x >= channels ? decoded[row + x - stride - channels] : 0;
      const value = raw[src + 1 + x];
      const paeth = (() => { const p = left + up - ul; const a = Math.abs(p - left), b = Math.abs(p - up), c = Math.abs(p - ul); return a <= b && a <= c ? left : b <= c ? up : ul; })();
      decoded[row + x] = (value + [0, left, up, (left + up) >>> 1, paeth][filter]) & 255;
      if (filter > 4) throw new Error('Geçersiz PNG filtresi');
    }
  }
  if (channels === 3) return { width, height, data: decoded };
  const data = Buffer.alloc(width * height * 3);
  for (let i = 0, j = 0; i < decoded.length; i += 4, j += 3) {
    const a = decoded[i + 3] / 255;
    for (let c = 0; c < 3; c++) data[j + c] = Math.round(decoded[i + c] * a + 255 * (1 - a));
  }
  return { width, height, data };
}
