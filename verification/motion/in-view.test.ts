// `t0InView`, `t0Stagger` and the count that follows them, in a window that scrolls. What the visitor
// sees at load is never hidden, not even for one frame, and what is below shows once it is in view.
// jsdom has no IntersectionObserver and no scrolling, so the spec feeds the directive by hand.
import { expect, it } from 'vitest';

import { describeMotion } from './harness';
import type { App } from './pages/in-view';

declare const app: App;

/** Keeps what is drawn of the content at the top on every frame, from before the app starts. */
function watchFirstPaint() {
  const seen: Record<string, string[]> = { above: [], strip: [], counter: [] };
  Object.assign(globalThis, { seen });
  const look = () => {
    for (const id of ['above', 'strip']) {
      const element = document.getElementById(id);
      const { opacity, translate } = element ? getComputedStyle(element) : { opacity: '', translate: '' };
      if (element) seen[id]!.push(`${opacity} ${translate} ${element.getAttribute('data-reveal') ?? '-'}`);
    }
    const counter = document.querySelector('#counter > :last-child');
    if (counter) seen['counter']!.push(counter.textContent);
    requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
}
declare const seen: Record<'above' | 'strip' | 'counter', string[]>;

describeMotion('in-view', 'in-view', ({ open }) => {
  it('never hides what is on the screen when the page loads, and keeps its count at the final value', async () => {
    const page = await open({ before: watchFirstPaint });
    const drawn = await page.evaluate(async () => {
      await probe.wait(400);
      return { above: [...new Set(seen.above)], strip: [...new Set(seen.strip)], counter: [...new Set(seen.counter)] };
    });
    expect(drawn).toEqual({ above: ['1 none -'], strip: ['1 none -'], counter: ['1,200'] });
  });

  it('hides what is below, and shows it when it scrolls into view', async () => {
    const page = await open({ speed: 6 });
    const { pending, opacities, reveal } = await page.evaluate(async () => {
      const below = probe.at('below');
      const opacity = () => Number(getComputedStyle(below).opacity);
      const pending = [below.getAttribute('data-reveal'), opacity()];
      below.scrollIntoView({ block: 'center' });
      const opacities = await probe.rest(opacity);
      return { pending, opacities, reveal: below.getAttribute('data-reveal') };
    });
    expect(pending).toEqual(['pending', 0]);
    expect(opacities.some((opacity) => opacity > 0 && opacity < 1)).toBe(true);
    expect(opacities.at(-1)).toBe(1);
    expect(reveal).toBe('shown');
  });

  it('counts from 0 when the count comes into view, and only then', async () => {
    const page = await open({ speed: 3 });
    const { before, texts } = await page.evaluate(async () => {
      const text = () => probe.at('count').lastElementChild!.textContent;
      const before = text();
      probe.at('count').scrollIntoView({ block: 'center' });
      return { before, texts: await probe.rest(text) };
    });
    const numbers = texts.map((text) => Number(text.replaceAll(',', '')));
    expect(before).toBe('1,200');
    expect(Math.min(...numbers)).toBeLessThan(600);
    expect(numbers.at(-1)).toBe(1200);
    const counted = numbers.slice(numbers.indexOf(Math.min(...numbers)));
    expect(counted).toEqual([...counted].sort((a, b) => a - b));
  });

  it('shows a short element at the very end of the page', async () => {
    const page = await open();
    const { before, after } = await page.evaluate(async () => {
      const end = probe.at('end');
      const before = end.getAttribute('data-reveal');
      scrollTo(0, document.documentElement.scrollHeight);
      const opacities = await probe.rest(() => getComputedStyle(end).opacity);
      return { before, after: [end.getAttribute('data-reveal'), opacities.at(-1)] };
    });
    expect(before).toBe('pending');
    expect(after).toEqual(['shown', '1']);
  });

  it('delays the items of a stagger by their place', async () => {
    const page = await open();
    const delays = await page.evaluate(() => ['s0', 's1', 's2'].map((id) => {
      // While it is pending an item has no delay, so that a new page does not fade out first.
      probe.at(id).removeAttribute('data-reveal');
      return getComputedStyle(probe.at(id)).transitionDelay.split(', ')[0];
    }));
    expect(delays).toEqual(['0s', '0.03s', '0.06s']);
  });

  it.each([
    ['reduced motion', { motion: 'reduced' }],
    ['the system setting', { system: 'reduce' }],
    ['level none', { motion: 'none' }],
  ] as const)('hides nothing under %s', async (_name, options) => {
    const page = await open(options);
    const states = await page.evaluate(async () => {
      await probe.wait(200);
      return [...document.querySelectorAll('[t0inview]')].map((element) => [element.getAttribute('data-reveal'), getComputedStyle(element).opacity]);
    });
    expect(states).toHaveLength(9);
    expect(states.every(([reveal, opacity]) => reveal === null && opacity === '1')).toBe(true);
  });

  it('prints what has not been in view', async () => {
    const page = await open();
    expect(await page.evaluate(() => getComputedStyle(probe.at('below')).opacity)).toBe('0');
    await page.emulateMedia({ media: 'print' });
    expect(await page.evaluate(() => getComputedStyle(probe.at('below')).opacity)).toBe('1');
  });
});
