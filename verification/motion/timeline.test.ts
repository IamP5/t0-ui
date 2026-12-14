// The line of a timeline, in a browser: it runs from one marker to the next, it draws when its event
// is complete, and a list that reveals on scroll draws it then. jsdom has no layout and no CSS.
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';
import type { App } from './pages/timeline';

declare const app: App;

const SPACE = 4;

const source = () => buildPage('timeline', ['projects/registry/styles/ui-sdk-nova/ui/timeline/timeline.ts']);

describeMotion('timeline', source, ({ open }) => {
  it.each(['ltr', 'rtl'] as const)('runs the line from one marker to the next, with the same space at both ends, in %s', async (dir) => {
    const page = await open({ dir });
    const gaps = await page.evaluate(() =>
      ['column', 'icons', 'row'].flatMap((id) =>
        [0, 1].map((i) => {
          const box = (name: string) => probe.at(`${id}-${name}`).getBoundingClientRect();
          const [from, line, to] = [box(`marker${i}`), box(`line${i}`), box(`marker${i + 1}`)];
          const round = (value: number) => Math.round(value * 10) / 10;
          const middle = ({ top, left, width, height }: DOMRect) => (id === 'row' ? top + height / 2 : left + width / 2);
          const ends =
            id !== 'row'
              ? [line.top - from.bottom, to.top - line.bottom]
              : document.dir === 'rtl'
                ? [from.left - line.right, line.left - to.right]
                : [line.left - from.right, to.left - line.right];
          const thick = id === 'row' ? line.height : line.width;
          return { id, ends: ends.map(round), thick, centered: Math.abs(middle(line) - middle(from)) <= 0.5 };
        }),
      ),
    );
    expect(gaps).toEqual(['column', 'column', 'icons', 'icons', 'row', 'row'].map((id) => ({ id, ends: [SPACE, SPACE], thick: 1, centered: true })));
  });

  it('draws no line after the last event', async () => {
    const page = await open();
    expect(await page.evaluate(() => ['column', 'icons', 'row'].map((id) => getComputedStyle(probe.at(`${id}-line2`)).display))).toEqual(['none', 'none', 'none']);
  });

  it('gives a timeline inside the last and complete event lines of its own', async () => {
    const page = await open({ motion: 'none' });
    const line = await page.evaluate(async () => {
      app.at.set(3);
      await probe.drawn();
      const nested = probe.at('nested-line');
      return { outer: probe.at('icons2').hasAttribute('data-complete'), display: getComputedStyle(nested).display, drawn: getComputedStyle(nested.firstElementChild!).height };
    });
    expect(line).toEqual({ outer: true, display: 'block', drawn: '0px' });
  });

  it.each(['column', 'row'])('draws the line of an event once it is complete, and takes it back, in a %s', async (id) => {
    const page = await open({ speed: 3 });
    const { drawn, undrawn, length } = await page.evaluate(async (id) => {
      const line = probe.at(`${id}-line0`);
      const side = id === 'row' ? 'width' : 'height';
      const read = () => parseFloat(getComputedStyle(line.firstElementChild!)[side]);
      app.at.set(1);
      const drawn = await probe.rest(read);
      app.at.set(0);
      const undrawn = await probe.rest(read);
      return { drawn, undrawn, length: line.getBoundingClientRect()[side] };
    }, id);
    expect(drawn[0]).toBe(0);
    expect(drawn.some((size) => size > 0 && size < length)).toBe(true);
    expect(drawn.at(-1)).toBeCloseTo(length, 1);
    expect(undrawn.some((size) => size > 0 && size < length)).toBe(true);
    expect(undrawn.at(-1)).toBe(0);
  });

  it.each([
    ['reduced motion', { motion: 'reduced' }],
    ['the system setting', { system: 'reduce' }],
    ['level none', { motion: 'none' }],
  ] as const)('fills the line at once under %s', async (_name, options) => {
    const page = await open(options);
    const { sizes, length } = await page.evaluate(async () => {
      const line = probe.at('column-line0');
      app.at.set(1);
      const sizes = await probe.rest(() => parseFloat(getComputedStyle(line.firstElementChild!).height));
      return { sizes, length: line.getBoundingClientRect().height };
    });
    expect(sizes.every((size) => size === 0 || Math.abs(size - length) < 0.1)).toBe(true);
    expect(sizes.at(-1)).toBeCloseTo(length, 1);
  });

  it('holds the line of a complete event until the event is in view, then draws it', async () => {
    const page = await open({ speed: 3 });
    const { pending, sizes, length } = await page.evaluate(async () => {
      const line = probe.at('below-line0');
      const size = () => parseFloat(getComputedStyle(line.firstElementChild!).height);
      // The event is off the screen, so nobody sees the line go back while the page starts.
      const pending = [probe.at('below0').getAttribute('data-reveal'), (await probe.rest(size)).at(-1)];
      probe.at('below').scrollIntoView({ block: 'center' });
      const sizes = await probe.rest(size);
      return { pending, sizes, length: line.getBoundingClientRect().height };
    });
    expect(pending).toEqual(['pending', 0]);
    expect(sizes.some((size) => size > 0 && size < length)).toBe(true);
    expect(sizes.at(-1)).toBeCloseTo(length, 1);
  });

  it('delays the events of a reveal by their place', async () => {
    const page = await open();
    const delays = await page.evaluate(() =>
      [0, 1, 2].map((i) => {
        // While it is pending an event has no delay, so that a new page does not fade out first.
        probe.at(`below${i}`).removeAttribute('data-reveal');
        return getComputedStyle(probe.at(`below${i}`)).transitionDelay.split(', ')[0];
      }),
    );
    expect(delays).toEqual(['0s', '0.03s', '0.06s']);
  });

  it('counts the delay again after every five events, as the docs page says for a long list', async () => {
    const page = await open();
    const delays = await page.evaluate(() =>
      [...probe.at('many').querySelectorAll('[data-slot="timeline-item"]')].map((item) => {
        item.removeAttribute('data-reveal');
        return parseFloat(getComputedStyle(item).transitionDelay);
      }),
    );
    expect(delays).toEqual([0, 0.03, 0.06, 0.09, 0.12, 0, 0.03, 0.06, 0.09, 0.12, 0, 0.03]);
  });

  it('breaks a long word of a narrow row before it reaches the next event', async () => {
    const page = await open();
    const spaces = await page.evaluate(() => {
      const boxes = [...probe.at('narrow').querySelectorAll('[data-slot="timeline-title"]')].map((title) => {
        const range = document.createRange();
        range.selectNodeContents(title);
        return range.getBoundingClientRect();
      });
      return boxes.slice(1).map((box, at) => box.left - boxes[at]!.right);
    });
    expect(Math.min(...spaces)).toBeGreaterThan(4);
  });
});
