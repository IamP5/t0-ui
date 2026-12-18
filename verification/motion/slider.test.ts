// The thumb, the range and the lit bars of the slider against each other, in pixels: together under a
// pointer, together on the way to a value that a key or the app sets, and at once where nothing moves.
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { STYLES } from '../../scripts/styles';
import { press, real } from './finger';
import { grab, watch } from './hand';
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

describeMotion('slider', () => buildPage('slider', [file('nova')]), ({ engine, open }) => {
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
    const page = await open({ speed: 6 });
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
    const page = await open({ dir, speed: 6 });
    await setup(page);
    await page.focus('#price-thumb-1 input');
    const all = await watch(page, () => globalThis.edges(), () => page.keyboard.press('End'));
    const places = all.map(({ thumbs, width }) => thumbs[1]! / width);
    expect(places.filter((place) => place > 0.62 && place < 0.98).length).toBeGreaterThan(2);
    expect(places.at(-1)).toBeCloseTo(1, 2);
    expect(Math.max(...places)).toBeLessThan(1.002);
    expect(Math.max(...all.map(gap))).toBeLessThan(1);
  });

  it('glides when the app sets both values', async () => {
    const page = await open({ speed: 6 });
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
    const page = await open({ speed: 6 });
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
    const page = await open({ speed: 6 });
    const gaps = await page.evaluate(async () => {
      const seen = probe.rest(() => {
        const thumb = probe.at('bass-thumb-0').getBoundingClientRect();
        return { place: thumb.top, gap: thumb.top + thumb.height / 2 - probe.at('bass-range').getBoundingClientRect().top };
      });
      app.bass.set(90);
      return seen;
    });
    expect(new Set(gaps.map(({ place }) => Math.round(place))).size).toBeGreaterThan(4);
    expect(Math.max(...gaps.map(({ gap }) => Math.abs(gap)))).toBeLessThan(1);
  });

  it('shows the bubble on keyboard focus and during a drag, over the thumb, with its value, and not on hover', async () => {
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
    expect(await opacity()).toBe(0);
    await page.mouse.down();
    // Away from the thumb, so only the drag keeps the bubble.
    await page.mouse.move(x + 60, y + 200);
    expect(await opacity()).toBe(1);
    expect(Math.abs((await apart('volume')).x)).toBeLessThan(0.6);
    // It stays a moment after the release, so the last value can be read, and then goes.
    await page.mouse.up();
    await page.waitForFunction(() => probe.at('volume-thumb-0').hasAttribute('data-linger'));
    expect(await page.evaluate(() => getComputedStyle(probe.at('volume-tooltip')).opacity)).toBe('1');
    await page.waitForFunction(() => getComputedStyle(probe.at('volume-tooltip')).opacity === '0' && !probe.at('volume-thumb-0').hasAttribute('data-linger'));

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

  /** How far the center of a thumb is from where its value is on the track, toward `max`, and where the range ends. */
  const off = (id: string) => {
    const track = probe.at(`${id}-track`).getBoundingClientRect();
    const rtl = document.documentElement.dir === 'rtl';
    const along = (x: number) => (rtl ? track.right - x : x - track.left);
    const thumb = probe.at(`${id}-thumb-0`).getBoundingClientRect();
    const range = probe.at(`${id}-range`).getBoundingClientRect();
    const center = along(thumb.left + thumb.width / 2);
    const value = Number(probe.at(`${id}-thumb-0`).querySelector('input')!.value);
    return { over: center - (value / 100) * track.width, center, end: Math.max(along(range.left), along(range.right)), width: track.width, value };
  };
  type Off = ReturnType<typeof off>;
  const offOf = (page: Page) => page.evaluate(`globalThis.off = ${off.toString()}`);
  const volume = () => (globalThis as unknown as { off: (id: string) => Off }).off('volume');

  it.each(['ltr', 'rtl'] as const)('stretches past an end under the pointer, never more than 9px, with the range, and springs back on release: %s', async (dir) => {
    const page = await open({ dir, speed: 3 });
    await offOf(page);
    await page.evaluate(async () => {
      app.volume.set(100);
      await probe.rest(() => probe.box('volume-thumb-0').x);
    });
    const hand = await grab(page, 'volume-thumb-0');
    await hand.move(dir === 'rtl' ? -90 : 90, 0, { ms: 400 });
    const held = await page.evaluate(volume);
    expect(held.value).toBe(100);
    expect(held.over).toBeGreaterThan(4);
    expect(held.over).toBeLessThan(9.01);
    expect(Math.abs(held.end - held.center)).toBeLessThan(1);
    // Further out it stretches less for each pixel.
    await hand.move(dir === 'rtl' ? -200 : 200, 0, { ms: 800 });
    const further = await page.evaluate(volume);
    expect(further.over - held.over).toBeGreaterThan(0);
    expect(further.over - held.over).toBeLessThan(held.over);
    await hand.wait(200);
    const back = await watch(page, volume, () => hand.release());
    expect(back.length).toBeGreaterThan(3);
    expect(Math.max(...back.map(({ over }) => over))).toBeLessThan(9.01);
    expect(Math.max(...back.map(({ end, center }) => Math.abs(end - center)))).toBeLessThan(1);
    expect(back.at(-1)!.over).toBeCloseTo(0, 1);
    expect(await page.evaluate(() => [app.volume(), probe.at('volume').hasAttribute('data-settling'), probe.at('volume-thumb-0').style.transform])).toEqual([100, false, '']);
  });

  it('stretches a vertical thumb up past its top, and springs back', async () => {
    const page = await open({ speed: 3 });
    await page.evaluate(async () => {
      app.bass.set(100);
      await probe.rest(() => probe.box('bass-thumb-0').y);
    });
    const top = () => {
      const [thumb, track] = [probe.box('bass-thumb-0'), probe.box('bass-track')];
      return track.y - (thumb.y + thumb.height / 2);
    };
    const hand = await grab(page, 'bass-thumb-0');
    await hand.move(0, -80, { ms: 400 });
    const held = await page.evaluate(`(${top.toString()})()`);
    expect(held).toBeGreaterThan(4);
    expect(held).toBeLessThan(9.01);
    await hand.wait(200);
    const back = await watch(page, top, () => hand.release());
    expect(back.at(-1)).toBeCloseTo(0, 0);
  });

  it.each(['ltr', 'rtl'] as const)('glides to a press on the track with the range, then follows the pointer with no lag: %s', async (dir) => {
    const page = await open({ dir, speed: 6 });
    await offOf(page);
    const track = await page.evaluate(() => probe.box('volume-track'));
    const y = track.y + track.height / 2;
    const x = (share: number) => track.x + track.width * (dir === 'rtl' ? 1 - share : share);
    const seen = await watch(page, volume, async () => {
      await page.mouse.move(x(0.8), y);
      await page.mouse.down();
    });
    const places = seen.map(({ center, width }) => center / width);
    expect(places[0]).toBeCloseTo(0.2, 2);
    // The value is there at once, and the thumb is on its way.
    expect(seen.at(1)!.value).toBe(80);
    expect(places.filter((place) => place > 0.3 && place < 0.7).length).toBeGreaterThan(2);
    expect(places.at(-1)).toBeCloseTo(0.8, 2);
    expect(Math.max(...seen.map(({ end, center }) => Math.abs(end - center)))).toBeLessThan(1);
    // Once there, it is under the pointer at once.
    for (const share of [0.6, 0.9]) {
      await page.mouse.move(x(share), y);
      const now = await page.evaluate(async () => {
        await probe.drawn();
        return (globalThis as unknown as { off: (id: string) => Off }).off('volume');
      });
      expect(Math.abs(now.center - share * now.width)).toBeLessThan(now.width / 200 + 0.6);
    }
    await page.mouse.up();
    expect(await page.evaluate(() => app.volume())).toBe(90);
  });

  it('turns to a second press halfway to the first, from where it is', async () => {
    const page = await open({ speed: 6 });
    await offOf(page);
    const track = await page.evaluate(() => probe.box('volume-track'));
    const y = track.y + track.height / 2;
    const seen = await watch(page, volume, async () => {
      await page.mouse.click(track.x + track.width * 0.8, y);
      await page.waitForFunction(() => {
        const thumb = probe.box('volume-thumb-0');
        const track = probe.box('volume-track');
        return (thumb.x + thumb.width / 2 - track.x) / track.width > 0.45;
      });
      await page.mouse.click(track.x + track.width * 0.1, y);
    });
    const places = seen.map(({ center, width }) => center / width);
    const turn = places.indexOf(Math.max(...places));
    expect(places[turn]).toBeGreaterThan(0.45);
    expect(places[turn]).toBeLessThan(0.8);
    // No jump to either press: each frame is close to the one before.
    expect(Math.max(...places.slice(1).map((place, at) => Math.abs(place - places[at]!)))).toBeLessThan(0.2);
    expect(places.at(-1)).toBeCloseTo(0.1, 2);
    expect(await page.evaluate(() => app.volume())).toBe(10);
  });

  it.each([
    ['End', 100],
    ['ArrowRight', 100],
    ['ArrowLeft', 0],
    ['Home', 0],
  ] as const)('nudges a thumb toward %s at its end, a few pixels, and back, with the value where it is', async (key, value) => {
    const page = await open({ speed: 3 });
    await offOf(page);
    await page.evaluate(async (value) => {
      app.volume.set(value);
      await probe.rest(() => probe.box('volume-thumb-0').x);
    }, value);
    await page.focus('#volume-thumb-0 input');
    const seen = await watch(page, volume, () => page.keyboard.press(key));
    const sign = value === 100 ? 1 : -1;
    const most = Math.max(...seen.map(({ over }) => sign * over));
    expect(most).toBeGreaterThan(2);
    expect(most).toBeLessThan(3.6);
    expect(Math.max(...seen.map(({ end, center }) => (value === 100 ? Math.abs(end - center) : 0)))).toBeLessThan(1);
    expect(seen.at(-1)!.over).toBeCloseTo(0, 1);
    expect(await page.evaluate(() => app.volume())).toBe(value);
  });

  it('does not nudge a thumb that a key moves', async () => {
    const page = await open({ speed: 3 });
    await offOf(page);
    await page.focus('#volume-thumb-0 input');
    const seen = await watch(page, () => probe.at('volume-thumb-0').style.transform, () => page.keyboard.press('ArrowRight'));
    expect(seen).toEqual(['']);
    expect(await page.evaluate(() => app.volume())).toBe(21);
  });

  it(`a finger that goes up on the track scrolls the page and leaves the value, and one that goes sideways moves it`, async () => {
    const page = await open({ viewport: { width: 400, height: 500 } });
    if (!real(engine, 'touch')) return;
    const finger = await press(page, engine, 'touch', 'volume-track');
    await finger.move(0, -160, 8);
    await finger.release();
    expect(await page.evaluate(() => [app.volume(), scrollY > 40])).toEqual([20, true]);
    expect(await page.evaluate(() => probe.at('volume').hasAttribute('data-dragging'))).toBe(false);

    const sideways = await press(page, engine, 'touch', 'volume-thumb-0');
    await sideways.move(60, 6, 6);
    expect(await page.evaluate(() => probe.at('volume').hasAttribute('data-dragging'))).toBe(true);
    await sideways.release();
    const scrolled = await page.evaluate(() => scrollY);
    expect(await page.evaluate(() => app.volume())).toBeGreaterThan(30);
    expect(await page.evaluate(() => scrollY)).toBe(scrolled);

    // A tap moves the thumb there.
    const track = await page.evaluate(() => probe.box('volume-track'));
    const tap = await press(page, engine, 'touch', { x: track.x + track.width * 0.9, y: track.y + track.height / 2 });
    await tap.release();
    expect(await page.evaluate(() => app.volume())).toBe(90);
  });

  it.each(['reduced', 'none'] as const)('neither stretches, glides to a press nor nudges: %s', async (motion) => {
    const page = await open({ motion });
    await offOf(page);
    const track = await page.evaluate(() => probe.box('volume-track'));
    const y = track.y + track.height / 2;
    const glide = await watch(page, volume, async () => {
      await page.mouse.move(track.x + track.width * 0.9, y);
      await page.mouse.down();
    });
    expect(glide.length).toBe(2);
    await page.mouse.move(track.x + track.width + 120, y);
    expect(await page.evaluate(async () => (await probe.drawn(), (globalThis as unknown as { off: (id: string) => Off }).off('volume').over))).toBeCloseTo(0, 1);
    await page.mouse.up();
    await page.focus('#volume-thumb-0 input');
    const nudge = await watch(page, volume, () => page.keyboard.press('End'));
    expect(Math.max(...nudge.map(({ over }) => Math.abs(over)))).toBeLessThan(0.1);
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
