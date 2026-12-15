// `t0AutoSize` with the real `motion-morph`: the wrapper moves to the size of its new content, with
// and without `interpolate-size`. jsdom has no layout and no `Element.animate`.
import { expect, it } from 'vitest';

import { describeMotion } from './harness';
import type { App } from './pages/auto-size';

declare const app: App;

/** A browser that lacks `interpolate-size`, for the engine that has it. */
function withoutInterpolateSize() {
  const supports = CSS.supports.bind(CSS) as (...query: string[]) => boolean;
  CSS.supports = (...query: string[]) => query[0] !== 'interpolate-size' && supports(...query);
}

const sorted = (values: readonly number[]) => [...values].sort((a, b) => a - b);

describeMotion('auto-size', 'auto-size', ({ open, engine }) => {
  it.each([
    ['as the engine is', undefined],
    ['without interpolate-size', withoutInterpolateSize],
  ] as const)('moves to the size of its content, %s', async (_name, before) => {
    const page = await open({ speed: 6, ...(before && { before }) });
    const seen = await page.evaluate(async () => {
      await probe.wait(100);
      const [box, plain, own, step, wide] = [
        probe.rest(() => probe.box('box').height),
        probe.rest(() => probe.box('plain').height),
        probe.rest(() => probe.box('own').height),
        probe.rest(() => probe.box('step').height),
        probe.rest(() => probe.box('wide').width),
      ];
      app.size.set(200);
      return { box: await box, plain: await plain, own: await own, step: await step, wide: await wide, style: probe.at('box').style.height };
    });
    // The margins, the padding and the border of #box are in its height.
    expect([seen.box[0], seen.box.at(-1)]).toEqual([142, 242]);
    expect([seen.wide[0], seen.wide.at(-1)]).toEqual([100, 200]);
    for (const moved of [seen.box, seen.step, seen.wide]) {
      expect(moved.length).toBeGreaterThan(4);
      expect(moved).toEqual(sorted(moved));
    }
    expect(seen.own.length).toBeGreaterThan(4);
    // Without a class that gives the height a transition it jumps.
    expect(seen.plain).toEqual([100, 200]);
    expect(seen.style).toBe('');
  });

  it('turns back from where it is', async () => {
    const page = await open({ speed: 4 });
    const { reached, heights } = await page.evaluate(async () => {
      await probe.wait(100);
      const height = () => probe.box('box').height;
      app.size.set(300);
      let reached = height();
      while (reached < 200) {
        await probe.drawn();
        reached = height();
      }
      app.size.set(100);
      return { reached, heights: await probe.rest(height) };
    });
    expect(reached).toBeLessThan(342);
    expect(Math.abs(heights[1]! - reached)).toBeLessThan(40);
    expect(heights.at(-1)).toBe(142);
  });

  // The content of #held is as wide as the wrapper, so each frame of the motion is a new size of the
  // content. A browser reports a size that is written while it is reported and cannot be reported any
  // more as an error. A script reads it only as the event. `probe.frame` and `probe.rest` watch the size
  // of the root in each frame, and a size reported above the content hides the error, so these wait on
  // a timer once the content has changed.
  const loops = () => addEventListener('error', ({ message }) => message.includes('ResizeObserver loop') && document.body.setAttribute('data-loop', ''));

  it('gives up a motion that is less than half a pixel from its new end, and writes no size the browser cannot report', async () => {
    // At this speed the wrapper takes many frames for its first half pixel.
    const page = await open({ speed: 400, before: loops });
    const { reached, end, loop } = await page.evaluate(async () => {
      const read = () => probe.at('held').getBoundingClientRect().width;
      await probe.wait(100);
      app.held.set(200);
      let reached = read();
      while (reached === 100) {
        await probe.frame();
        reached = read();
      }
      app.held.set(100);
      await probe.wait(200);
      return { reached, end: read(), loop: document.body.hasAttribute('data-loop') };
    });
    expect(reached).toBeLessThan(100.5);
    expect(end).toBe(100);
    expect(loop).toBe(false);
  });

  it('gives up a motion when the speed goes to 0 on the way, and writes no size the browser cannot report', async () => {
    const page = await open({ speed: 4, before: loops });
    const { reached, end, loop } = await page.evaluate(async () => {
      const read = () => probe.at('held').getBoundingClientRect().width;
      await probe.wait(100);
      app.held.set(200);
      let reached = read();
      while (reached < 120) {
        await probe.frame();
        reached = read();
      }
      document.documentElement.style.setProperty('--motion-speed', '0');
      app.held.set(100);
      await probe.wait(200);
      return { reached, end: read(), loop: document.body.hasAttribute('data-loop') };
    });
    expect(reached).toBeLessThan(200);
    expect(end).toBe(100);
    expect(loop).toBe(false);
  });

  // ui-sdk waits for the animations that start in the frame in which a layer closes, and hides the layer
  // when the last of them ends. Here a script waits for the one of the wrapper and hides the wrapper.
  // An animation that ends inside the callback of the observer takes the size of the content away right
  // after it was reported.
  it('ends a motion it gives up with the next frame, when what waits for it can change the page', async () => {
    const page = await open({ speed: 4, before: loops });
    const { reached, hidden, loop } = await page.evaluate(async () => {
      const held = probe.at('held');
      const read = () => held.getBoundingClientRect().width;
      await probe.wait(100);
      app.held.set(200);
      let reached = read();
      while (reached < 120) {
        await probe.frame();
        reached = read();
      }
      const hide = () => held.style.setProperty('display', 'none');
      void held.getAnimations().find(({ id }) => id === 't0-auto-size')!.finished.then(hide, hide);
      app.held.set(150);
      await probe.wait(200);
      return { reached, hidden: getComputedStyle(held).display, loop: document.body.hasAttribute('data-loop') };
    });
    expect(reached).toBeLessThan(200);
    expect(hidden).toBe('none');
    expect(loop).toBe(false);
  });

  // Chromium lays out in units of 1/64px and gives the used width to three places. A motion that takes
  // over starts at the width the wrapper has, and one unit less is a width the content was not reported at.
  it('takes over at the width the wrapper has, to the unit of the layout', async () => {
    const page = await open({ speed: 4, before: loops });
    const { from, end, loop } = await page.evaluate(async () => {
      const held = probe.at('held');
      const used = () => getComputedStyle(held).width;
      await probe.wait(100);
      app.held.set(200);
      while (!held.getAnimations().some(({ id }) => id === 't0-auto-size')) await probe.frame();
      const motion = held.getAnimations().find(({ id }) => id === 't0-auto-size')!;
      // Holds the wrapper where three places are less than the width that was laid out, if the engine rounds.
      motion.pause();
      const whole = Number(motion.effect!.getComputedTiming().duration);
      const lost = (width: number) => Math.round(width * 64) / 64 - width > 0.0001;
      for (let share = 0.2; share < 0.8 && !lost(parseFloat(used())); share += 0.003) motion.currentTime = whole * share;
      const from = parseFloat(used());
      app.held.set(150);
      await probe.wait(200);
      while (held.getAnimations().length) await probe.frame();
      return { from, end: used(), loop: document.body.hasAttribute('data-loop') };
    });
    expect(from).toBeGreaterThan(100);
    expect(from).toBeLessThan(200);
    if (engine === 'chromium') expect(Math.round(from * 64) / 64).toBeGreaterThan(from);
    expect(end).toBe('150px');
    expect(loop).toBe(false);
  });

  it('follows a part inside that moves by itself', async () => {
    const page = await open({ speed: 6 });
    const pairs = await page.evaluate(async () => {
      await probe.wait(100);
      app.inner.set(300);
      return probe.rest(() => [probe.box('outer').height, probe.box('inner').height] as const);
    });
    expect(pairs.length).toBeGreaterThan(4);
    expect(Math.max(...pairs.map(([outer, inner]) => Math.abs(outer - inner)))).toBeLessThan(6);
    expect(pairs.at(-1)).toEqual([300, 300]);
  });

  it.each(['reduced', 'none'] as const)('has the new size at once: %s', async (motion) => {
    const page = await open({ motion });
    const heights = await page.evaluate(async () => {
      await probe.wait(100);
      app.size.set(200);
      return probe.rest(() => [probe.box('box').height, probe.box('own').height]);
    });
    // The transition of #own has a time that no token sets.
    expect(heights).toEqual([[142, 100], [242, 200]]);
  });
});
