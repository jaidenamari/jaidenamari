// A word set in Cozette (the site's own font) and drawn ten times too large, white on clear, for make.mjs to
// sample into dots: node word.cjs AWS 2 big/AWS.png  (2 = each font pixel becomes two dots).
// Needs Playwright with its Chromium (PLAYWRIGHT names the package's folder if it is not installed here) and the
// font file (COZETTE names it; by default the site's copy, in jaidenamari.github.io cloned beside this repository).
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const cozette = process.env.COZETTE || `${__dirname}/../../jaidenamari.github.io/site/kit/CozetteVector.woff2`;
const [word, k, out] = process.argv.slice(2);
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1600, height: 600 } });
  const font = require('node:fs').readFileSync(cozette).toString('base64');
  await p.setContent(`<style>@font-face{font-family:C;src:url('data:font/woff2;base64,${font}')}
    body{margin:0;background:transparent} span{font:${130 * k}px/1 C;color:#fff;display:inline-block;padding:20px}</style><span>${word}</span>`);
  await p.evaluate(() => document.fonts.ready);
  await (await p.$('span')).screenshot({ path: out, omitBackground: true });
  await b.close();
})();
