// Takes the pictures a narrow screen shows in place of a live part, as the docs app draws it, in each color scheme
// and at two pixels a point. Run it by hand against a served build after a change of how those parts look:
//
//   pnpm exec tsx scripts/block-pictures.ts --url http://localhost:4200
//
// - each pictured block: `/view/<name>` at 1440 by 900, and the demo of the sidebar page, which is sidebar-07
// - each pictured app of /examples, and the cards of the home page, at the size their `<img>` names
import { copyFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium, type Page } from '@playwright/test';

import { BLOCKS, picturePath } from '../projects/docs/src/app/pages/blocks/blocks';

const PUBLIC = join(import.meta.dirname, '../projects/docs/public');
const SCHEMES = ['light', 'dark'] as const;
/** The frame of an app on /examples is this much narrower than the window: the page's margins and the frame's border. */
const APP_INSET = 82;

/** A part of a page with a stored picture: what draws it, and the points of it the picture holds. */
const PARTS = [
  { route: '/examples/dashboard', selector: 'docs-dashboard-example > :not(.md\\:hidden)', picture: 'examples/dashboard', window: 1280 + APP_INSET, height: 1337 },
  { route: '/examples/tasks', selector: 'docs-tasks-example > :not(.md\\:hidden)', picture: 'examples/tasks', window: 1280 + APP_INSET, height: 998 },
  { route: '/examples/playground', selector: 'docs-playground-example > :not(.md\\:hidden)', picture: 'examples/playground', window: 1280 + APP_INSET, height: 916 },
  { route: '/examples/authentication', selector: 'docs-authentication-example > :not(.md\\:hidden)', picture: 'examples/authentication', window: 1280 + APP_INSET, height: 843 },
  { route: '/', selector: 'section:has(> docs-cards-demo)', picture: 'landing', window: 1280, height: 1382 },
];

const url = process.argv[process.argv.indexOf('--url') + 1];
if (!process.argv.includes('--url') || !url) throw new Error('block-pictures: needs --url <address of a served docs build>');

async function settled(page: Page, route: string, selector: string) {
  await page.goto(new URL(route, url).href, { waitUntil: 'networkidle' });
  await page.locator(selector).first().waitFor();
  await page.evaluate(() => document.fonts.ready);
}

async function main() {
  const browser = await chromium.launch();
  try {
    for (const colorScheme of SCHEMES) {
      const context = await browser.newContext({ colorScheme, deviceScaleFactor: 2, reducedMotion: 'reduce' });
      const page = await context.newPage();

      await page.setViewportSize({ width: 1440, height: 900 });
      for (const { name } of BLOCKS.filter((block) => block.picture)) {
        await settled(page, `/view/${name}`, 'docs-view > *');
        await page.screenshot({ path: join(PUBLIC, picturePath(name, colorScheme)), animations: 'disabled' });
      }
      copyFileSync(join(PUBLIC, picturePath('sidebar-07', colorScheme)), join(PUBLIC, picturePath('sidebar-demo', colorScheme)));

      for (const { route, selector, picture, window, height } of PARTS) {
        // The page's header and hero stand above the part, so the window is tall enough for both.
        await page.setViewportSize({ width: window, height: height + 600 });
        await settled(page, route, selector);
        const box = await page.locator(selector).first().boundingBox();
        if (!box || box.width !== 1280) throw new Error(`block-pictures: ${selector} of ${route} is ${box?.width} wide, not 1280`);
        const path = join(PUBLIC, `images/${picture}-${colorScheme}.png`);
        await page.screenshot({ path, animations: 'disabled', clip: { x: box.x, y: box.y, width: 1280, height } });
      }
      await context.close();
    }
  } finally {
    await browser.close();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
