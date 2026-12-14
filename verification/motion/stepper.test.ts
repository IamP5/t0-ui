// The stepper with the real `motion-morph`, `motion-swap` and `motion-slide`: the line of a step that
// is complete grows along its separator, the number gives way to the check, and the new content comes
// in from the side of the move while the height follows it. jsdom has no layout and no transition.
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';
import type { App } from './pages/stepper';

declare const app: App;

const source = () => buildPage('stepper', ['stepper', 'button'].map((name) => `projects/registry/styles/ui-sdk-nova/ui/${name}/${name}.ts`));
const sorted = (values: readonly number[]) => [...values].sort((a, b) => a - b);

describeMotion('stepper', source, ({ open }) => {
  it('is at rest at load', async () => {
    const page = await open({ speed: 4 });
    const seen = await page.evaluate(() => ({
      running: document.getAnimations().length,
      opacity: getComputedStyle(probe.at('content-a')).opacity,
      way: probe.at('content-a').dataset['activationDirection'] ?? null,
      shown: ['a', 'b', 'c'].map((id) => probe.at(`content-${id}`).offsetHeight > 0),
    }));
    expect(seen).toEqual({ running: 0, opacity: '1', way: null, shown: [true, false, false] });
  });

  it.each(['ltr', 'rtl'] as const)('draws the line of a step from its start to its end, and back: %s', async (dir) => {
    const page = await open({ dir, speed: 4 });
    const seen = await page.evaluate(async () => {
      const line = probe.at('line-a');
      const fill = line.firstElementChild!;
      const read = () => {
        const [whole, part] = [line.getBoundingClientRect(), fill.getBoundingClientRect()];
        return { width: part.width, left: part.left - whole.left, right: whole.right - part.right };
      };
      const out = probe.rest(read);
      app.value.set('b');
      const forward = await out;
      const back = probe.rest(read);
      app.value.set('a');
      return { forward, back: await back, whole: line.getBoundingClientRect().width };
    });
    const widths = seen.forward.map(({ width }) => width);
    expect(widths.length).toBeGreaterThan(4);
    expect(widths[0]).toBe(0);
    expect(widths).toEqual(sorted(widths));
    expect(widths.at(-1)).toBeCloseTo(seen.whole, 0);
    for (const frame of seen.forward) expect(dir === 'ltr' ? frame.left : frame.right).toBeCloseTo(0, 1);
    expect(seen.back.at(-1)!.width).toBe(0);
  });

  it('draws the line of a vertical step down', async () => {
    const page = await open({ speed: 4 });
    const seen = await page.evaluate(async () => {
      app.orientation.set('vertical');
      await probe.rest(() => probe.box('below').y);
      const line = probe.at('line-a');
      const heights = probe.rest(() => line.firstElementChild!.getBoundingClientRect().height);
      app.value.set('b');
      const [mark, next, box] = [probe.box('mark-a'), probe.box('mark-b'), line.getBoundingClientRect()];
      return { heights: await heights, whole: box.height, gaps: [box.top - mark.y - mark.height, next.y - box.bottom] };
    });
    expect(seen.heights[0]).toBe(0);
    expect(seen.heights.length).toBeGreaterThan(4);
    expect(seen.heights).toEqual(sorted(seen.heights));
    expect(seen.heights.at(-1)).toBeCloseTo(seen.whole, 0);
    expect(seen.whole).toBeGreaterThan(10);
    expect(seen.gaps[0]).toBeCloseTo(seen.gaps[1]!, 0);
  });

  it('puts each line between two markers, at their middle', async () => {
    const page = await open();
    const seen = await page.evaluate(() => {
      const [a, b, line] = [probe.box('mark-a'), probe.box('mark-b'), probe.box('line-a')];
      return { gaps: [line.x - a.x - a.width, b.x - line.x - line.width], middle: line.y + line.height / 2 - (a.y + a.height / 2), last: probe.box('line-c').width };
    });
    expect(seen.gaps[0]).toBeGreaterThan(4);
    expect(seen.gaps[0]).toBeCloseTo(seen.gaps[1]!, 0);
    expect(Math.abs(seen.middle)).toBeLessThanOrEqual(0.5);
    expect(seen.last).toBe(0);
  });

  it('swaps the number for the check in one place', async () => {
    const page = await open({ speed: 4 });
    const seen = await page.evaluate(async () => {
      const [number, , check] = [...probe.at('mark-a').querySelector('.motion-swap')!.children];
      const fade = (element: Element) => Number(getComputedStyle(element).opacity);
      const frames = probe.rest(() => [fade(number!), fade(check!), probe.box('mark-a').width] as const);
      app.value.set('b');
      return frames;
    });
    expect(seen[0]!.slice(0, 2)).toEqual([1, 0]);
    expect(seen.at(-1)!.slice(0, 2)).toEqual([0, 1]);
    expect(seen.some(([, into]) => into > 0 && into < 1)).toBe(true);
    expect(new Set(seen.map(([, , width]) => width)).size).toBe(1);
  });

  it.each([
    ['ltr', 1],
    ['rtl', -1],
  ] as const)('brings the content in from the side of the move, and one shows at a time: %s', async (dir, side) => {
    const page = await open({ dir, speed: 4 });
    const seen = await page.evaluate(async () => {
      const read = (id: string, other: string) => () => {
        const style = getComputedStyle(probe.at(id));
        // Tailwind writes the slide as `translate`.
        const moved = new DOMMatrix(style.transform).m41 + (Number.parseFloat(style.translate) || 0);
        return [Number(style.opacity), moved, probe.at(id).offsetHeight > 0, probe.at(other).offsetHeight > 0] as const;
      };
      const next = probe.rest(read('content-b', 'content-a'));
      app.value.set('b');
      const forward = await next;
      const previous = probe.rest(read('content-a', 'content-b'));
      app.value.set('a');
      return { forward, back: await previous };
    });
    for (const [frames, from] of [[seen.forward, side], [seen.back, -side]] as const) {
      const drawn = frames.filter(([, , shown]) => shown);
      expect(drawn.length).toBeGreaterThan(4);
      expect(drawn[0]![0]).toBeLessThan(0.5);
      expect(Math.max(...drawn.map(([, x]) => x * from))).toBeGreaterThan(2);
      expect(Math.min(...drawn.map(([, x]) => x * from))).toBeGreaterThanOrEqual(-0.5);
      expect(drawn.at(-1)!.slice(0, 2)).toEqual([1, 0]);
      expect(frames.every(([, , shown, other]) => shown !== other)).toBe(true);
    }
  });

  it.each(['horizontal', 'vertical'] as const)('moves the height to the new content, so what is below never jumps: %s', async (orientation) => {
    const page = await open({ speed: 6 });
    const seen = await page.evaluate(async (orientation) => {
      app.orientation.set(orientation);
      probe.at('contents').parentElement!.style.flexDirection = 'column';
      await probe.rest(() => probe.box('below').y);
      const places = probe.rest(() => probe.box('below').y);
      app.value.set('b');
      return places;
    }, orientation);
    expect(seen.length).toBeGreaterThan(4);
    expect(seen).toEqual(sorted(seen));
    expect(seen.at(-1)! - seen[0]!).toBeGreaterThan(100);
  });

  // The contents cut what the height has yet to reach, so it cannot be pressed until then. Hidden by
  // a mask on an element inside instead, it could be pressed at once in Chromium and in WebKit, but it
  // would lie over what is below the contents, and take the press on a button that a person sees.
  it('gives a press below the contents to what shows there while the height is on its way', async () => {
    const page = await open({ speed: 6 });
    const end = await page.evaluate(async () => {
      app.value.set('b');
      await probe.rest(() => probe.box('below').y);
      const { height } = probe.box('contents');
      app.value.set('a');
      await probe.rest(() => probe.box('below').y);
      return height;
    });
    const seen = await page.evaluate(async () => {
      app.value.set('b');
      await probe.drawn();
      const { x, y, width, height } = probe.box('below');
      return { height: probe.box('contents').height, hit: document.elementFromPoint(x + width / 2, y + height / 2)?.id, inside: probe.box('content-b').height };
    });
    expect(seen.height).toBeLessThan(end - 20);
    expect(seen.inside).toBeGreaterThan(seen.height);
    expect(seen.hit).toBe('below');
  });

  it('keeps the list at its width beside a content of any width', async () => {
    const page = await open();
    const widths = await page.evaluate(async () => {
      app.orientation.set('vertical');
      const seen = [];
      for (const step of ['a', 'b', 'c']) {
        app.value.set(step);
        await probe.drawn();
        seen.push(probe.box('item-a').width);
      }
      return seen;
    });
    expect(widths[0]).toBeGreaterThan(60);
    expect(new Set(widths).size).toBe(1);
  });

  it('keeps what was typed, and draws a whole focus ring at the edge', async () => {
    const page = await open();
    await page.evaluate(() => app.value.set('b'));
    await page.fill('#field', 'kept');
    const room = await page.evaluate(() => {
      const [outer, inner] = [probe.box('contents'), probe.box('field')];
      return [inner.y - outer.y, getComputedStyle(probe.at('contents')).overflowX];
    });
    expect(room[0]).toBeGreaterThanOrEqual(3);
    expect(room[1]).toBe('visible');
    await page.evaluate(() => app.value.set('c'));
    await page.evaluate(() => app.value.set('b'));
    expect(await page.inputValue('#field')).toBe('kept');
  });

  it('gives focus to the new content when the button in the old one goes, and the next Tab enters it', async () => {
    const page = await open({ speed: 4 });
    await page.focus('#inside');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.activeElement?.id === 'content-b');
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('field');
  });

  it('moves focus along the list with the arrow keys on the side they point to', async () => {
    const page = await open({ dir: 'rtl' });
    await page.focus('#a');
    await page.keyboard.press('ArrowLeft');
    expect(await page.evaluate(() => [document.activeElement?.id, app.value()])).toEqual(['b', 'a']);
    const ring = await page.evaluate(() => getComputedStyle(probe.at('mark-b')).boxShadow);
    expect(ring).not.toBe('none');
    await page.keyboard.press('Enter');
    expect(await page.evaluate(() => app.value())).toBe('b');
  });

  it('hides the descriptions from the eye alone in a narrow list', async () => {
    const page = await open();
    const seen = await page.evaluate(async () => {
      const wide = probe.box('about-a').width;
      probe.at('contents').parentElement!.style.width = '20rem';
      await probe.drawn();
      const narrow = probe.box('about-a').width;
      app.wrong.set('b');
      await probe.drawn();
      return { wide, narrow, text: probe.at('about-a').textContent, others: ['a', 'c'].map((step) => probe.box(`about-${step}`).width), wrong: probe.box('about-b').width };
    });
    expect(seen.wide).toBeGreaterThan(20);
    expect(seen.narrow).toBeLessThanOrEqual(1);
    expect(seen.text).toBe('About a');
    // What is wrong with a step shows at every width.
    expect(seen.wrong).toBeGreaterThan(20);
    expect(Math.max(...seen.others)).toBeLessThanOrEqual(1);
  });

  it.each(['reduced', 'system'] as const)('takes the new height, line and place at once and still fades: %s', async (motion) => {
    const page = await open({ ...(motion === 'system' ? { system: 'reduce' } : { motion }), speed: 4 });
    const seen = await page.evaluate(async () => {
      await probe.wait(100);
      const below = probe.rest(() => probe.box('below').y);
      const line = probe.rest(() => probe.at('line-a').firstElementChild!.getBoundingClientRect().width);
      const fades = probe.rest(() => Number(getComputedStyle(probe.at('content-b')).opacity));
      const places = probe.rest(() => probe.box('content-b').x);
      app.value.set('b');
      return { below: await below, line: await line, fades: await fades, places: await places };
    });
    expect(seen.below).toHaveLength(2);
    expect(seen.line).toHaveLength(2);
    expect(seen.fades.filter((opacity) => opacity > 0 && opacity < 1).length).toBeGreaterThan(1);
    // 0 is the box of a content that is hidden.
    expect(seen.places.filter((x) => x !== 0)).toHaveLength(1);
  });

  it('changes at once at level none', async () => {
    const page = await open({ motion: 'none' });
    const seen = await page.evaluate(async () => {
      await probe.wait(100);
      const read = probe.rest(() => [probe.box('below').y, probe.at('line-a').firstElementChild!.getBoundingClientRect().width > 0, probe.box('content-b').x]);
      app.value.set('b');
      return read;
    });
    expect(seen).toHaveLength(2);
  });
});
