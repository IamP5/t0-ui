// Draws the two pictures the landing page shows below md in place of the card grid:
// projects/docs/public/images/landing-light.png and landing-dark.png. Upstream ships the same
// kind of picture, public/images/full-light.png: its own grid at three columns, 2560 by 2764.
//
//   pnpm build
//   node projects/docs/src/app/pages/landing/landing-image.mjs <url of the served build>
//
// Run it again when a card of the first, second or fourth column changes.
import { mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const url = process.argv[2];
if (!url) throw new Error('Pass the address of the served docs build, such as http://127.0.0.1:4420');

const out = resolve(dirname(fileURLToPath(import.meta.url)), '../../../../public/images');
mkdirSync(out, { recursive: true });

// 1280 wide is the lg layout: three columns. At device scale 2 the picture is 2560 by 2764.
const WIDTH = 1280;
const HEIGHT = 1382;

const browser = await chromium.launch();
for (const scheme of ['light', 'dark']) {
  const context = await browser.newContext({
    viewport: { width: WIDTH, height: HEIGHT },
    deviceScaleFactor: 2,
    colorScheme: scheme,
    reducedMotion: 'reduce',
  });
  await context.addInitScript((value) => localStorage.setItem('t0-color-scheme', value), scheme);
  const page = await context.newPage();
  await page.goto(url, { waitUntil: 'networkidle' });
  const demo = page.locator('main .theme-neutral');
  await demo.waitFor();
  await page.evaluate(() => document.fonts.ready);
  // The charts draw their bars a moment after they mount.
  await page.waitForTimeout(2000);
  // The grid is taller than the picture, so its own bottom fade is out of the frame. Draw the same
  // fade at the bottom of the frame.
  const top = await demo.evaluate((element, height) => {
    const fade = document.createElement('div');
    fade.style.cssText = `position:absolute;left:0;right:0;top:${height - 320}px;height:320px;z-index:30;background:linear-gradient(to top, var(--background), transparent)`;
    element.append(fade);
    return element.getBoundingClientRect().top + scrollY;
  }, HEIGHT);
  await page.screenshot({
    path: resolve(out, `landing-${scheme}.png`),
    fullPage: true,
    clip: { x: 0, y: top, width: WIDTH, height: HEIGHT },
    animations: 'disabled',
  });
  await context.close();
}
await browser.close();
