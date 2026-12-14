// The dot of a radio while it comes and goes, and the ring of a group of choice cards against the
// chosen card, in pixels. jsdom has no layout, so the specs of the component see a box of 0px.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';
import type { App } from './pages/radio-group';

declare const app: App;

/** How far the edges of two elements are apart, at most. */
const apart = (page: Page, one: string, other: string) =>
  page.evaluate(
    ([one, other]) => {
      const [a, b] = [probe.at(one!).getBoundingClientRect(), probe.at(other!).getBoundingClientRect()];
      return Math.max(...(['left', 'top', 'width', 'height'] as const).map((edge) => Math.abs(a[edge] - b[edge])));
    },
    [one, other],
  );
const settled = (page: Page, id: string) =>
  page.evaluate(async (id) => void (await probe.rest(() => [...Object.values(probe.box(id)), getComputedStyle(probe.at(id)).opacity])), id);
const opacity = (page: Page, id: string) => page.evaluate((id) => getComputedStyle(probe.at(id)).opacity, id);
/** Every frame of the dot of `id` from a click until it is at rest. */
const choose = (page: Page, id: string, watch = id) =>
  page.evaluate(
    ([id, watch]) => {
      const indicator = probe.at(watch!).querySelector<HTMLElement>('[data-slot="radio-indicator"]')!;
      const seen = probe.rest(() => {
        const [radio, dot] = [probe.at(watch!), indicator.firstElementChild!].map((element) => element.getBoundingClientRect());
        return {
          shown: !indicator.hidden,
          opacity: Number(getComputedStyle(indicator).opacity),
          width: dot!.width,
          off: Math.max(Math.abs(dot!.x + dot!.width / 2 - radio!.x - radio!.width / 2), Math.abs(dot!.y + dot!.height / 2 - radio!.y - radio!.height / 2)),
        };
      });
      probe.at(id!).click();
      return seen;
    },
    [id, watch],
  );

const MOVES = ['transform', 'width', 'height'];
const UI = 'projects/registry/styles/ui-sdk-nova/ui';

