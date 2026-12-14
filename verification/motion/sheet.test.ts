// The way of a sheet to and from its edge of the window. jsdom has no layout and no transition, so the
// specs of the component see neither.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';

const source = () => buildPage('sheet', ['sheet', 'button'].map((name) => `projects/registry/styles/ui-sdk-nova/ui/${name}/${name}.ts`));
const SIDES = ['top', 'right', 'bottom', 'left'] as const;
type Side = (typeof SIDES)[number];

/** How far the sheet is out of the window past its own edge, in px, and its opacity, until it rests. Under 0 there is a gap. */
const way = (page: Page, side: Side, act: 'open' | 'close') =>
  page.evaluate(
    async ([side, act]) => {
      const sheet = probe.at(side);
      const out = () => {
        const { top, right, bottom, left } = sheet.getBoundingClientRect();
        return { top: -top, right: right - innerWidth, bottom: bottom - innerHeight, left: -left }[side];
      };
      const seen = probe.rest(() => (sheet.checkVisibility() ? { out: Math.round(out() * 100) / 100 + 0, opacity: Number(getComputedStyle(sheet).opacity) } : null));
      if (act === 'open') probe.at(`open-${side}`).click();
      else document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
      return (await seen).filter((one) => one !== null);
    },
    [side, act] as const,
  );

describeMotion('sheet', source, ({ open }) => {
  it.each(SIDES)('comes in from its own edge and leaves by the whole way it came: %s', async (side) => {
    const page = await open({ speed: 6 });
    const into = await way(page, side, 'open');
    expect(into.filter(({ out }) => out > 1 && out < 39).length).toBeGreaterThan(2);
    expect(into.at(-1)).toEqual({ out: 0, opacity: 1 });
    const away = await way(page, side, 'close');
    expect(away[0]).toEqual({ out: 0, opacity: 1 });
    // A popup leaves by half of its way. A sheet goes back over the edge it came from, 40px.
    expect(away.at(-1)!.out).toBeGreaterThan(30);
    expect(away.map(({ out }) => out)).toEqual(away.map(({ out }) => out).sort((a, b) => a - b));
  });

  // A spring that passes its place would pull the sheet off its edge and show the page behind it.
  it.each(SIDES)('never leaves its edge, at the level with the strongest spring: %s', async (side) => {
    const page = await open({ motion: 'expressive', speed: 6 });
    const seen = await way(page, side, 'open');
    expect(seen.length).toBeGreaterThan(4);
    expect(Math.min(...seen.map(({ out }) => out))).toBeGreaterThanOrEqual(0);
  });

  it.each([{ motion: 'reduced' }, { system: 'reduce' }] as const)('only fades with %o', async (options) => {
    const page = await open({ ...options, speed: 6 });
    const seen = await way(page, 'right', 'open');
    expect(new Set(seen.map(({ out }) => out))).toEqual(new Set([0]));
    expect(seen.filter(({ opacity }) => opacity > 0 && opacity < 1).length).toBeGreaterThan(2);
  });

  it('is there at once at level none', async () => {
    const page = await open({ motion: 'none' });
    const seen = await way(page, 'right', 'open');
    expect(new Set(seen.map(({ out }) => out))).toEqual(new Set([0]));
    expect(seen.filter(({ opacity }) => opacity > 0 && opacity < 1)).toEqual([]);
    expect(seen.at(-1)!.opacity).toBe(1);
  });

  it('dims the page once when a sheet opens from inside a sheet', async () => {
    const page = await open({ speed: 3 });
    await way(page, 'right', 'open');
    const shades = await page.evaluate(() => {
      const seen = probe.rest(() => ['shade-right', 'shade-over-right'].map((id) => (probe.at(id).checkVisibility() ? Number(getComputedStyle(probe.at(id)).opacity) : 0)));
      probe.at('more-right').click();
      return seen;
    });
    for (const shade of shades) expect(shade).toEqual([1, 0]);
  });

  // `brightness-90` is what the overlay of nova, `bg-black/10`, gives the page.
  it('gives a sheet the shade of the page while another one is open from inside it, and not that one', async () => {
    const page = await open({ speed: 3 });
    await way(page, 'right', 'open');
    const dark = (act: 'open' | 'close') =>
      page.evaluate(async (act) => {
        const read = (id: string) => Number(/brightness\(([\d.]+)\)/.exec(getComputedStyle(probe.at(id)).filter)?.[1] ?? 1);
        const seen = probe.rest(() => ['right', 'over-right'].map(read));
        if (act === 'open') probe.at('more-right').click();
        else document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }));
        return await seen;
      }, act);
    const into = await dark('open');
    expect([into[0], into.at(-1)]).toEqual([[1, 1], [0.9, 1]]);
    expect(into.some(([sheet]) => sheet! > 0.9 && sheet! < 1)).toBe(true);
    // The inner sheet is drawn over the shade, and at its own edge of the window.
    expect(await page.evaluate(() => [probe.box('over-right'), probe.box('right')].map(({ x, y }) => [x, y].join()))).toEqual(Array(2).fill(await page.evaluate(() => [probe.box('right').x, 0].join())));
    expect((await dark('close')).at(-1)).toEqual([1, 1]);
  });
});
