// `t0TextSplit` and `t0CountUp` as they are drawn. A split text has each word where the browser puts
// it in the same text unsplit, in either direction. jsdom places no word.
import { expect, it } from 'vitest';

import { describeMotion } from './harness';
import type { App } from './pages/text';

declare const app: App;

describeMotion('text', 'text', ({ open }) => {
  it.each(['en', 'ar', 'he', 'hi'])('puts the words of a split text where they are unsplit: %s', async (id) => {
    const page = await open({ motion: 'none' });
    const [plain, split] = await page.evaluate((id) => {
      /** The place of each word, from the corner of its paragraph. */
      const words = (root: HTMLElement) => {
        const letters: { readonly node: Text; readonly at: number }[] = [];
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        let text = '';
        for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
          if (node.parentElement!.closest('.sr-only')) continue;
          for (let at = 0; at < node.data.length; at++) letters.push({ node, at });
          text += node.data;
        }
        const corner = root.getBoundingClientRect();
        return [...text.matchAll(/\S+/g)].map((word) => {
          const [first, last] = [letters[word.index]!, letters[word.index + word[0].length - 1]!];
          const range = document.createRange();
          range.setStart(first.node, first.at);
          range.setEnd(last.node, last.at + 1);
          const { left, top } = range.getBoundingClientRect();
          return [word[0], left - corner.left, top - corner.top] as const;
        });
      };
      return [words(probe.at(`${id}-plain`)), words(probe.at(`${id}-split`))];
    }, id);
    expect(split!.map(([word]) => word)).toEqual(plain!.map(([word]) => word));
    plain!.forEach(([word, x, y], index) => {
      expect(Math.abs(split![index]![1] - x), word).toBeLessThan(2);
      expect(Math.abs(split![index]![2] - y), word).toBeLessThan(2);
    });
  });

  it('plays the pieces that changed, and not the others', async () => {
    const page = await open({ speed: 3 });
    const seen = await page.evaluate(async () => {
      const pieces = () => [...probe.at('live').querySelectorAll<HTMLElement>('[aria-hidden] span')];
      const running = (piece: HTMLElement) => piece.getAnimations().some(({ playState }) => playState === 'running');
      await Promise.all(document.getAnimations().map((animation) => animation.playState === 'running' && animation.finished));
      const before = pieces();
      app.live.set('Saved to cloud');
      await probe.drawn();
      return pieces().map((piece, index) => [piece.textContent, piece === before[index], running(piece)]);
    });
    expect(seen).toEqual([['Saved', true, false], ['to', true, false], ['cloud', false, true]]);
  });

  it('holds a text until it scrolls into view, and prints it before', async () => {
    const page = await open({ speed: 3 });
    const read = () =>
      page.evaluate(() => [...probe.at('held').querySelectorAll('[aria-hidden] span')].map((piece) => Number(getComputedStyle(piece).opacity)));
    // The pieces start before the first answer of the observer, which pauses them.
    expect(Math.max(...(await read()))).toBeLessThan(0.2);
    await page.emulateMedia({ media: 'print' });
    expect(await read()).toEqual([1, 1, 1]);
    await page.emulateMedia({ media: 'screen' });
    await page.evaluate(() => probe.at('held').scrollIntoView({ block: 'center' }));
    await page.waitForFunction(() => [...probe.at('held').querySelectorAll('[aria-hidden] span')].every((piece) => getComputedStyle(piece).opacity === '1'));
  });

  it('counts to a new value, and jumps there under reduced motion and at level none', async () => {
    const count = async (options: Parameters<typeof open>[0]) => {
      const page = await open(options);
      return page.evaluate(async () => {
        const text = () => Number(probe.at('count').lastElementChild!.textContent.replaceAll(',', ''));
        const counted = probe.rest(text);
        app.count.set(1000);
        return counted;
      });
    };
    const full = await count({ speed: 6 });
    expect([full[0], full.at(-1)]).toEqual([10, 1000]);
    expect(full.length).toBeGreaterThan(4);
    expect(full).toEqual([...full].sort((a, b) => a - b));
    expect(await count({ motion: 'reduced' })).toEqual([10, 1000]);
    expect(await count({ motion: 'none' })).toEqual([10, 1000]);
  });
});
