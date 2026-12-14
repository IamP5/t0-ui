// A dialog under another one, and a dialog whose content changes its height. jsdom has no layout, so the
// specs of the component see neither.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';

const UI = 'projects/registry/styles/ui-sdk-nova/ui';
const EXAMPLES = 'projects/docs/src/app/examples/dialog';
const source = () =>
  buildPage('dialog', [...['dialog', 'button', 'field', 'input', 'radio-group'].map((name) => `${UI}/${name}/${name}.ts`), `${EXAMPLES}/morph-demo.ts`]);

/** Opens the dialog of a trigger and gives what `scale` of the dialog under it was, frame by frame. */
const scales = (page: Page, trigger: string, under: string, key?: string) =>
  page.evaluate(
    async ([trigger, under, key]) => {
      const seen = probe.rest(() => getComputedStyle(probe.at(under!)).scale);
      if (key) document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
      else probe.at(trigger!).click();
      return (await seen).map((scale) => (scale === 'none' ? 1 : Number(scale)));
    },
    [trigger, under, key],
  );
const opened = async (page: Page, id: string) => {
  await page.click(`#open-${{ one: 1, two: 2, three: 3 }[id]}`);
  await page.evaluate((id) => probe.rest(() => [getComputedStyle(probe.at(id)).opacity, probe.box(id)]), id);
};

describeMotion('dialog', source, ({ open }) => {
  it('steps back while a dialog opened from inside it is open, once per layer, and comes forward again', async () => {
    const page = await open({ speed: 3 });
    await opened(page, 'one');
    const whole = await page.evaluate(() => probe.box('one'));
    const back = await scales(page, 'open-2', 'one');
    expect(back[0]).toBe(1);
    expect(back.at(-1)).toBeCloseTo(0.96, 3);
    expect(back.some((scale) => scale < 1 && scale > 0.965)).toBe(true);
    const small = await page.evaluate(() => probe.box('one'));
    expect(small.width).toBeCloseTo(whole.width * 0.96, 0);
    // Its middle stays in the middle.
    expect(small.x + small.width / 2).toBeCloseTo(whole.x + whole.width / 2, 0);
    expect(small.y + small.height / 2).toBeCloseTo(whole.y + whole.height / 2, 0);

    expect((await scales(page, 'open-3', 'one')).at(-1)).toBeCloseTo(0.92, 3);
    expect(await page.evaluate(() => getComputedStyle(probe.at('two')).scale)).toBe('0.96');
    await page.keyboard.press('Escape');
    await page.keyboard.press('Escape');
    expect((await page.evaluate(() => probe.rest(() => getComputedStyle(probe.at('one')).scale))).at(-1)).toMatch(/^(none|1)$/);
    expect(await page.evaluate(() => probe.box('one'))).toEqual(whole);
  });

  // The dialogs are in each other in the page, and an element with a scale holds the fixed elements in it.
  it('leaves the dialog above it and its backdrop at the size and the place of the window', async () => {
    const page = await open({ speed: 0 });
    await opened(page, 'one');
    await opened(page, 'two');
    const { shade, two, width } = await page.evaluate(() => ({ shade: probe.box('shade'), two: probe.box('two'), width: probe.at('two').offsetWidth }));
    expect(shade).toEqual({ x: 0, y: 0, width: 900, height: 700 });
    expect(two.width).toBe(width);
    expect(two.x + two.width / 2).toBeCloseTo(450, 0);
    expect(two.y + two.height / 2).toBeCloseTo(350, 0);
  });

  it('dims the page once, however many dialogs are open, and a press outside closes the top one', async () => {
    const page = await open({ speed: 3 });
    await opened(page, 'one');
    const shades = await page.evaluate(async () => {
      const seen = probe.rest(() => [...document.querySelectorAll('[data-slot="dialog-backdrop"]')].map((shade) => (shade.checkVisibility() ? Number(getComputedStyle(shade).opacity) : 0)));
      probe.at('open-2').click();
      return seen;
    });
    for (const [first, second] of shades) expect([first, second]).toEqual([1, 0]);
    await page.evaluate(() => probe.rest(() => getComputedStyle(probe.at('two')).opacity));
    await page.mouse.click(20, 20);
    await page.waitForFunction(() => !probe.at('two').checkVisibility());
    expect(await page.evaluate(() => probe.at('one').checkVisibility())).toBe(true);
  });

  it.each([{ motion: 'none' }, { motion: 'reduced' }, { system: 'reduce' }] as const)('keeps its size with %o', async (options) => {
    const page = await open(options);
    await opened(page, 'one');
    expect(new Set(await scales(page, 'open-2', 'one'))).toEqual(new Set([1]));
  });

  it('moves to the height of the next step from its middle, and focus goes to that step', async () => {
    const page = await open({ speed: 3 });
    await page.getByRole('button', { name: 'Invite teammate' }).click();
    const dialog = page.getByRole('dialog', { name: 'Invite a teammate' });
    const step = (button: string) =>
      dialog.evaluate(async (element, button) => {
        const box = () => element.getBoundingClientRect();
        await probe.rest(() => [getComputedStyle(element).opacity, box().height]);
        const seen = probe.rest(() => ({ height: Math.round(box().height * 10) / 10, middle: Math.round(box().y + box().height / 2) }));
        [...element.querySelectorAll('button')].find((one) => one.textContent?.trim() === button)!.click();
        const { activeElement: focused } = document;
        return { seen: await seen, left: focused?.textContent };
      }, button);
    const focused = () => page.evaluate(() => document.activeElement!.getAttribute('role') ?? document.activeElement!.localName);

    const taller = (await step('Continue')).seen;
    expect(taller.length).toBeGreaterThan(4);
    expect(taller.at(-1)!.height).toBeGreaterThan(taller[0]!.height + 40);
    expect(taller.every(({ middle }) => Math.abs(middle - 350) <= 1)).toBe(true);
    expect(await focused()).toBe('radio');
    const shorter = (await step('Continue')).seen;
    expect(shorter.length).toBeGreaterThan(4);
    expect(shorter.at(-1)!.height).toBeLessThan(shorter[0]!.height - 40);
    expect(await focused()).toBe('div');
    expect(await dialog.evaluate((element) => element.contains(document.activeElement))).toBe(true);
  });

  it.each([{ motion: 'none' }, { motion: 'reduced' }] as const)('is at the height of the next step at once with %o', async (options) => {
    const page = await open(options);
    await page.getByRole('button', { name: 'Invite teammate' }).click();
    const dialog = page.getByRole('dialog', { name: 'Invite a teammate' });
    const heights = await dialog.evaluate(async (element) => {
      await probe.rest(() => getComputedStyle(element).opacity);
      const seen = probe.rest(() => Math.round(element.getBoundingClientRect().height));
      element.querySelector<HTMLElement>('button[type=submit]')!.click();
      return seen;
    });
    expect(heights).toHaveLength(2);
  });
});
