// The chip group with the real `motion-morph` and `motion-swap`: a selected chip opens to make room
// for its mark, the mark is not readable while its end is cut off, and a chip that shows a mark in
// both states keeps its width. jsdom has no layout and no transition.
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';
import type { App } from './pages/chip-group';

declare const app: App;

const source = () => buildPage('chip-group', ['projects/registry/styles/ui-sdk-nova/ui/chip-group/chip-group.ts']);
const sorted = (values: readonly number[]) => [...values].sort((a, b) => a - b);

describeMotion('chip group', source, ({ open }) => {
  it('opens the chip for its mark and closes it again, and the next chip moves with it', async () => {
    const page = await open({ speed: 6 });
    const seen = await page.evaluate(async () => {
      const width = () => probe.box('chip').width;
      const gap = () => probe.box('after').x - probe.box('chip').x - width();
      await probe.wait(100);
      const widen = probe.rest(width);
      const gaps = probe.rest(gap);
      app.value.set(['chip']);
      const wider = await widen;
      const narrow = probe.rest(width);
      app.value.set([]);
      return { wider, narrower: await narrow, gaps: await gaps };
    });
    expect(seen.wider.length).toBeGreaterThan(4);
    expect(seen.wider).toEqual(sorted(seen.wider));
    // The 14px mark and the 6px before the text.
    expect(seen.wider.at(-1)! - seen.wider[0]!).toBeCloseTo(20);
    expect(seen.narrower.length).toBeGreaterThan(4);
    expect(seen.narrower).toEqual(sorted(seen.narrower).reverse());
    expect(seen.narrower.at(-1)).toBeCloseTo(seen.wider[0]!);
    for (const gap of seen.gaps) expect(Math.abs(gap - 8)).toBeLessThan(0.3);
  });

  it('opens the chip at least as fast as the mark fades in', async () => {
    const page = await open({ speed: 4 });
    const seen = await page.evaluate(async () => {
      await probe.wait(100);
      const seen = probe.rest(() => [probe.box('chip').width, Number(getComputedStyle(probe.at('mark')).opacity)] as const);
      app.value.set(['chip']);
      return seen;
    });
    const [from, to] = [seen[0]![0], seen.at(-1)![0]];
    const between = seen.filter(([, opacity]) => opacity > 0.05 && opacity < 1);
    expect(between.length).toBeGreaterThan(3);
    for (const [width, opacity] of between) expect((width - from) / (to - from)).toBeGreaterThan(opacity - 0.06);
  });

  it('keeps the width of a chip that shows a mark in both states, and fades one into the other', async () => {
    const page = await open({ speed: 6 });
    const seen = await page.evaluate(async () => {
      const opacity = (id: string) => Number(getComputedStyle(probe.at(id)).opacity);
      await probe.wait(100);
      const widths = probe.rest(() => [probe.box('both').width, opacity('idle')]);
      const both = probe.rest(() => [opacity('idle'), opacity('both-mark')]);
      app.value.set(['both']);
      const centers = ['idle', 'both-mark'].map((id) => probe.box(id).x + probe.box(id).width / 2);
      return { widths: (await widths).map(([width]) => width!), both: await both, apart: centers[0]! - centers[1]! };
    });
    expect(new Set(seen.widths).size).toBe(1);
    expect([seen.both[0], seen.both.at(-1)]).toEqual([[1, 0], [0, 1]]);
    expect(seen.both.some(([out, into]) => out! > 0 && out! < 1 && into! > 0 && into! < 1)).toBe(true);
    expect(Math.abs(seen.apart)).toBeLessThan(0.3);
  });

  it('keeps no room for a mark that is not there', async () => {
    const page = await open({ motion: 'none' });
    const seen = await page.evaluate(async () => {
      const spare = () => {
        const { paddingLeft, paddingRight, borderLeftWidth, borderRightWidth } = getComputedStyle(probe.at('bare'));
        const around = [paddingLeft, paddingRight, borderLeftWidth, borderRightWidth].map(parseFloat).reduce((sum, each) => sum + each, 0);
        return probe.at('bare').getBoundingClientRect().width - probe.at('bare-text').getBoundingClientRect().width - around;
      };
      const before = spare();
      app.value.set(['bare']);
      await probe.drawn();
      return [before, spare()];
    });
    for (const spare of seen) expect(Math.abs(spare)).toBeLessThan(0.1);
  });

  it.each(['reduced', 'system'] as const)('takes the new width at once and still fades: %s', async (motion) => {
    const page = await open({ ...(motion === 'system' ? { system: 'reduce' } : { motion }), speed: 6 });
    const seen = await page.evaluate(async () => {
      await probe.wait(100);
      const widths = probe.rest(() => probe.box('chip').width);
      const fades = probe.rest(() => Number(getComputedStyle(probe.at('mark')).opacity));
      app.value.set(['chip']);
      return { widths: await widths, fades: await fades };
    });
    expect(seen.widths).toHaveLength(2);
    expect(seen.fades.length).toBeGreaterThan(3);
  });

  it('changes at once at level none', async () => {
    const page = await open({ motion: 'none' });
    const seen = await page.evaluate(async () => {
      await probe.wait(100);
      const read = probe.rest(() => [probe.box('chip').width, Number(getComputedStyle(probe.at('mark')).opacity)]);
      app.value.set(['chip']);
      return read;
    });
    expect(seen).toHaveLength(2);
    expect(seen.map(([, opacity]) => opacity)).toEqual([0, 1]);
  });

  it('is open on its first frame when it is selected from the start', async () => {
    const page = await open();
    const started = await page.evaluate(async () => {
      await probe.wait(300);
      return [probe.transitions('start'), probe.at('start').querySelector('span')!.getBoundingClientRect().width > 12] as const;
    });
    expect(started).toEqual([[], true]);
  });

  it.each(['ltr', 'rtl'] as const)('puts the mark before the text, 6px from it: %s', async (dir) => {
    const page = await open({ dir, motion: 'none' });
    const space = await page.evaluate(async () => {
      app.value.set(['chip']);
      await probe.drawn();
      const [mark, text] = [probe.at('mark').getBoundingClientRect(), probe.at('text').getBoundingClientRect()];
      return document.dir === 'rtl' ? mark.left - text.right : text.left - mark.right;
    });
    expect(space).toBeCloseTo(6, 0);
  });
});
