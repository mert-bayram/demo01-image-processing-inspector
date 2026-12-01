export function image(width, height, color = [240, 242, 244]) {
  const data = Buffer.alloc(width * height * 3);
  for (let i = 0; i < data.length; i += 3) data.set(color, i);
  return { width, height, data };
}
export function pixel(im, x, y, color) {
  if (x < 0 || y < 0 || x >= im.width || y >= im.height) return;
  im.data.set(color, (y * im.width + x) * 3);
}
export function fill(im, x, y, w, h, color) {
  for (let yy = Math.max(0, y); yy < Math.min(im.height, y + h); yy++)
    for (let xx = Math.max(0, x); xx < Math.min(im.width, x + w); xx++) pixel(im, xx, yy, color);
}
export function box(im, x, y, w, h, color, thickness = 2) {
  for (let t = 0; t < thickness; t++) {
    fill(im, x + t, y + t, w - t * 2, 1, color);
    fill(im, x + t, y + h - t - 1, w - t * 2, 1, color);
    fill(im, x + t, y + t, 1, h - t * 2, color);
    fill(im, x + w - t - 1, y + t, 1, h - t * 2, color);
  }
}
export function disk(im, cx, cy, r, color) {
  for (let y = cy - r; y <= cy + r; y++)
    for (let x = cx - r; x <= cx + r; x++) if ((x - cx) ** 2 + (y - cy) ** 2 <= r * r) pixel(im, x, y, color);
}
export const glyphs = {
  A: ['01110','10001','10001','11111','10001','10001','10001'],
  B: ['11110','10001','10001','11110','10001','10001','11110'],
};
export function letter(im, char, x, y, scale, color) {
  for (let row = 0; row < 7; row++) for (let col = 0; col < 5; col++)
    if (glyphs[char][row][col] === '1') fill(im, x + col * scale, y + row * scale, scale, scale, color);
}
