// The thumb, the range and the lit bars of the slider against each other, in pixels: together under a
// pointer, together on the way to a value that a key or the app sets, and at once where nothing moves.
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { STYLES } from '../../scripts/styles';
import { buildPage, describeMotion } from './harness';
import type { App } from './pages/slider';

declare const app: App;

const file = (style: string) => `projects/registry/styles/ui-sdk-${style}/ui/slider/slider.ts`;

/** Where the parts of the price range end, from the start of its track. `lit` is the edge of the clip of the lit bars. */
const edges = () => {
  const track = probe.at('price-track').getBoundingClientRect();
  const rtl = document.documentElement.dir === 'rtl';
  const along = (x: number) => (rtl ? track.right - x : x - track.left);
  const center = (id: string) => {
    const box = probe.at(id).getBoundingClientRect();
    return along(box.left + box.width / 2);
  };
  const range = probe.at('price-range').getBoundingClientRect();
  const lit = probe.at('lit').getBoundingClientRect();
  // `inset(0 right 0 left)`: the two sides in percent or in px, also in the middle of a transition.
  const inset = /inset\((.*)\)/.exec(getComputedStyle(probe.at('lit')).clipPath)![1]!;
  const sides = inset
    .replaceAll(/calc\(([^()]*)\)/g, (_, sum: string) => {
      const [, percent, sign, px] = /([-\d.]+)% ([+-]) ([-\d.]+)px/.exec(sum)!;
      return `${(Number(percent) / 100) * lit.width + (sign === '-' ? -1 : 1) * Number(px)}px`;
    })
    .split(' ');
  const px = (side = '0') => (side.endsWith('%') ? (parseFloat(side) / 100) * lit.width : parseFloat(side));
  const [left, right] = [lit.left + px(sides[3] ?? sides[1]), lit.right - px(sides[1])];
  const pair = (one: number, other: number) => [along(one), along(other)].sort((a, b) => a - b);
  return { thumbs: [center('price-thumb-0'), center('price-thumb-1')], range: pair(range.left, range.right), lit: pair(left, right), width: track.width };
};
type Edges = ReturnType<typeof edges>;
const setup = (page: Page) => page.evaluate(`globalThis.edges = ${edges.toString()}`);
declare global {
  // eslint-disable-next-line no-var
  var edges: () => Edges;
}

/** The largest distance between a thumb and the end of the range, or of the lit bars, that belongs to it. */
const gap = ({ thumbs, range, lit }: Edges) => Math.max(...thumbs.flatMap((thumb, at) => [Math.abs(thumb - range[at]!), Math.abs(thumb - lit[at]!)]));

const at = (page: Page, id: string) =>
  page.evaluate((id) => {
    const box = probe.at(id).getBoundingClientRect();
    return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  }, id);

