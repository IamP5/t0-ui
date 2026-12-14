// The theme switch on a page whose theme is the color scheme of ui-sdk, as the docs page says: the
// circle and where it opens from, what the page shows when the browser takes the new picture, and
// the two icons. jsdom has no view transition, and the unit spec stands in for one.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';

declare global {
  /** The shape the circle starts from, and the state of the page once the change has run, for each transition. */
  var seen: { readonly circles: string[]; readonly pictures: (string | null)[][] };
}

const source = () => buildPage('theme-switch', ['theme-switch', 'button'].map((name) => `projects/registry/styles/ui-sdk-nova/ui/${name}/${name}.ts`));

function watch(): void {
  const start = document.startViewTransition?.bind(document);
  globalThis.seen = { circles: [], pictures: [] };
  if (!start) return;
  document.startViewTransition = (options) => {
    const update = options as () => Promise<void>;
    const transition = start(async () => {
      await update();
      seen.pictures.push([document.documentElement.className, document.querySelector('#switch')!.getAttribute('aria-pressed')]);
    });
    // A moment later, because the switch waits for the same promise before it starts the circle.
    const look = () => {
      for (const { effect } of document.getAnimations()) {
        const frames = (effect as KeyframeEffect).getKeyframes();
        if ((effect as KeyframeEffect).pseudoElement === '::view-transition-new(root)' && frames[0]?.['clipPath']) seen.circles.push(String(frames[0]['clipPath']));
      }
    };
    // A key that comes while the circle opens ends this transition, perhaps before it is ready.
    void transition.ready.then(() => setTimeout(look), () => {});
    return transition;
  };
}

const isDark = (page: Page) => page.evaluate(() => [document.documentElement.classList.contains('dark'), probe.at('switch').getAttribute('aria-pressed')]);
const becomes = (page: Page, dark: boolean) => page.waitForFunction((dark) => document.documentElement.classList.contains('dark') === dark, dark);
/** The x and y of `circle(0px at 3px 4px)`. */
const placeOf = (circle: string) => circle.match(/at ([\d.]+)px ([\d.]+)px/)!.slice(1).map(Number);

describeMotion('theme switch', source, ({ open }) => {
  it('opens the new theme as a circle from the click, with the page already in it', async () => {
    const page = await open({ before: watch });
    const box = await page.evaluate(() => probe.box('switch'));
    await page.mouse.click(box.x + 5, box.y + 8);
    await page.waitForFunction(() => seen.circles.length === 1);
    const { circles, pictures } = await page.evaluate(() => seen);
    expect(placeOf(circles[0]!)).toEqual([box.x + 5, box.y + 8].map((value) => expect.closeTo(value, 0)));
    expect(pictures).toEqual([['dark', 'true']]);
  });

  it('opens it from the middle of the button for a key, and goes back to light', async () => {
    const page = await open({ before: watch });
    const box = await page.evaluate(() => probe.box('switch'));
    await page.focus('#switch');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => seen.circles.length === 1);
    await page.evaluate(() => Promise.all(document.getAnimations().map((animation) => animation.finished.catch(() => {}))));
    await page.keyboard.press('Space');
    await page.waitForFunction(() => seen.circles.length === 2);
    const { circles, pictures } = await page.evaluate(() => seen);
    const middle = [box.x + box.width / 2, box.y + box.height / 2].map((value) => expect.closeTo(value, 0));
    expect(circles.map(placeOf)).toEqual([middle, middle]);
    expect(pictures).toEqual([
      ['dark', 'true'],
      ['', 'false'],
    ]);
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('switch');
  });

  // The pictures of a transition take the pointer, and not the keyboard. Chromium crashed the page here.
  it('takes the next key while the circle still opens, and a key that is held down', async () => {
    const page = await open({ speed: 6, before: watch });
    await page.focus('#switch');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => seen.circles.length === 1);
    await page.keyboard.press('Enter');
    await becomes(page, false);
    await page.keyboard.down('Enter');
    for (let repeat = 0; repeat < 8; repeat++) {
      await page.waitForTimeout(35);
      await page.keyboard.down('Enter');
    }
    await page.keyboard.up('Enter');
    await page.evaluate(() => Promise.all(document.getAnimations().map((animation) => animation.finished.catch(() => {}))));
    const [dark, pressed] = await isDark(page);
    expect(pressed).toBe(String(dark));
    expect(await page.evaluate(() => seen.circles.length)).toBeGreaterThan(1);
  });

  it('is in the new colors as soon as the circle opens', async () => {
    const page = await open({ speed: 3, before: watch });
    await page.click('#switch');
    await page.waitForFunction(() => seen.circles.length === 1);
    const color = () => page.evaluate(() => [getComputedStyle(probe.at('switch')).color, getComputedStyle(probe.at('switch')).borderColor]);
    const opening = await color();
    await page.waitForFunction(() => !probe.at('switch').hasAttribute('data-instant'));
    await page.evaluate(() => probe.drawn());
    // Not the background: the pointer counts as off the page while the browser shows its pictures.
    expect(await color()).toEqual(opening);
  });

  it.each(['reduced', 'none'] as const)('changes the theme with no circle: %s', async (motion) => {
    const page = await open({ motion, before: watch });
    await page.click('#switch');
    await becomes(page, true);
    expect(await isDark(page)).toEqual([true, 'true']);
    expect(await page.evaluate(() => seen)).toEqual({ circles: [], pictures: [] });
  });

  it('changes the theme in a browser without view transitions', async () => {
    const page = await open({ before: () => Object.defineProperty(Document.prototype, 'startViewTransition', { value: undefined }) });
    await page.click('#switch');
    await becomes(page, true);
    expect(await isDark(page)).toEqual([true, 'true']);
  });

  const icons = (page: Page) =>
    page.evaluate(async () => {
      const [sun, moon] = [...document.querySelectorAll('#switch svg')] as [Element, Element];
      // 45deg is also a value of the middle, so an angle and not a matrix.
      const turns = probe.rest(() => [sun, moon].map((icon) => parseFloat(getComputedStyle(icon).rotate) || 0));
      const fades = probe.rest(() => [sun, moon].map((icon) => Number(getComputedStyle(icon.parentElement!).opacity)));
      probe.at('switch').click();
      return { turns: await turns, fades: await fades };
    });

  it('turns and fades the sun and the moon into each other', async () => {
    // Without the API, because a page under a transition gives its frames at another pace.
    const page = await open({ speed: 4, before: () => Object.defineProperty(Document.prototype, 'startViewTransition', { value: undefined }) });
    const { turns, fades } = await icons(page);
    expect([turns[0], turns.at(-1)]).toEqual([[0, -90], [90, 0]]);
    expect(turns.length).toBeGreaterThan(4);
    for (const [sun, moon] of turns) expect(sun! - moon!).toBeCloseTo(90, 0);
    expect([fades[0], fades.at(-1)]).toEqual([[1, 0], [0, 1]]);
    expect(fades.some(([sun, moon]) => sun! > 0 && sun! < 1 && moon! > 0 && moon! < 1)).toBe(true);
  });

  it('fades the icons and turns neither under reduced motion', async () => {
    const page = await open({ motion: 'reduced', speed: 4 });
    const { turns, fades } = await icons(page);
    expect(turns).toEqual([[0, -90], [90, 0]]);
    expect(fades.length).toBeGreaterThan(3);
  });
});
