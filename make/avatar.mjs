// The profile picture in the wood's inks: node avatar.mjs 148 8 avatar.png  (dots across, pixels per dot, file;
// then light, contrast, hair, sky, set by eye). Tone at every dot from the photograph (src/avatar.jpg), dithered
// on the moon ramp; hair in shade keeps a gold ramp; the sky is set back a little. Needs what make.mjs needs.
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { Plate } from '../../motes/src/plate.js';
import { thresholds } from '../../motes/src/thresholds.js';
import { png } from '../../motes/src/node.js';
const [w, s, out, light = -0.2, contrast = 1.7, hair = 0.31, sky = 0.1] = process.argv.slice(2).map((v, i) => (i === 2 ? v : +v));
const px = execFileSync('magick', ['src/avatar.jpg', '-filter', 'box', '-resize', `${w}x${w}!`, '-depth', '8', 'rgb:-'], { maxBuffer: 1 << 26 });
const MOON = ['#0b0f0a', '#243a30', '#5fae9c', '#b8f0c8', '#f1ebdd'], GOLD = ['#0b0f0a', '#4a3a1c', '#e3b15c', '#f1ebdd'];
const plate = new Plate(w, w, thresholds({ size: 8 }));
const clamp = (v) => Math.max(0, Math.min(1, v));
for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) {
  const i = 3 * (y * w + x), r = px[i] / 255, g = px[i + 1] / 255, b = px[i + 2] / 255;
  let tone = 0.2126 * r + 0.7152 * g + 0.0722 * b, ramp = MOON;
  if (hair && r - b > hair && r > 0.45) ramp = GOLD;
  else if (b - r > 0.2) tone -= sky;
  const k = ramp.length - 1, t = clamp((tone - 0.5) * contrast + 0.5 + light) * k, lo = Math.min(k - 1, Math.floor(t));
  plate.dot(x, y, ramp[lo]); plate.dot(x, y, ramp[lo + 1], t - lo);
}
writeFileSync(out, png(plate, s));
