// The countdown with the real clock and the real digits: it rolls each second, keeps its width while
// it does, and ends once. jsdom has no layout, no transition and no text to measure.
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';
import type { App } from './pages/countdown';

declare const app: App;

const source = () =>
  buildPage('countdown', ['projects/registry/styles/ui-sdk-nova/ui/countdown/countdown.ts', 'projects/registry/styles/ui-sdk-nova/ui/animated-counter/animated-counter.ts']);
/** Puts `rolls()` on the page: how many digits of the seconds move now. And `seconds()`, what a screen reader has. */
function readers() {
  Object.assign(globalThis, {
    rolls: () => [...document.querySelectorAll('#seconds .motion-roll')].filter((wheel) => wheel.getAnimations().length > 0).length,
    seconds: () => Number(document.querySelector('#seconds .sr-only')!.textContent),
  });
}
declare const rolls: () => number;
declare const seconds: () => number;

describeMotion('countdown', source, ({ open }) => {
  it('rolls the seconds as the clock goes, and keeps its box', async () => {
    const page = await open({ before: readers });
    const seen = await page.evaluate(async () => {
      const box = JSON.stringify(probe.box('countdown'));
      const first = seconds();
      let moved = false;
      let steady = true;
      while (seconds() > first - 2) {
        await probe.frame();
        moved ||= rolls() > 0;
        steady &&= JSON.stringify(probe.box('countdown')) === box;
      }
      return { moved, steady };
    });
    expect(seen).toEqual({ moved: true, steady: true });
  });

  it.each(['reduced', 'none', 'system'] as const)('changes the digits with no roll: %s', async (motion) => {
    const page = await open({ before: readers, ...(motion === 'system' ? { system: 'reduce' } : { motion }) });
    const moved = await page.evaluate(async () => {
      const first = seconds();
      let moved = false;
      while (seconds() === first) {
        await probe.frame();
        moved ||= [...document.querySelectorAll('#seconds .motion-roll')].some((wheel) => wheel.getAnimations().some((animation) => 'transitionProperty' in animation && animation.transitionProperty === 'translate'));
      }
      return moved;
    });
    expect(moved).toBe(false);
  });

  it('ends at 0, once', async () => {
    const page = await open({ before: readers });
    await page.evaluate(() => app.to.set(Date.now() + 1200));
    await page.waitForFunction(() => app.done() > 0);
    expect(await page.evaluate(() => [seconds(), probe.at('countdown').dataset['complete']])).toEqual([0, '']);
    await page.evaluate(() => probe.wait(1200));
    expect(await page.evaluate(() => app.done())).toBe(1);
  });

  it('takes the same room with dashes as with numbers', async () => {
    const page = await open({ before: readers });
    const heights = await page.evaluate(() => [probe.box('countdown').height, probe.box('dashes').height]);
    expect(heights[1]).toBe(heights[0]);
  });

  it('keeps every number in its place when "seconds" turns into "second", and the name clear of a digit that rolls', async () => {
    const page = await open({ motion: 'none' });
    const [many, one] = await page.evaluate(async () => {
      const names = () => [...probe.at('one').querySelectorAll('[data-slot="countdown-label"]')].map((label) => label.textContent!.trim());
      const read = async (seconds: number) => {
        app.one.set(Date.now() + seconds * 1000 - 100);
        await probe.drawn();
        return { names: names(), places: [...probe.at('one').children].map((segment) => Math.round(segment.getBoundingClientRect().x * 100) / 100), width: probe.box('one').width };
      };
      return [await read(125), await read(61)] as const;
    });
    expect([many.names, one.names]).toEqual([['minutes', 'seconds'], ['minute', 'second']]);
    expect([one.places, one.width]).toEqual([many.places, many.width]);
    const gap = await page.evaluate(() => {
      const [window, label] = ['.motion-roll', '[data-slot="countdown-label"]'].map((part) => document.querySelector(`#seconds ${part}`)!);
      return label!.getBoundingClientRect().top - window!.parentElement!.getBoundingClientRect().bottom;
    });
    expect(gap).toBeGreaterThanOrEqual(0);
  });
});
