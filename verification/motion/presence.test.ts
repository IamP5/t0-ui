// `t0Presence` and `presenceList` with the real `motion-presence`: an element fades in, stays until
// its exit is over, and turns back when it returns. jsdom runs no transition, so the spec sees only
// the attributes.
import { expect, it } from 'vitest';

import { describeMotion } from './harness';
import type { App } from './pages/presence';

declare const app: App;

describeMotion('presence', 'presence', ({ open }) => {
  it('fades in and grows, and is there until its exit is over', async () => {
    const page = await open({ speed: 6 });
    const { enter, exit, exits } = await page.evaluate(async () => {
      const read = () => {
        const element = document.getElementById('note');
        return element && { opacity: Number(getComputedStyle(element).opacity), width: probe.box('note').width, inert: element.inert };
      };
      app.open.set(true);
      const enter = await probe.rest(read);
      app.open.set(false);
      const exit = await probe.rest(read);
      return { enter: enter.filter((one) => one !== null), exit, exits: app.exits };
    });

    expect(enter[0]!.opacity).toBeLessThan(0.3);
    expect(enter[0]!.width).toBeLessThan(160);
    expect(enter.at(-1)).toEqual({ opacity: 1, width: 160, inert: false });
    const opacities = enter.map((one) => one.opacity);
    expect(opacities).toEqual([...opacities].sort((a, b) => a - b));

    const leaving = exit.slice(1, -1);
    expect(leaving.length).toBeGreaterThan(2);
    expect(leaving.every((one) => one?.inert)).toBe(true);
    expect(leaving.at(-1)!.opacity).toBeLessThan(0.3);
    expect(exit.at(-1)).toBeNull();
    expect(exits).toBe(1);
  });

  it('turns an exit back from where it is, on the same element', async () => {
    const page = await open({ speed: 4 });
    const { before, after, same, exits } = await page.evaluate(async () => {
      const opacity = () => Number(getComputedStyle(probe.at('note')).opacity);
      app.open.set(true);
      await probe.drawn();
      await probe.rest(opacity);
      const element = probe.at('note');
      app.open.set(false);
      let before = 1;
      while (before > 0.7) {
        await probe.drawn();
        before = opacity();
      }
      app.open.set(true);
      return { before, after: await probe.rest(opacity), same: probe.at('note') === element, exits: app.exits };
    });
    expect(before).toBeGreaterThan(0);
    // It never falls to the first frame of an enter, and it ends where it was.
    expect(Math.min(...after)).toBeGreaterThan(before - 0.35);
    expect(after.at(-1)).toBe(1);
    expect(same).toBe(true);
    expect(exits).toBe(0);
  });

  it('comes and goes at once at level none', async () => {
    const page = await open({ motion: 'none' });
    const seen = await page.evaluate(async () => {
      app.open.set(true);
      await probe.drawn();
      const shown = { opacity: getComputedStyle(probe.at('note')).opacity, running: probe.at('note').getAnimations().length };
      app.open.set(false);
      await probe.drawn();
      return { shown, left: document.getElementById('note') !== null, exits: app.exits };
    });
    expect(seen).toEqual({ shown: { opacity: '1', running: 0 }, left: false, exits: 1 });
  });

  it.each(['reduced', 'system'] as const)('fades with no change of size under reduced motion: %s', async (how) => {
    const page = await open(how === 'system' ? { system: 'reduce', speed: 6 } : { motion: 'reduced', speed: 6 });
    const { widths, opacities } = await page.evaluate(async () => {
      app.open.set(true);
      await probe.drawn();
      const enter = await probe.rest(() => [Number(getComputedStyle(probe.at('note')).opacity), probe.box('note').width] as const);
      return { widths: [...new Set(enter.map(([, width]) => width))], opacities: enter.map(([opacity]) => opacity) };
    });
    expect(widths).toEqual([160]);
    expect(opacities.some((opacity) => opacity < 1)).toBe(true);
    expect(opacities.at(-1)).toBe(1);
  });

  it('does not play the enter of the rows a page opens with, and closes the gap a row leaves', async () => {
    const page = await open({ speed: 6 });
    const seen = await page.evaluate(async () => {
      const opened = probe.transitions('a');
      const height = () => document.getElementById('b')?.getBoundingClientRect().height ?? null;
      app.tasks.set([{ id: 'a' }, { id: 'c' }, { id: 'd' }]);
      await probe.drawn();
      const order = [...probe.at('list').children].map((row) => row.id);
      const heights = await probe.rest(height);
      return { opened, order, heights, left: [...probe.at('list').children].map((row) => row.id) };
    });
    expect(seen.opened).toEqual([]);
    expect(seen.order).toEqual(['a', 'b', 'c', 'd']);
    expect(seen.heights.some((height) => height !== null && height > 1 && height < 39)).toBe(true);
    expect(seen.heights.at(-1)).toBeNull();
    expect(seen.left).toEqual(['a', 'c', 'd']);
  });

  it('moves focus from a leaving row to the same control of the next one', async () => {
    const page = await open();
    const seen = await page.evaluate(async () => {
      probe.at('remove-b').focus();
      const focused: (string | undefined)[] = [];
      document.addEventListener('focusin', (event) => focused.push((event.target as Element).id));
      app.tasks.set([{ id: 'a' }, { id: 'c' }]);
      await probe.drawn();
      const during = document.activeElement?.id;
      await probe.rest(() => probe.at('list').children.length);
      return { focused, during, after: document.activeElement?.id };
    });
    expect(seen).toEqual({ focused: ['remove-c'], during: 'remove-c', after: 'remove-c' });
  });
});
