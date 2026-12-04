// Makes the pictures of the profile page in dots: ../header.png from the photograph ../header.jpg, on a ramp of the
// wood's inks, and one tile per mark in ../marks/. Run from this folder: node make.mjs
// Needs ImageMagick (magick), macOS's sips, and motes (github.com/jaidenamari/motes) cloned beside this repository.
// Most marks are Simple Icons (CC0), in src/ as SVG. Ghidra's is the project's own icon (src/ghidra.png). AWS has
// no mark anyone may reuse, so it is its letters in Cozette, the site's font; word.cjs says what that needs.
// To add a mark: put its icon in src/, add its name to TOOLS or LINKS below, run, and add the <img> to ../README.md.
import { execFileSync } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { Plate } from '../../motes/src/plate.js';
import { thresholds, lit } from '../../motes/src/thresholds.js';
import { png } from '../../motes/src/node.js';
import { svg } from '../../motes/src/svg.js';

const GROUND = '#0b0f0a';
const magick = (...a) => execFileSync('magick', a, { maxBuffer: 1 << 28 });
const clamp = (v) => Math.max(0, Math.min(1, v));

// header: W dots wide from the photograph; tone → ramp; light and contrast are by eye
function header(file, out, W, H, s, ramp, light, contrast) {
  const px = magick(file, '-filter', 'box', '-resize', `${W}x${H}!`, '-depth', '8', 'rgb:-');
  const p = new Plate(W, H, thresholds({ size: 8 }));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = 3 * (y * W + x), tone = (0.2126 * px[i] + 0.7152 * px[i + 1] + 0.0722 * px[i + 2]) / 255;
    const k = ramp.length - 1, t = clamp((tone - 0.5) * contrast + 0.5 + light) * k, lo = Math.min(k - 1, Math.floor(t));
    p.dot(x, y, ramp[lo]); p.dot(x, y, ramp[lo + 1], t - lo);
  }
  writeFileSync(out, png(p, s));
}

const T = 36, N = 32;   // a tile, and the room a mark has in it, in dots

// how much of each dot a picture covers: [bytes 0..255, width, height]
function cover(...args) {
  const b = magick(...args, '-depth', '8', 'pgm:-'), m = /^P5\s+(\d+)\s+(\d+)\s+255\s/.exec(b.toString('latin1', 0, 32));
  return [b.subarray(m[0].length), +m[1], +m[2]];
}
const fit = ['-trim', '+repage', '-filter', 'box', '-resize', `${N}x${N}`];
const icon = (name) => {   // macOS draws the SVG large (ImageMagick's own reader fails on some paths)
  execFileSync('sips', ['-s', 'format', 'png', '-z', '768', '768', `src/${name}.svg`, '--out', `big/${name}.png`]);
  return cover(`big/${name}.png`, '-alpha', 'extract', ...fit);
};
// a logo in colours on white: ink wherever it is not white
const logo = (file) => cover(file, '-background', 'white', '-flatten', '-channel', 'RGB', '-separate', '-evaluate-sequence', 'min', '-negate', ...fit);
// a word: word.cjs draws it in Cozette with every font pixel twenty across; a tenth of that is two dots to a font pixel
const word = (text) => {
  execFileSync('node', ['word.cjs', text, '2', `big/${text}.png`]);
  return cover(`big/${text}.png`, '-alpha', 'extract', '-trim', '+repage', '-filter', 'box', '-resize', '10%');
};

// a mark set in the middle of its tile, lit from the upper left between two inks, as on the site. `need` is how
// much of a dot must be covered to ink it: half, or less for thin lines. Hair lines (need under 0.2) are drawn
// in the lit ink alone: shade on a line one dot wide only breaks it.
function tile(name, [a, w, h], [hi, lo], need = 0.5) {
  const p = new Plate(T, T), ox = (T - w) >> 1, oy = (T - h) >> 1;
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) p.dot(x, y, GROUND);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (a[y * w + x] >= 255 * need) {
    const X = x + ox, Y = y + oy;
    p.dot(X, Y, need < 0.2 || lit(1.05 - 0.75 * (X * 0.35 + Y) / (T * 1.35), X, Y) ? hi : lo);
  }
  writeFileSync(`../marks/${name}.svg`, svg(p, { s: 2 }));
}

// the site's own icon is a picture in dots already (src/moon-32.png, from the site's icons): set as it is on the ground
function own(file, name) {
  const a = magick(file, '-depth', '8', 'rgba:-'), M = (T - N) / 2, p = new Plate(T, T);
  for (let y = 0; y < T; y++) for (let x = 0; x < T; x++) p.dot(x, y, GROUND);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const i = 4 * (y * N + x);
    if (a[i + 3] > 127) p.dot(x + M, y + M, '#' + a.subarray(i, i + 3).toString('hex'));
  }
  writeFileSync(`../marks/${name}.svg`, svg(p, { s: 2 }));
}

const MINT = ['#7fd6c0', '#4e8374'];   // the lit ink, and the same ink 58% toward the ground
const THIN = { kalilinux: 0.1, postgresql: 0.4, linux: 0.4 };
const TOOLS = 'typescript nodedotjs react angular python rust postgresql docker githubactions cloudflare linux kalilinux wireshark';
const LINKS = 'bluesky youtube';

mkdirSync('../marks', { recursive: true }); mkdirSync('big', { recursive: true });   // big/ is scratch, not kept
header('../header.jpg', '../header.png', 420, 146, 4, ['#0b0f0a', '#243a30', '#5fae9c', '#b8f0c8', '#f1ebdd'], -0.18, 1.3);
for (const n of TOOLS.split(' ')) tile(n, icon(n), MINT, THIN[n]);
for (const n of LINKS.split(' ')) tile(n, icon(n), MINT);
tile('ghidra', logo('src/ghidra.png'), MINT);
tile('aws', word('AWS'), MINT);
own('src/moon-32.png', 'site');
