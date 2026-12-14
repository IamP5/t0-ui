// The `stagger` of a trace and the `pulse` of its icon, with the real motion utilities. jsdom runs
// no animation.
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';
import type { App } from './pages/trace';

declare const app: App;

const source = () => buildPage('trace', ['projects/registry/styles/ui-sdk-nova/ui/trace/trace.ts']);

describeMotion('trace stagger and pulse', source, ({ open }) => {
  it('brings the rows in one after the other when the panel opens, and again the next time', async () => {
    const page = await open({ speed: 4 });
    const seen = await page.evaluate(async () => {
      const ids = ['one', 'two', 'three'];
      const look = () => ids.map((id) => Number(getComputedStyle(probe.at(id)).opacity));
      const place = () => new DOMMatrix(getComputedStyle(probe.at('one')).transform).m42;
      const play = async () => {
        const frames = probe.rest(look);
        app.open.set(true);
        return frames;
      };
      const first = await play();
      app.open.set(false);
      await probe.wait(1500);
      const places = probe.rest(place);
      return { first, again: await play(), places: await places };
    });
    for (const frames of [seen.first, seen.again]) {
      expect(frames.at(-1)).toEqual([1, 1, 1]);
      expect(frames.some(([one, two, three]) => one! > two! && two! > three!)).toBe(true);
      expect(frames.filter((frame) => frame.some((opacity) => opacity > 0 && opacity < 1)).length).toBeGreaterThan(4);
    }
    expect(Math.max(...seen.places)).toBeGreaterThan(0);
    expect(seen.places.at(-1)).toBe(0);
  });

  it('brings in a new row and leaves the rows that are there', async () => {
    const page = await open({ speed: 6 });
    const seen = await page.evaluate(async () => {
      app.open.set(true);
      await probe.wait(2500);
      const look = () => ['one', 'three', 'four'].map((id) => document.getElementById(id)).map((row) => (row ? Number(getComputedStyle(row).opacity) : -1));
      // The time of the animation goes on while the row waits for its place, so the frames do too.
      const frames = probe.rest(() => [...look(), Number(document.getElementById('four')?.getAnimations()[0]?.currentTime ?? 0)]);
      app.rows.set(['one', 'two', 'three', 'four']);
      app.running.set('four');
      return frames;
    });
    expect(seen.every(([one, three]) => one === 1 && three === 1)).toBe(true);
    expect(seen.some(([, , four]) => four! > 0 && four! < 1)).toBe(true);
    expect(seen.at(-1)!.slice(0, 3)).toEqual([1, 1, 1]);
  });

  it('does not let a new row wait for the rows that are there, and gives it its place again when the panel opens', async () => {
    const page = await open({ speed: 3 });
    const seen = await page.evaluate(async () => {
      const delay = (id: string) => parseFloat(getComputedStyle(probe.at(id)).animationDelay);
      app.open.set(true);
      await probe.wait(2500);
      const before = delay('three');
      app.rows.set(['one', 'two', 'three', 'four', 'five']);
      await probe.drawn();
      const added = [delay('three'), delay('four'), delay('five')];
      await probe.wait(2000);
      app.open.set(false);
      await probe.wait(1500);
      app.open.set(true);
      await probe.drawn();
      return { before, added, again: ['one', 'two', 'three', 'four', 'five'].map(delay) };
    });
    // 30ms a place, three times as slow.
    expect(seen.before).toBeCloseTo(0.18);
    expect(seen.added[0]).toBeCloseTo(0.18);
    expect(seen.added[1]).toBe(0);
    expect(seen.added[2]).toBeCloseTo(0.09);
    seen.again.forEach((value, place) => expect(value).toBeCloseTo(place * 0.09));
  });

  it('opens with the rows at rest without `stagger`', async () => {
    const page = await open({ speed: 4 });
    const seen = await page.evaluate(async () => {
      app.stagger.set(false);
      await probe.wait(50);
      const frames = probe.rest(() => ['one', 'two', 'three'].map((id) => getComputedStyle(probe.at(id)).opacity).join());
      app.open.set(true);
      return frames;
    });
    expect(seen).toEqual(['1,1,1']);
  });

  it('pulses the icon of the running row alone, and stops when the row is done', async () => {
    const page = await open();
    const seen = await page.evaluate(async () => {
      app.open.set(true);
      await probe.wait(1000);
      const name = (id: string) => getComputedStyle(probe.at(`${id}-icon`)).animationName;
      const during = ['one', 'two', 'three'].map(name);
      app.running.set('');
      await probe.wait(50);
      const after = name('three');
      app.running.set('three');
      app.pulse.set(false);
      await probe.wait(50);
      return { during, after, off: name('three') };
    });
    expect(seen).toEqual({ during: ['none', 'none', 'motion-pulse'], after: 'none', off: 'none' });
  });

  it.each(['reduced', 'system'] as const)('fades the rows in together, with no move and no pulse: %s', async (motion) => {
    const page = await open({ ...(motion === 'system' ? { system: 'reduce' } : { motion }), speed: 4 });
    const seen = await page.evaluate(async () => {
      const ids = ['one', 'two', 'three'];
      const fades = probe.rest(() => ids.map((id) => Number(getComputedStyle(probe.at(id)).opacity)));
      const places = probe.rest(() => ids.map((id) => new DOMMatrix(getComputedStyle(probe.at(id)).transform).m42).join());
      const icon = probe.rest(() => getComputedStyle(probe.at('three-icon')).opacity);
      app.open.set(true);
      return { fades: await fades, places: await places, icon: await icon };
    });
    expect(seen.fades.some(([one]) => one! > 0 && one! < 1)).toBe(true);
    // WebKit reads its clock for each row, so two rows differ by a thousandth. A stagger is tenths.
    expect(Math.max(...seen.fades.map((row) => Math.max(...row) - Math.min(...row)))).toBeLessThan(0.02);
    expect(seen.places).toEqual(['0,0,0']);
    expect(seen.icon).toEqual(['1']);
  });

  it('shows everything at once at level none', async () => {
    const page = await open({ motion: 'none' });
    const seen = await page.evaluate(async () => {
      app.open.set(true);
      await probe.wait(50);
      return ['one', 'two', 'three', 'three-icon'].map((id) => getComputedStyle(probe.at(id)).opacity);
    });
    expect(seen).toEqual(['1', '1', '1', '1']);
  });
});
