// The thumb of the switch in pixels: how far it travels, how much a press stretches it, and that its
// resting edge and its track stay where they are.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';

/** The thumb inside its track: the room before it, the room after it and its width. */
const thumb = (page: Page, id: string) =>
  page.evaluate(
    async (id) =>
      (
        await probe.rest(() => {
          const [track, box] = [probe.at(id), probe.at(id).querySelector('[data-slot="switch-thumb"]')!].map((element) => element.getBoundingClientRect());
          const [left, right] = [box!.left - track!.left, track!.right - box!.right];
          const rtl = document.documentElement.dir === 'rtl';
          return { before: rtl ? right : left, after: rtl ? left : right, width: box!.width, track: track!.width };
        })
      ).at(-1)!,
    id,
  );
const hold = async (page: Page, id: string) => {
  await page.hover(`#${id}`);
  await page.mouse.down();
  return thumb(page, id);
};
// WebKit lays out in steps of a sixteenth to a quarter of a pixel, so the edge may be off by less than half of one.
const EDGE = 0.5;

describeMotion(
  'switch',
  () => buildPage('switch', ['projects/registry/styles/ui-sdk-nova/ui/switch/switch.ts']),
  ({ open }) => {
    it.each([
      ['ltr', 'off'],
      ['ltr', 'on'],
      ['ltr', 'small-off'],
      ['ltr', 'small-on'],
      ['rtl', 'off'],
      ['rtl', 'on'],
    ] as const)('stretches by about a quarter while pressed, away from the side it is on: %s %s', async (dir, id) => {
      const page = await open({ dir });
      const rest = await thumb(page, id);
      const pressed = await hold(page, id);
      expect(pressed.width / rest.width).toBeGreaterThan(1.15);
      expect(pressed.width / rest.width).toBeLessThan(1.3);
      const near = id.endsWith('off') ? 'before' : 'after';
      expect(Math.abs(pressed[near] - rest[near])).toBeLessThan(EDGE);
      expect(pressed.track).toBe(rest.track);
      await page.mouse.up();
      const after = await thumb(page, id);
      expect(Math.abs(after.width - rest.width)).toBeLessThan(0.1);
      expect(Math.abs(after[near === 'before' ? 'after' : 'before'] - rest[near])).toBeLessThan(0.1);
    });

    it.each(['default', 'expressive'] as const)('travels to the other end and stays inside the track: %s', async (motion) => {
      const page = await open({ motion, speed: 3 });
      await hold(page, 'off');
      const seen = page.evaluate(() => {
        const read = () => {
          const [track, box] = [probe.at('off'), probe.at('off').querySelector('[data-slot="switch-thumb"]')!].map((element) => element.getBoundingClientRect());
          return [box!.left - track!.left, track!.right - box!.right] as const;
        };
        return new Promise<(readonly [number, number])[]>((done) => probe.at('off').addEventListener('click', () => void probe.rest(read).then(done), { once: true }));
      });
      await page.mouse.up();
      const places = await seen;
      expect(places.filter(([before, after]) => before > 2 && after > 2).length).toBeGreaterThan(2);
      expect(Math.min(...places.flat())).toBeGreaterThan(0);
    });

    it.each(['read-only', 'disabled'])('does not stretch a switch that takes no press: %s', async (id) => {
      const page = await open();
      const rest = await thumb(page, id);
      expect(await hold(page, id)).toEqual(rest);
      await page.mouse.up();
    });

    it.each(['none', 'reduced', 'system'] as const)('is at the other end at once and does not stretch: %s', async (motion) => {
      const page = await open(motion === 'system' ? { system: 'reduce' } : { motion });
      const rest = await thumb(page, 'off');
      expect(await hold(page, 'off')).toEqual(rest);
      const places = await page.evaluate(async () => {
        const left = () => probe.at('on').querySelector('[data-slot="switch-thumb"]')!.getBoundingClientRect().left;
        const from = left();
        const seen = probe.rest(left);
        probe.at('on').click();
        const all = await seen;
        return { from, to: all.at(-1)!, all };
      });
      expect(places.to).toBeLessThan(places.from - 5);
      expect(places.all.every((left) => Math.abs(left - places.from) < 0.1 || Math.abs(left - places.to) < 0.1)).toBe(true);
    });
  },
);