describeMotion('radio group', () => buildPage('radio-group', [`${UI}/radio-group/radio-group.ts`, `${UI}/field/field.ts`]), ({ open }) => {
  it.each(['b', 'large'])('grows the dot from the middle of its radio, also in a radio of another size: %s', async (id) => {
    const page = await open({ speed: 3 });
    const seen = (await choose(page, id)).filter((frame) => frame.shown);
    expect(seen[0]!.width).toBeLessThan(4);
    expect(seen.filter((frame) => frame.width > 1 && frame.width < 7).length).toBeGreaterThan(1);
    expect(seen.at(-1)).toMatchObject({ width: 8, opacity: 1 });
    expect(Math.max(...seen.map((frame) => frame.off))).toBeLessThan(0.1);
  });

  // WebKit aborts the transitions of a dot whose radio is in no card, so ui-sdk hides that dot at once.
  it('fades the dot of the radio that was chosen before, and hides it', async () => {
    const page = await open({ speed: 3 });
    const seen = await choose(page, 'cards-pro-radio', 'cards-plus-radio');
    expect(seen.filter((frame) => frame.shown && frame.opacity > 0.05 && frame.opacity < 0.95).length).toBeGreaterThan(1);
    expect(seen.at(-1)!.shown).toBe(false);
    expect((await choose(page, 'b', 'a')).at(-1)!.shown).toBe(false);
  });

  it.each(['none', 'reduced', 'system'] as const)('does not grow the dot: %s', async (motion) => {
    const page = await open(motion === 'system' ? { system: 'reduce' } : { motion });
    const seen = (await choose(page, 'b')).filter((frame) => frame.shown);
    expect(new Set(seen.map((frame) => frame.width))).toEqual(new Set([8]));
  });

  it('draws the ring on the border of the chosen card at load, and did not glide there', async () => {
    const page = await open();
    await page.evaluate(() => probe.wait(300));
    expect(await apart(page, 'cards-ring', 'cards-plus')).toBeLessThan(0.1);
    const moved = (await page.evaluate(() => probe.transitions('cards-ring'))).filter((property) => MOVES.includes(property));
    expect(moved).toEqual([]);
    const radius = await page.evaluate(() => ['cards-ring', 'cards-plus'].map((id) => getComputedStyle(probe.at(id)).borderRadius));
    expect(radius[0]).toBe(radius[1]);
  });

  it.each(['ltr', 'rtl'] as const)('glides to the card an arrow key chooses, beside and below: %s', async (dir) => {
    const page = await open({ dir, speed: 3 });
    await page.focus('#cards-plus-radio');
    const { from, to } = await page.evaluate(() => ({ from: probe.box('cards-ring').x, to: probe.box('cards-pro').x }));
    expect(Math.sign(to - from)).toBe(dir === 'ltr' ? 1 : -1);
    for (const plan of ['pro', 'team']) {
      await page.keyboard.press('ArrowDown');
      await settled(page, 'cards-ring');
      expect(await page.evaluate(() => app.value('cards'))).toBe(plan);
      expect(await apart(page, 'cards-ring', `cards-${plan}`)).toBeLessThan(0.1);
      expect(await page.evaluate(() => probe.transitions('cards-ring'))).toContain('transform');
    }
  });

  it.each(['default', 'expressive'] as const)('passes between two cards, and draws one ring: %s', async (motion) => {
    const page = await open({ motion, speed: 3 });
    const { lefts, from, to } = await page.evaluate(async () => {
      const left = () => probe.box('cards-ring').x;
      const [from, to] = [left(), probe.box('cards-pro').x];
      const seen = probe.rest(left);
      probe.at('cards-pro').click();
      return { lefts: await seen, from, to };
    });
    expect(lefts.filter((left) => left > from + 2 && left < to - 2).length).toBeGreaterThan(2);
    expect(await page.evaluate(() => app.value('cards'))).toBe('pro');
    expect(await page.evaluate(() => document.querySelectorAll('#cards [data-highlight-target]').length)).toBe(1);
  });

  it('lets a press through to the card under it', async () => {
    const page = await open();
    await page.click('#cards-pro');
    await settled(page, 'cards-ring');
    const hit = await page.evaluate(() => {
      const { x, y, width } = probe.box('cards-ring');
      return document.elementFromPoint(x + width / 2, y + 0.5)?.closest('label')?.id;
    });
    expect(hit).toBe('cards-pro');
  });

  it('fades in on the first chosen card without a glide', async () => {
    const page = await open({ speed: 3 });
    expect(await page.evaluate(() => getComputedStyle(probe.at('none-ring')).visibility)).toBe('hidden');
    await settled(page, 'none-ring');
    const lefts = await page.evaluate(async () => {
      probe.at('none-pro').click();
      await Promise.resolve();
      return probe.rest(() => [probe.box('none-ring').x, getComputedStyle(probe.at('none-ring')).opacity] as const);
    });
    expect(lefts.slice(1).every(([left]) => left === lefts.at(-1)![0])).toBe(true);
    expect(await opacity(page, 'none-ring')).toBe('1');
    expect(await apart(page, 'none-ring', 'none-pro')).toBeLessThan(0.1);
  });

  it('is as faint as a radio when the group is disabled', async () => {
    const page = await open();
    await settled(page, 'off-ring');
    expect([await opacity(page, 'off-ring'), await opacity(page, 'off-pro-radio')]).toEqual(['0.5', '0.5']);
    expect(await apart(page, 'off-ring', 'off-pro')).toBeLessThan(0.1);
  });

  it('draws the cards as a group without a ring does, under the ring', async () => {
    const page = await open();
    const looks = await page.evaluate(() =>
      ['cards', 'plain'].map((id) =>
        ['plus', 'pro', 'team'].map((plan) => {
          const { backgroundColor, borderColor, borderWidth, borderRadius } = getComputedStyle(probe.at(`${id}-${plan}`));
          const { width, height } = probe.box(`${id}-${plan}`);
          return { backgroundColor, borderColor, borderWidth, borderRadius, width, height };
        }),
      ),
    );
    expect(looks[0]).toEqual(looks[1]);
    expect(await page.evaluate(() => getComputedStyle(probe.at('plain')).position)).toBe('static');
  });

  it.each(['reduced', 'none', 'system'] as const)('jumps to the card chosen next: %s', async (motion) => {
    const page = await open(motion === 'system' ? { system: 'reduce' } : { motion });
    const seen = await page.evaluate(async () => {
      await probe.wait(100);
      const ends = [probe.box('cards-plus').x, probe.box('cards-pro').x];
      const lefts = probe.rest(() => probe.box('cards-ring').x);
      probe.at('cards-pro').click();
      return { lefts: await lefts, ends };
    });
    expect(seen.lefts.every((left) => seen.ends.some((end) => Math.abs(end - left) < 0.2))).toBe(true);
    expect(await apart(page, 'cards-ring', 'cards-pro')).toBeLessThan(0.1);
  });

  it('follows a new size of the chosen card at once', async () => {
    const page = await open();
    const moved = await page.evaluate(async () => {
      await probe.wait(100);
      probe.transitions('cards-ring');
      app.pad.set(40);
      await probe.drawn();
      return probe.transitions('cards-ring');
    });
    expect(moved.filter((property) => MOVES.includes(property))).toEqual([]);
    expect(await apart(page, 'cards-ring', 'cards-plus')).toBeLessThan(0.1);
  });
});
