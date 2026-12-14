// The weeks of the calendar as the month changes: the side they come from, where focus is meanwhile,
// and that nothing moves at load. jsdom has no transition, so the specs see only the attributes.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';
import type { App } from './pages/calendar';

declare const app: App;

const TREE = 'projects/registry/styles/ui-sdk-nova/ui';
const source = () => buildPage('calendar', [`${TREE}/calendar/calendar.ts`, `${TREE}/button/button.ts`]);

interface Frame {
  readonly x: number;
  readonly opacity: number;
}

/** Where the weeks are against their place, and how visible, after each frame of a change. */
const turn = (page: Page, how: string | { month: string }, id = 'one') =>
  page.evaluate(
    async ([id, how]) => {
      const weeks = [...probe.at(id).querySelectorAll('tbody')];
      const read = () =>
        weeks.map((body) => {
          const { transform, opacity } = getComputedStyle(body);
          return { x: transform === 'none' ? 0 : new DOMMatrix(transform).m41, opacity: Number(opacity) };
        });
      const seen = probe.rest(read);
      if (typeof how === 'string') probe.at(id).querySelector<HTMLElement>(`[data-slot="calendar-${how}"]`)!.click();
      else app.month.set(how.month);
      const frames = await seen;
      return weeks.map((_, index) => frames.map((frame) => frame[index]!));
    },
    [id, how] as const,
  );
const label = (page: Page, id = 'one') => page.evaluate((id) => probe.at(id).querySelector('table')!.getAttribute('aria-label'), id);
const middle = (frames: readonly Frame[]) => frames.filter(({ x }) => Math.abs(x) > 0.2);

describeMotion('calendar', source, ({ open }) => {
  it('draws the month it opens on at once, also the one it reads from the clock', async () => {
    const page = await open();
    const seen = await page.evaluate(async () => {
      await probe.wait(300);
      return [...document.querySelectorAll('tbody')].map((body) => [body.hasAttribute('data-activation-direction'), getComputedStyle(body).opacity, getComputedStyle(body).transform]);
    });
    expect(seen).toEqual(Array.from({ length: 5 }, () => [false, '1', 'none']));
  });

  it.each([
    ['next', 'ltr', 1],
    ['previous', 'ltr', -1],
    ['next', 'rtl', -1],
    ['previous', 'rtl', 1],
  ] as const)('%s comes in from its side and ends in place: %s', async (button, dir, side) => {
    const page = await open({ dir, speed: 3 });
    const [frames] = await turn(page, button);
    expect(await label(page)).toBe(button === 'next' ? 'November 2026' : 'September 2026');
    const moving = middle(frames!);
    expect(moving.length).toBeGreaterThan(2);
    expect(Math.sign(moving[0]!.x)).toBe(side);
    expect(Math.abs(moving[0]!.x)).toBeGreaterThan(4);
    const least = Math.min(...frames!.map(({ opacity }) => opacity));
    expect(least).toBeLessThan(0.8);
    // It starts half visible, so the calendar is never empty.
    expect(least).toBeGreaterThanOrEqual(0.5);
    expect(frames!.at(-1)).toEqual({ x: 0, opacity: 1 });
  });

  it('reads the side from the month, so a bound month and a jump of years go the same way', async () => {
    const page = await open({ speed: 3 });
    expect(Math.sign(middle((await turn(page, { month: '2031-02' }))[0]!)[0]!.x)).toBe(1);
    expect(Math.sign(middle((await turn(page, { month: '2026-12' }))[0]!)[0]!.x)).toBe(-1);
  });

  it('moves the weeks of both months when two are shown', async () => {
    const page = await open({ speed: 3 });
    const both = await turn(page, 'next', 'two');
    expect(both.map((frames) => Math.sign(middle(frames)[0]!.x))).toEqual([1, 1]);
    expect(both.map((frames) => frames.at(-1))).toEqual([{ x: 0, opacity: 1 }, { x: 0, opacity: 1 }]);
  });

  it('has the day a key moves to in focus while the month comes in, and takes the next key at once', async () => {
    const page = await open({ speed: 3 });
    await page.evaluate(() => probe.at('one').querySelector<HTMLElement>('[data-slot="calendar-day"][tabindex="0"]')!.focus());
    for (const date of ['2026-11-16', '2026-12-16', '2027-01-16']) {
      await page.keyboard.press('PageDown');
      expect(await page.evaluate(() => document.activeElement?.getAttribute('data-value'))).toBe(date);
    }
    const last = await page.evaluate(async () => (await probe.rest(() => getComputedStyle(probe.at('one').querySelector('tbody')!).opacity)).at(-1));
    expect(last).toBe('1');
    expect(await label(page)).toBe('January 2027');
  });

  it('never empties while a key is held down, and is at rest when it is let go', async () => {
    const page = await open();
    await page.evaluate(() => probe.at('one').querySelector<HTMLElement>('[data-slot="calendar-day"][tabindex="0"]')!.focus());
    const { seen, text } = await page.evaluate(async () => {
      const weeks = () => probe.at('one').querySelector('tbody')!;
      const seen = probe.record(() => ({ opacity: Number(getComputedStyle(weeks()).opacity), transform: getComputedStyle(weeks()).transform }), 900);
      // As macOS repeats a key at its fastest setting.
      for (let press = 0; press < 20; press++) {
        document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'PageDown', bubbles: true, cancelable: true, repeat: press > 0 }));
        await probe.wait(33);
      }
      return { seen: await seen, text: probe.at('one').querySelector('table')!.getAttribute('aria-label') };
    });
    expect(text).toBe('June 2028');
    const opacities = seen.map(({ opacity }) => opacity);
    expect(Math.min(...opacities)).toBeGreaterThanOrEqual(0.5);
    // Only the first month comes in. The others are there at once.
    expect(opacities.filter((opacity) => opacity === 1).length / opacities.length).toBeGreaterThan(0.6);
    expect(seen.at(-1)).toEqual({ opacity: 1, transform: 'none' });
  });

  it('is still when a day of the same month is chosen', async () => {
    const page = await open();
    const seen = await page.evaluate(async () => {
      const body = probe.at('one').querySelector('tbody')!;
      const seen = probe.rest(() => [getComputedStyle(body).opacity, getComputedStyle(body).transform]);
      probe.at('one').querySelector<HTMLElement>('[data-value="2026-10-20"]')!.click();
      return seen;
    });
    expect(seen).toEqual([['1', 'none']]);
  });

  it.each(['reduced', 'system'] as const)('only fades: %s', async (motion) => {
    const page = await open(motion === 'system' ? { system: 'reduce', speed: 3 } : { motion, speed: 3 });
    const [frames] = await turn(page, 'next');
    expect(middle(frames!)).toEqual([]);
    const least = Math.min(...frames!.map(({ opacity }) => opacity));
    expect(least).toBeLessThan(0.8);
    // It starts half visible, so the calendar is never empty.
    expect(least).toBeGreaterThanOrEqual(0.5);
    expect(frames!.at(-1)).toEqual({ x: 0, opacity: 1 });
  });

  it('changes at once at level none, with no empty frame', async () => {
    const page = await open({ motion: 'none' });
    expect(await turn(page, 'next')).toEqual([[{ x: 0, opacity: 1 }]]);
    expect(await label(page)).toBe('November 2026');
  });

  it('changes at once in one calendar with `data-motion="none"`, as the docs page says', async () => {
    const page = await open();
    expect(await turn(page, 'next', 'still')).toEqual([[{ x: 0, opacity: 1 }]]);
    expect(await label(page, 'still')).toBe('November 2026');
  });
});
