// The hold-to-confirm button with the real stylesheet and real input: the fill and the ring follow
// the hold, a press that is let go early, a click, a double click and a key that is still down confirm
// nothing and leave the button as it is, and only the change of state moves the width.
// jsdom has no layout, no transition and no key that repeats.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { press } from './finger';
import { watch } from './hand';
import { buildPage, describeMotion } from './harness';
import type { App } from './pages/hold-to-confirm';

declare const app: App;

const source = () => buildPage('hold-to-confirm', ['hold-to-confirm', 'button'].map((name) => `projects/registry/styles/ui-sdk-nova/ui/${name}/${name}.ts`));
const sorted = (values: readonly number[]) => [...values].sort((a, b) => a - b);
const held = (id: string) => `#${id} [t0Hold]`;
const log = (page: Page) => page.evaluate(() => app.log);
const focuses = (page: Page, selector: string) => page.waitForFunction((selector) => document.activeElement?.matches(selector), selector);
const rests = (page: Page, id: string) =>
  page.evaluate((id) => probe.rest(() => probe.box(id).width), id);
/** Puts the pointer down on the middle of the button and leaves it there. */
const pressDown = async (page: Page, id: string) => {
  const { x, y, width, height } = (await page.locator(held(id)).boundingBox())!;
  await page.mouse.move(x + width / 2, y + height / 2);
  await page.mouse.down();
};

/** How full the button is, after each frame until it rests. */
const fills = (page: Page, id: string, act: () => Promise<unknown>) =>
  watch(page, (id: string) => Number(document.querySelector<HTMLElement>(`#${id} [t0Hold]`)!.style.getPropertyValue('--motion-progress')), act, id);
const filled = (page: Page, id: string, most: number) =>
  page.waitForFunction(
    ([id, most]) => Number(document.querySelector<HTMLElement>(`#${id} [t0Hold]`)!.style.getPropertyValue('--motion-progress')) > Number(most),
    [id, most] as const,
  );