describeMotion('slider', () => buildPage('slider', [file('nova')]), ({ open }) => {
  it.each(['ltr', 'rtl'] as const)('draws the range and the lit bars between the thumbs, and nothing glides there at load: %s', async (dir) => {
    const page = await open({ dir });
    await setup(page);
    const seen = await page.evaluate(() => globalThis.edges());
    expect(seen.thumbs[0]! / seen.width).toBeCloseTo(0.2, 2);
    expect(seen.thumbs[1]! / seen.width).toBeCloseTo(0.6, 2);
    expect(gap(seen)).toBeLessThan(0.6);
    expect(await page.evaluate(() => ['price-thumb-0', 'price-range', 'lit'].flatMap((id) => probe.transitions(id)))).toEqual([]);
  });

  // A form writes the first value after the first render.
  it('is at the value of a form at load with no glide, and glides to the next one', async () => {
    const page = await open({ speed: 3 });
    const place = () => Math.round(((probe.box('model-thumb-0').x + probe.box('model-thumb-0').width / 2 - probe.box('model-track').x) / probe.box('model-track').width) * 100);
    await page.evaluate(() => probe.drawn());
    expect(await page.evaluate(`(${place.toString()})()`)).toBe(70);
    expect(await page.evaluate(() => probe.transitions('model-thumb-0'))).toEqual([]);
    const seen = await page.evaluate(() => {
      const seen = probe.rest(() => probe.box('model-thumb-0').x);
      app.model.set(20);
      return seen;
    });
    expect(seen.length).toBeGreaterThan(4);
  });

  it.each(['ltr', 'rtl'] as const)('glides to the end a key goes to, with the thumb, the range and the bars together: %s', async (dir) => {
    const page = await open({ dir, speed: 3 });
    await setup(page);
    await page.focus('#price-thumb-1 input');
    const seen = page.evaluate(
      () => new Promise<Edges[]>((done) => document.addEventListener('keydown', () => void probe.rest(() => globalThis.edges()).then(done), { once: true, capture: true })),
    );
    await page.keyboard.press('End');
    const all = await seen;
    const places = all.map(({ thumbs, width }) => thumbs[1]! / width);
    expect(places.filter((place) => place > 0.62 && place < 0.98).length).toBeGreaterThan(2);
    expect(places.at(-1)).toBeCloseTo(1, 2);
    expect(Math.max(...places)).toBeLessThan(1.002);
    expect(Math.max(...all.map(gap))).toBeLessThan(1);
  });

  it('glides when the app sets both values', async () => {
    const page = await open({ speed: 3 });
    await setup(page);
    const all = await page.evaluate(() => {
      const seen = probe.rest(() => globalThis.edges());
      app.price.set([50, 90]);
      return seen;
    });
    expect(all.length).toBeGreaterThan(4);
    expect(all.at(-1)!.thumbs.map((thumb) => Math.round((thumb / all[0]!.width) * 100))).toEqual([50, 90]);
    expect(Math.max(...all.map(gap))).toBeLessThan(1);
  });

  it('is under the pointer at once during a drag, and the thumb grows by a tenth and goes back', async () => {
    const page = await open({ speed: 3 });
    await setup(page);
    const { x, y } = await at(page, 'price-thumb-1');
    const width = await page.evaluate(() => probe.at('price-thumb-1').offsetWidth);
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.evaluate(() => probe.rest(() => probe.box('price-thumb-1').width));
    expect((await page.evaluate(() => probe.box('price-thumb-1').width)) / width).toBeCloseTo(1.1, 1);
    await page.evaluate(() => ['price-thumb-1', 'price-range', 'lit'].map((id) => probe.transitions(id)));
    for (const by of [-20, 35, -60]) {
      await page.mouse.move(x + by, y);
      const seen = await page.evaluate(async () => {
        await probe.drawn();
        return globalThis.edges();
      });
      // A step is 1 percent of the track, so the thumb is within half of one.
      expect(Math.abs(seen.thumbs[1]! - (0.6 * seen.width + by))).toBeLessThan(seen.width / 200 + 0.6);
      expect(gap(seen)).toBeLessThan(0.6);
    }
    expect(await page.evaluate(() => ['price-range', 'lit', 'price-thumb-1'].flatMap((id) => probe.transitions(id)))).toEqual([]);
    await page.mouse.up();
    await page.evaluate(() => probe.rest(() => probe.box('price-thumb-1').width));
    expect(await page.evaluate(() => getComputedStyle(probe.at('price-thumb-1')).scale)).toMatch(/^(1|none)$/);
  });

  it('moves the nearest thumb to a press on the bars, and goes on as a drag', async () => {
    const page = await open();
    const box = await page.evaluate(() => probe.box('chart'));
    await page.mouse.move(box.x + box.width * 0.3, box.y + 10);
    await page.mouse.down();
    expect(await page.evaluate(() => app.price())).toEqual([30, 60]);
    await page.mouse.move(box.x + box.width * 0.4, box.y + 10);
    await page.mouse.up();
    expect(await page.evaluate(() => app.price())).toEqual([40, 60]);
    expect(await page.evaluate(() => document.activeElement?.getAttribute('aria-label'))).toBe('Low');
    // The track takes a press as before.
    const track = await page.evaluate(() => probe.box('price-track'));
    await page.mouse.click(track.x + track.width * 0.8, track.y + track.height / 2);
    expect(await page.evaluate(() => app.price())).toEqual([40, 80]);
  });

  it('keeps an edge aligned thumb inside its track on the way', async () => {
    const page = await open({ speed: 3 });
    const over = await page.evaluate(async () => {
      const track = probe.at('edge-track').getBoundingClientRect();
      const seen = probe.rest(() => probe.at('edge-thumb-0').getBoundingClientRect().right - track.right);
      app.edge.set(100);
      return seen;
    });
    expect(over.length).toBeGreaterThan(4);
    expect(Math.max(...over)).toBeLessThan(0.2);
    expect(over.at(-1)).toBeCloseTo(0, 0);
  });

  it('moves a vertical thumb and its range together', async () => {
    const page = await open({ speed: 3 });
    const gaps = await page.evaluate(async () => {
      const read = () => {
        const thumb = probe.at('bass-thumb-0').getBoundingClientRect();
        return thumb.top + thumb.height / 2 - probe.at('bass-range').getBoundingClientRect().top;
      };
      const seen: number[] = [];
      const done = probe.rest(() => (seen.push(read()), probe.box('bass-thumb-0').y));
      app.bass.set(90);
      return { seen: (await done, seen), places: await done };
    });
    expect(gaps.places.length).toBeGreaterThan(4);
    expect(Math.max(...gaps.seen.map(Math.abs))).toBeLessThan(1);
  });

  it('shows the bubble on keyboard focus, on hover and during a drag, over the thumb, with its value', async () => {
    const page = await open({ speed: 3 });
    const opacity = (id = 'volume-tooltip') => page.evaluate(async (id) => Number((await probe.rest(() => getComputedStyle(probe.at(id)).opacity)).at(-1)), id);
    const apart = (id: string) => page.evaluate((id) => {
      const [thumb, bubble] = [probe.box(`${id}-thumb-0`), probe.box(`${id}-tooltip`)];
      return { x: bubble.x + bubble.width / 2 - thumb.x - thumb.width / 2, above: thumb.y - bubble.y - bubble.height, y: bubble.y + bubble.height / 2 - thumb.y - thumb.height / 2, after: bubble.x - thumb.x - thumb.width };
    }, id);
    expect(await opacity()).toBe(0);
    await page.focus('#volume-thumb-0 input');
    await page.keyboard.press('ArrowRight');
    expect(await opacity()).toBe(1);
    expect(await page.evaluate(() => probe.at('volume-tooltip').textContent?.trim())).toBe('21%');
    expect(Math.abs((await apart('volume')).x)).toBeLessThan(0.6);
    expect((await apart('volume')).above).toBeGreaterThan(4);

    await page.evaluate(() => (document.activeElement as HTMLElement).blur());
    expect(await opacity()).toBe(0);
    const { x, y } = await at(page, 'volume-thumb-0');
    await page.mouse.move(x, y);
    expect(await opacity()).toBe(1);
    await page.mouse.down();
    // Away from the thumb, so only the drag keeps the bubble.
    await page.mouse.move(x + 60, y + 200);
    expect(await opacity()).toBe(1);
    expect(Math.abs((await apart('volume')).x)).toBeLessThan(0.6);
    await page.mouse.up();

    await page.focus('#bass-thumb-0 input');
    await page.keyboard.press('ArrowUp');
    expect(await opacity('bass-tooltip')).toBe(1);
    expect(Math.abs((await apart('bass')).y)).toBeLessThan(0.6);
    expect((await apart('bass')).after).toBeGreaterThan(4);
  });

  it.each(['ltr', 'rtl'] as const)('keeps the bubble over the track at both ends, and at its size during a drag: %s', async (dir) => {
    const page = await open({ dir });
    const over = () =>
      page.evaluate(async () => {
        await probe.rest(() => probe.box('volume-tooltip').x);
        const [track, bubble] = ['volume-track', 'volume-tooltip'].map((id) => probe.at(id).getBoundingClientRect());
        return { before: track!.left - bubble!.left, after: bubble!.right - track!.right, width: bubble!.width };
      });
    for (const value of [0, 100]) {
      await page.evaluate((value) => app.volume.set(value), value);
      const { before, after, width } = await over();
      expect([Math.max(before, after), value]).toEqual([expect.closeTo(4, 0), value]);
      const { x, y } = await at(page, 'volume-thumb-0');
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x, y + 5);
      const held = await over();
      expect(await page.evaluate(() => probe.at('volume-thumb-0').hasAttribute('data-dragging'))).toBe(true);
      expect(held.width).toBeCloseTo(width, 1);
      expect(Math.max(held.before, held.after)).toBeCloseTo(4, 0);
      await page.mouse.up();
    }
  });

  it.each(['reduced', 'none', 'system'] as const)('jumps to the value, and the thumb does not grow: %s', async (motion) => {
    const page = await open(motion === 'system' ? { system: 'reduce' } : { motion });
    const ends = await page.evaluate(async () => {
      const seen = probe.rest(() => [probe.box('volume-thumb-0').x, probe.box('volume-range').width, getComputedStyle(probe.at('lit')).clipPath]);
      app.volume.set(90);
      app.price.set([10, 30]);
      return (await seen).length;
    });
    expect(ends).toBe(2);
    const { x, y } = await at(page, 'volume-thumb-0');
    await page.mouse.move(x, y);
    await page.mouse.down();
    expect(await page.evaluate(async () => (await probe.rest(() => getComputedStyle(probe.at('volume-thumb-0')).scale)).at(-1))).toMatch(/^(1|none)$/);
    expect(await page.evaluate(() => probe.at('volume-thumb-0').hasAttribute('data-dragging'))).toBe(true);
  });
});

// rhea's rule of the thumb has a duration of its own, so each style is drawn.
for (const style of STYLES) {
  const source = async () => {
    const tree = readFileSync(join(resolve(import.meta.dirname, '../..'), file(style)), 'utf8');
    const thumb = /thumbClasses =\s*'([^']+)'/.exec(tree)![1]!;
    const built = await buildPage('slider', [file(style)]);
    return { ...built, js: '', css: built.css, thumb };
  };
  let thumb = '';
  describeMotion(`slider thumb of ${style}`, async () => {
    const built = await source();
    thumb = built.thumb;
    return built;
  }, ({ open }) => {
    it('has the two timings of the thumb, whatever its rule writes', async () => {
      const page = await open({ html: `<div style="--slider-glide: 1234ms"><div id="thumb" class="${thumb}"></div></div>` });
      expect(await page.evaluate(() => getComputedStyle(probe.at('thumb')).transitionDuration)).toBe('1.234s, 0.15s');
      expect(await page.evaluate(() => getComputedStyle(probe.at('thumb')).transitionProperty)).toBe('inset, box-shadow, translate, scale');
    });
  });
}
