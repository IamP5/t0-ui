// The copy button with the real stylesheet and real keys: the check takes the place of the copy icon
// while the width follows the label, `stable` keeps the width, and a key that stays down copies once.
// jsdom has no layout, no transition and no key that repeats. The page has a clipboard of its own,
// because a browser gives none to a page that is not served over https.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';
import type { App } from './pages/copy-button';

declare const app: App;

const source = () => buildPage('copy-button', ['copy-button', 'action-swap', 'button'].map((name) => `projects/registry/styles/ui-sdk-nova/ui/${name}/${name}.ts`));
const sorted = (values: readonly number[]) => [...values].sort((a, b) => a - b);
const clipboard = () => Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async () => {} } });
const copied = (page: Page, id: string, is: boolean) =>
  page.waitForFunction(([id, is]) => document.getElementById(id)!.hasAttribute('data-copied') === is, [id, is] as const);

describeMotion('copy button', source, ({ open }) => {
  it.each(['text', 'rtl'])('moves the width to the label on show and keeps the icon in its place: %s', async (id) => {
    const page = await open({ speed: 2, before: clipboard });
    const seen = await page.evaluate(async (id) => {
      const button = probe.at(id);
      const [copy, check] = [...button.querySelectorAll('svg')];
      const start = (icon: Element) => {
        const [inner, around] = [icon.getBoundingClientRect(), button.getBoundingClientRect()];
        return getComputedStyle(button).direction === 'rtl' ? around.right - inner.right : inner.left - around.left;
      };
      await probe.wait(100);
      const resting = start(copy!);
      const frames = probe.rest(() => ({ width: button.offsetWidth, at: start(check!), shown: Number(getComputedStyle(check!.parentElement!).opacity) }));
      button.click();
      return { resting, frames: await frames, label: button.innerText.trim() };
    }, id);
    const widths = seen.frames.map(({ width }) => width);
    expect(widths.length).toBeGreaterThan(3);
    expect(widths).toEqual(sorted(widths).reverse());
    expect(widths.at(-1)).toBeLessThan(widths[0]! - 40);
    expect(seen.frames.at(-1)!.shown).toBe(1);
    expect(seen.frames.at(-1)!.at).toBeCloseTo(seen.resting, 0);
  });

  it('keeps its width with stable, and an icon button stays a square', async () => {
    const page = await open({ before: clipboard });
    const sizes = await page.evaluate(async () => {
      const seen = [];
      for (const id of ['stable', 'icon']) {
        const read = () => [probe.box(id).width, probe.box(id).height];
        const frames = probe.rest(read);
        probe.at(id).click();
        seen.push(await frames);
      }
      return seen;
    });
    for (const frames of sizes) for (const frame of frames) expect(frame).toEqual(frames[0]);
    expect(sizes[1]![0]![0]).toBe(sizes[1]![0]![1]);
  });

  it('goes back after two seconds, and ends at the width it had', async () => {
    const page = await open({ before: clipboard });
    const before = await page.locator('#text').boundingBox();
    await page.click('#text');
    await copied(page, 'text', true);
    await copied(page, 'text', false);
    await page.evaluate(() => probe.rest(() => probe.box('text').width));
    expect((await page.locator('#text').boundingBox())!.width).toBeCloseTo(before!.width, 1);
  });

  it('copies once for a key that stays down, and again for the next press', async () => {
    const page = await open({ before: clipboard });
    await page.focus('#text');
    for (let press = 0; press < 5; press++) await page.keyboard.down('Enter');
    await page.keyboard.up('Enter');
    await copied(page, 'text', true);
    expect(await page.evaluate(() => app.copies.length)).toBe(1);
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => app.copies.length === 2);
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('text');
  });

  it.each([{ motion: 'none' }, { system: 'reduce' }] as const)('changes the width at once: %o', async (options) => {
    const page = await open({ ...options, before: clipboard });
    const widths = await page.evaluate(async () => {
      const widths = probe.rest(() => probe.box('text').width);
      probe.at('text').click();
      return [...new Set(await widths)];
    });
    expect(widths.length).toBeLessThanOrEqual(2);
  });

  it('stays as it is and reports the error on a page with no clipboard', async () => {
    const page = await open({ before: () => Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined }) });
    await page.click('#text');
    await page.waitForFunction(() => app.errors.length === 1);
    expect(await page.locator('#text').getAttribute('data-copied')).toBeNull();
  });
});
