// The floating button group with the real `motion-presence`: it comes in from its side and leaves the
// same way, a change of mind turns it back from where it is, and focus goes back to where it came
// from. jsdom has no layout and no transition.
import { expect, it } from 'vitest';

import { watch } from './hand';
import { buildPage, describeMotion } from './harness';
import type { App } from './pages/floating-button-group';

declare const app: App;

const source = () =>
  buildPage('floating-button-group', ['projects/registry/styles/ui-sdk-nova/ui/floating-button-group/floating-button-group.ts']);

/** The place, the opacity and whether it is there, of one bar. */
const read = (id: string) => {
  const element = probe.at(id);
  const { x, y } = probe.box(id);
  return { x, y, opacity: Number(getComputedStyle(element).opacity), shown: element.checkVisibility() };
};

describeMotion('floating button group', source, ({ open }) => {
  it.each([
    ['bottom', 'ltr', 'y', 1],
    ['top', 'ltr', 'y', -1],
    ['start', 'ltr', 'x', -1],
    ['end', 'ltr', 'x', 1],
    ['start', 'rtl', 'x', 1],
    ['end', 'rtl', 'x', -1],
  ] as const)('comes in from the %s, fades in, and leaves the same way: %s', async (side, dir, axis, sign) => {
    const page = await open({ dir, speed: 6 });
    const enter = (await watch(page, read, () => page.evaluate(() => app.open.set(true)), side)).filter((one) => one.shown);
    const exit = await watch(page, read, () => page.evaluate(() => app.open.set(false)), side);
    const rest = enter.at(-1)!;
    expect(rest.opacity).toBe(1);

    const way = enter.map((one) => (one[axis] - rest[axis]) * sign);
    expect(way[0]).toBeGreaterThan(2);
    expect(way.filter((each) => each > 0.5 && each < way[0]! - 0.5).length).toBeGreaterThan(1);
    expect(enter[0]!.opacity).toBeLessThan(0.3);
    const other = axis === 'x' ? 'y' : 'x';
    for (const one of [...enter, ...exit.filter(({ shown }) => shown)]) expect(Math.abs(one[other] - rest[other])).toBeLessThan(0.2);

    const leaving = exit.filter((one) => one.shown);
    expect(leaving.length).toBeGreaterThan(3);
    expect((leaving.at(-1)![axis] - rest[axis]) * sign).toBeGreaterThan(2);
    expect(leaving.at(-1)!.opacity).toBeLessThan(0.3);
    expect(exit.at(-1)!.shown).toBe(false);
  });

  it('turns back from where it is when it opens again on its way out', async () => {
    const page = await open({ speed: 6 });
    const seen = await page.evaluate(async () => {
      const opacity = () => Number(getComputedStyle(probe.at('bottom')).opacity);
      app.open.set(true);
      await probe.drawn();
      await probe.rest(opacity);
      app.open.set(false);
      while (opacity() > 0.7) await probe.drawn();
      const before = opacity();
      app.open.set(true);
      const after = await probe.rest(opacity);
      return { before, after, shown: !probe.at('bottom').hidden, inert: probe.at('bottom').inert };
    });
    expect(Math.min(...seen.after)).toBeGreaterThan(seen.before - 0.35);
    expect(seen.after.at(-1)).toBe(1);
    expect([seen.shown, seen.inert]).toEqual([true, false]);
  });

  it('ends as the last of two quick presses says', async () => {
    const page = await open({ speed: 3 });
    await page.focus('#toggle');
    const seen = await watch(
      page,
      read,
      async () => {
        await page.keyboard.press('Enter');
        await page.evaluate(() => probe.wait(100));
        await page.keyboard.press('Enter');
      },
      'bottom',
    );
    expect(seen.at(-1)!.shown).toBe(false);
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => probe.at('bottom').checkVisibility() && getComputedStyle(probe.at('bottom')).opacity === '1');
  });

  it('comes and goes at once at level none', async () => {
    const page = await open({ motion: 'none' });
    const seen = await page.evaluate(async () => {
      const look = () => {
        const { opacity } = getComputedStyle(probe.at('bottom'));
        return [probe.at('bottom').checkVisibility(), opacity, probe.at('bottom').getAnimations().length];
      };
      app.open.set(true);
      await probe.drawn();
      const shown = look();
      app.open.set(false);
      await probe.drawn();
      return [shown, look()[0]];
    });
    expect(seen).toEqual([[true, '1', 0], false]);
  });

  it.each(['reduced', 'system'] as const)('fades in its place under reduced motion: %s', async (how) => {
    const page = await open(how === 'system' ? { system: 'reduce', speed: 6 } : { motion: 'reduced', speed: 6 });
    const enter = (await watch(page, read, () => page.evaluate(() => app.open.set(true)), 'bottom')).filter((one) => one.shown);
    expect(new Set(enter.map(({ y }) => y)).size).toBe(1);
    expect(enter.filter(({ opacity }) => opacity > 0 && opacity < 1).length).toBeGreaterThan(2);
    expect(enter.at(-1)!.opacity).toBe(1);
  });

  it('stays in a place that is too narrow, keeps its text in one line, and scrolls to the button with focus', async () => {
    const page = await open();
    const look = () => {
      const { left, right } = probe.at('narrow').getBoundingClientRect();
      const last = probe.at('last-item').getBoundingClientRect();
      return { width: right - left, lines: probe.at('text').getClientRects().length, height: probe.box('text').height, last: last.right <= right && last.left >= left };
    };
    const rest = await page.evaluate(look);
    expect([rest.width, rest.last]).toEqual([240, false]);
    expect(rest.height).toBeLessThan(25);
    await page.focus('#first-item');
    await page.keyboard.press('End');
    await page.waitForFunction(() => document.activeElement?.id === 'last-item');
    await page.waitForFunction(() => probe.at('last-item').getBoundingClientRect().right <= probe.at('narrow').getBoundingClientRect().right);
  });

  it('is in its place on the first frame with `presenceEnter` off', async () => {
    const page = await open();
    const started = await page.evaluate(async () => {
      await probe.wait(300);
      return [probe.transitions('start-open'), getComputedStyle(probe.at('start-open')).opacity];
    });
    expect(started).toEqual([[], '1']);
  });

  it('gives focus back to the control it came from, while the bar is still on its way out', async () => {
    const page = await open();
    await page.focus('#toggle');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => getComputedStyle(probe.at('bottom')).opacity === '1');
    await page.evaluate(() => probe.at('close-bottom').focus());
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.activeElement?.id === 'toggle');
    await page.waitForFunction(() => probe.at('bottom').hidden);
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('toggle');
  });
});