describeMotion('hold to confirm', source, ({ engine, open }) => {
  it.each(['ltr', 'rtl'] as const)('fills from the start edge as far as the hold is: %s', async (dir) => {
    const page = await open({ dir, speed: 4 });
    await pressDown(page, 'remove');
    const seen = await page.evaluate(async () => {
      const button = document.querySelector<HTMLElement>('#remove [t0Hold]')!;
      const read = () => {
        const [fill, around] = [probe.at('fill').getBoundingClientRect(), button.getBoundingClientRect()];
        return {
          progress: Number(button.style.getPropertyValue('--motion-progress')),
          share: fill.width / (around.width - 2),
          left: fill.left - around.left,
          right: around.right - fill.right,
          color: getComputedStyle(probe.at('fill')).backgroundColor,
        };
      };
      const seen = [];
      while (seen.length < 12 || seen.at(-1)!.progress < 0.4) {
        await probe.drawn();
        seen.push(read());
      }
      return seen;
    });
    await page.mouse.up();
    for (const { progress, share, left, right } of seen) {
      expect(Math.abs(share - progress)).toBeLessThan(0.02);
      expect(dir === 'ltr' ? left : right).toBeCloseTo(1, 0);
    }
    expect(seen.map(({ progress }) => progress)).toEqual(sorted(seen.map(({ progress }) => progress)));
    expect(seen.at(-1)!.color).not.toMatch(/^rgba\(0, 0, 0, 0\)$|\/ 0\)$/);
  });

  it('draws the ring as far as the hold is', async () => {
    const page = await open({ speed: 4 });
    await pressDown(page, 'sign-out');
    const seen = await page.evaluate(async () => {
      const button = document.querySelector<HTMLElement>('#sign-out [t0Hold]')!;
      const arc = button.querySelector('circle:last-child')!;
      const read = () => [Number(button.style.getPropertyValue('--motion-progress')), 1 - parseFloat(getComputedStyle(arc).strokeDashoffset)] as const;
      const seen = [];
      while (seen.length < 12 || seen.at(-1)![0] < 0.4) {
        await probe.drawn();
        seen.push(read());
      }
      return { seen, size: getComputedStyle(button.querySelector('svg')!).width };
    });
    await page.mouse.up();
    for (const [progress, drawn] of seen.seen) expect(Math.abs(drawn - progress)).toBeLessThan(0.02);
    expect(seen.size).toBe('16px');
  });

  it('confirms once when it is held to the end', async () => {
    const page = await open();
    await pressDown(page, 'remove');
    await page.waitForFunction(() => app.log.length > 0);
    await page.mouse.up();
    await rests(page, 'remove');
    expect(await log(page)).toEqual(['confirm']);
  });

  it('takes 400ms at least, at level none and with a shorter duration', async () => {
    const page = await open({ motion: 'none' });
    await page.evaluate(async () => {
      app.duration.set(50);
      document.querySelector('#remove [t0Hold]')!.addEventListener('pointerdown', () => (app.times[0] = performance.now()), true);
      await probe.drawn();
    });
    await pressDown(page, 'remove');
    await page.waitForFunction(() => app.log.length > 0);
    await page.mouse.up();
    expect(await page.evaluate(() => app.times[1]! - app.times[0]!)).toBeGreaterThanOrEqual(395);
  });

  it('stays one button of the same width after a click, a double click, a key and a press let go early', async () => {
    const page = await open();
    const look = () => [probe.box('remove').width, [...document.querySelectorAll('#remove button')].filter((button) => button.checkVisibility()).length] as const;
    const before = await page.evaluate(look);
    const seen = await watch(page, look, async () => {
      await page.locator(held('remove')).click();
      await page.locator(held('remove')).dblclick();
      await page.locator(held('remove')).focus();
      await page.keyboard.press('Enter');
      await page.keyboard.press('Space');
      await pressDown(page, 'remove');
      await filled(page, 'remove', 0.5);
      await page.mouse.up();
      await page.evaluate(() => probe.wait(800));
    });
    // The press draws the button a little smaller, and nothing else moves.
    expect(seen.every(([width, buttons]) => Math.abs(width - before[0]) < 0.5 && buttons === 1)).toBe(true);
    expect(await log(page)).toEqual([]);
    expect(await page.evaluate(() => document.querySelector<HTMLElement>('#remove [t0Hold]')!.style.getPropertyValue('--motion-progress'))).toBe('0');
  });

  it('confirms once while the key that confirmed is still down', async () => {
    const page = await open();
    await page.locator(held('remove')).focus();
    // A second `down` is a key that repeats.
    const start = Date.now();
    while (Date.now() - start < 2400) await page.keyboard.down('Enter');
    await page.keyboard.up('Enter');
    expect(await log(page)).toEqual(['confirm']);
    await focuses(page, held('remove'));
  });

  it('presses nothing in a dialog that opens while the key is still down, and hears the next press', async () => {
    const page = await open();
    await page.locator(held('asks')).focus();
    const start = Date.now();
    while (Date.now() - start < 2000) await page.keyboard.down('Enter');
    expect(await page.evaluate(() => [app.log, app.asking(), document.activeElement?.id])).toEqual([['asks'], true, 'close']);
    await page.keyboard.up('Enter');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => !app.asking());
  });

  it('shows the start of a text that is too long', async () => {
    const page = await open();
    const [button, text] = await page.evaluate(() => [document.querySelector('#long [t0Hold]')!, probe.at('long-text')].map((element) => element.getBoundingClientRect().x));
    expect(text! - button!).toBeGreaterThan(4);
  });

  // Safari takes focus off a button that is pressed with the pointer, which would end the hold.
  it('can be held with the pointer while it has focus', async () => {
    const page = await open();
    await page.locator(held('remove')).focus();
    await pressDown(page, 'remove');
    await page.waitForFunction(() => app.log.length > 0);
    await page.mouse.up();
    expect(await log(page)).toEqual(['confirm']);
  });

  it('follows the width of what it is in at once', async () => {
    const page = await open({ speed: 4 });
    const seen = await page.evaluate(async () => {
      const button = document.querySelector('#wide [t0Hold]')!;
      await probe.wait(100);
      const widths = probe.rest(() => button.getBoundingClientRect().width);
      app.width.set(200);
      return widths;
    });
    expect(seen).toEqual([300, 200]);
  });

  it('runs back when it is let go early, and a new press goes on from what is left', async () => {
    const page = await open({ speed: 5 });
    await pressDown(page, 'remove');
    await filled(page, 'remove', 0.6);
    await page.mouse.up();
    await page.waitForFunction(() => Number(document.querySelector<HTMLElement>('#remove [t0Hold]')!.style.getPropertyValue('--motion-progress')) < 0.5);
    const seen = await fills(page, 'remove', async () => {
      await page.mouse.down();
      await page.waitForFunction(() => app.log.length > 0);
    });
    await page.mouse.up();
    // It turns around where it was caught.
    const least = Math.min(...seen);
    expect(least).toBeGreaterThan(0.05);
    const turn = seen.indexOf(least);
    expect(seen.slice(turn)).toEqual(sorted(seen.slice(turn)));
    expect(seen.at(-1)).toBe(1);
    expect(await log(page)).toEqual(['confirm']);
  });

  it('springs back to empty, and jumps there with reduced motion', async () => {
    const page = await open({ speed: 3 });
    await pressDown(page, 'remove');
    await filled(page, 'remove', 0.5);
    const seen = await fills(page, 'remove', () => page.mouse.up());
    const top = Math.max(...seen);
    const back = seen.slice(seen.indexOf(top));
    expect(back.length).toBeGreaterThan(5);
    expect(back).toEqual(sorted(back).reverse());
    expect(back.at(-1)).toBe(0);

    const still = await open({ system: 'reduce' });
    await pressDown(still, 'remove');
    await filled(still, 'remove', 0.5);
    const jump = await fills(still, 'remove', () => still.mouse.up());
    expect(jump.slice(jump.indexOf(Math.max(...jump)) + 1)).toEqual([0]);
  });

  it('is canceled by a pointer that slides well off the button, and not by one inside it or at its edge', async () => {
    const page = await open({ speed: 3 });
    const { x, y, width, height } = (await page.locator(held('remove')).boundingBox())!;
    await page.mouse.move(x + 10, y + height / 2);
    await page.mouse.down();
    await page.mouse.move(x + width - 10, y + height / 2);
    await page.mouse.move(x + width + 20, y + height / 2);
    await filled(page, 'remove', 0.2);
    expect(await page.locator(held('remove')).getAttribute('data-holding')).toBe('');
    await page.mouse.move(x + width + 30, y + height / 2);
    expect(await page.locator(held('remove')).getAttribute('data-holding')).toBeNull();
    await page.mouse.move(x + width / 2, y + height / 2);
    await page.mouse.up();
    expect((await fills(page, 'remove', async () => {})).at(-1)).toBe(0);
    await rests(page, 'remove');
    expect(await log(page)).toEqual([]);
  });

  it('looks pressed while a key holds it, as with the pointer', async () => {
    const page = await open();
    const scale = () => page.evaluate(() => probe.rest(() => getComputedStyle(document.querySelector('#remove [t0Hold]')!).scale)).then((seen) => Number(seen.at(-1)));
    await page.evaluate(() => app.duration.set(60_000));
    await pressDown(page, 'remove');
    const pointer = await scale();
    await page.mouse.move(700, 500);
    await page.mouse.up();
    await page.locator(held('remove')).focus();
    await page.keyboard.down('Enter');
    const key = await scale();
    await page.keyboard.press('Escape');
    expect(pointer).toBeLessThan(1);
    expect(key).toBe(pointer);
  });

  it('says that it is done in place: the width moves to the label and a check is drawn', async () => {
    const page = await open({ speed: 4 });
    const read = () =>
      page.evaluate(() => [...document.querySelectorAll('#publish [t0Hold], #publish .motion-swap > :last-child')].map((part) => getComputedStyle(part).visibility));
    expect(await read()).toEqual(['visible', 'hidden']);
    const before = (await page.evaluate(() => probe.box('publish'))).width;
    await page.locator(held('publish')).focus();
    const seen = await watch(
      page,
      () => [probe.box('publish').width, parseFloat(getComputedStyle(document.querySelector('#publish path')!).strokeDashoffset)] as const,
      async () => {
        await page.keyboard.down('Enter');
        await page.waitForFunction(() => app.log.length > 0);
      },
    );
    await page.keyboard.up('Enter');
    const widths = seen.map(([width]) => width);
    expect(widths).toEqual(sorted(widths).reverse());
    expect(new Set(widths).size).toBeGreaterThan(4);
    expect(widths.at(-1)).toBeLessThan(before - 20);
    const check = seen.map(([, hidden]) => hidden);
    expect(check[0]).toBeGreaterThan(0.9);
    expect(check.filter((hidden) => hidden > 0.1 && hidden < 0.9).length).toBeGreaterThan(1);
    expect(check.at(-1)).toBeCloseTo(0, 2);
    expect(await read()).toEqual(['hidden', 'visible']);
    expect(await page.evaluate(() => document.activeElement?.textContent?.trim())).toBe('Published');
    await page.evaluate(() => app.published.set(false));
    await focuses(page, held('publish'));
    expect(await log(page)).toEqual(['publish']);
  });

  it('shakes the phone once when a finger has held it', async () => {
    const page = await open({
      before: () => {
        const shakes: unknown[] = [];
        Object.assign(globalThis, { shakes });
        Object.defineProperty(navigator, 'vibrate', { value: (ms: unknown) => shakes.push(ms), configurable: true });
      },
    });
    const { x, y, width, height } = (await page.locator(held('publish')).boundingBox())!;
    const finger = await press(page, engine, 'touch', { x: x + width / 2, y: y + height / 2 });
    await page.waitForFunction(() => app.log.length > 0);
    await finger.release();
    expect(await page.evaluate(() => [app.log, (globalThis as unknown as { shakes: unknown[] }).shakes])).toEqual([['publish'], [12]]);
  });

  it('changes at once at level none', async () => {
    const page = await open({ motion: 'none' });
    const read = () => [probe.box('publish').width, Number(getComputedStyle(document.querySelector('#publish .motion-swap > :last-child')!).opacity)];
    const seen = await watch(page, read, () => page.evaluate(() => app.published.set(true)));
    expect(seen).toHaveLength(2);
    expect(seen.at(-1)![1]).toBe(1);
  });
});
