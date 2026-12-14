// The mark of the checkbox while it comes and goes: how much of it is drawn, its size and its opacity.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';
import type { App } from './pages/checkbox';

declare const app: App;

/** Every frame of the mark of `id` from a click until it is at rest. */
const click = (page: Page, id: string) =>
  page.evaluate((id) => {
    const mark = probe.at(id).querySelector<HTMLElement>('[data-slot="checkbox-indicator"]')!;
    const seen = probe.rest(() => {
      const { opacity, scale, transform, visibility, display } = getComputedStyle(mark);
      const box = probe.at(id).getBoundingClientRect();
      const icon = mark.firstElementChild!.getBoundingClientRect();
      return {
        shown: display !== 'none' && visibility !== 'hidden' && !mark.hidden,
        opacity: Number(opacity),
        look: `${transform} ${scale}`,
        clip: getComputedStyle(mark.firstElementChild!).clipPath,
        icon: mark.firstElementChild!.matches('.lucide-minus') ? 'dash' : 'check',
        off: Math.max(Math.abs(icon.x + icon.width / 2 - box.x - box.width / 2), Math.abs(icon.y + icon.height / 2 - box.y - box.height / 2)),
        width: icon.width,
      };
    });
    probe.at(id).click();
    return seen;
  }, id);
/** The share of the mark that is cut off at its end, in percent. */
const cut = (clip: string, dir: 'ltr' | 'rtl') => {
  const sides = /inset\(([^)]*)\)/.exec(clip)?.[1]!.split(' ') ?? ['0'];
  const [, right = sides[0]!, , left = right] = sides;
  return Number.parseFloat(dir === 'ltr' ? right : left);
};

describeMotion(
  'checkbox',
  () => buildPage('checkbox', ['projects/registry/styles/ui-sdk-nova/ui/checkbox/checkbox.ts']),
  ({ open }) => {
    it.each(['ltr', 'rtl'] as const)('draws the check from its start side and lets it grow, around the middle of the box: %s', async (dir) => {
      const page = await open({ dir, speed: 6 });
      const seen = await click(page, 'off');
      expect(await page.evaluate(() => app.off())).toBe(true);
      const cuts = seen.filter((frame) => frame.shown).map((frame) => cut(frame.clip, dir));
      expect(Math.max(...cuts)).toBeGreaterThan(50);
      expect(cuts.at(-1)).toBeLessThan(0.1);
      expect(cuts.filter((share) => share > 5 && share < 95).length).toBeGreaterThan(2);
      const widths = seen.filter((frame) => frame.shown).map((frame) => frame.width);
      expect(widths[0]).toBeLessThan(widths.at(-1)! - 0.2);
      expect(Math.max(...seen.filter((frame) => frame.shown).map((frame) => frame.off))).toBeLessThan(0.1);
      expect(seen.at(-1)!.opacity).toBe(1);
    });

    it.each([
      ['on', 'check'],
      ['off', 'check'],
    ] as const)('fades the mark it had when it is unchecked, whole: %s', async (id, icon) => {
      const page = await open({ speed: 6 });
      if (id === 'off') await click(page, id);
      const seen = await click(page, id);
      const leaving = seen.filter((frame) => frame.shown);
      expect(leaving.filter((frame) => frame.opacity > 0.05 && frame.opacity < 0.95).length).toBeGreaterThan(1);
      expect(new Set(leaving.map((frame) => frame.icon))).toEqual(new Set([icon]));
      expect(Math.max(...leaving.map((frame) => cut(frame.clip, 'ltr')))).toBeLessThan(0.1);
      expect(seen.at(-1)!.shown).toBe(false);
    });

    it('keeps the dash while a mixed box is cleared', async () => {
      const page = await open({ speed: 6 });
      const icons = await page.evaluate(async () => {
        const mark = probe.at('all').querySelector<HTMLElement>('[data-slot="checkbox-indicator"]')!;
        const seen = probe.rest(() => [mark.hidden, getComputedStyle(mark).opacity, mark.querySelector('.lucide-minus') !== null] as const);
        app.all.set(false);
        return (await seen).filter(([hidden]) => !hidden);
      });
      expect(icons.length).toBeGreaterThan(2);
      expect(icons.every(([, , dash]) => dash)).toBe(true);
    });

    it('does not draw the mark of a box that is checked when the page loads', async () => {
      const page = await open({ speed: 8 });
      const look = await page.evaluate(() =>
        ['on', 'all'].map((id) => {
          const mark = probe.at(id).querySelector('[data-slot="checkbox-indicator"]')!;
          return [getComputedStyle(mark).opacity, mark.getAnimations({ subtree: true }).length];
        }),
      );
      expect(look).toEqual([
        ['1', 0],
        ['1', 0],
      ]);
    });

    it.each(['none', 'reduced', 'system'] as const)('does not draw or grow the mark: %s', async (motion) => {
      const page = await open(motion === 'system' ? { system: 'reduce' } : { motion });
      // ui-sdk draws the first frame from the starting style, where the mark is clear.
      const seen = (await click(page, 'off')).filter((frame) => frame.shown && frame.opacity > 0);
      expect(seen.length).toBeGreaterThan(0);
      expect(Math.max(...seen.map((frame) => cut(frame.clip, 'ltr')))).toBeLessThan(0.1);
      expect(new Set(seen.map((frame) => frame.width)).size).toBe(1);
      if (motion === 'none') expect(seen.every((frame) => frame.opacity === 1)).toBe(true);
    });
  },
);
