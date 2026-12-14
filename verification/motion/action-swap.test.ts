// The action swap with the real `motion-swap` and `motion-morph`: the width of the button moves with
// the item on show, the two items keep one center, and focus goes from an item that goes out to the
// one that comes in. jsdom has no layout, no transition and no `visibility` that holds focus back.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';
import type { App } from './pages/action-swap';

declare const app: App;

const source = () => buildPage('action-swap', ['action-swap', 'button'].map((name) => `projects/registry/styles/ui-sdk-nova/ui/${name}/${name}.ts`));
const sorted = (values: readonly number[]) => [...values].sort((a, b) => a - b);
const focused = (page: Page) => page.evaluate(() => document.activeElement?.id);
/** The click of a key comes to the app before it draws, so focus follows a moment later. */
const focuses = (page: Page, id: string) => page.waitForFunction((id) => document.activeElement?.id === id, id);

describeMotion('action swap', source, ({ open }) => {
  it('moves the width of the button to the new item, and back', async () => {
    const page = await open({ speed: 6 });
    const seen = await page.evaluate(async () => {
      const width = () => probe.box('button').width;
      await probe.wait(100);
      const widen = probe.rest(width);
      app.state.set('long');
      const wider = await widen;
      const narrow = probe.rest(width);
      app.state.set('short');
      return { wider, narrower: await narrow, spare: probe.box('button').width - probe.box('short').width };
    });
    expect(seen.wider.length).toBeGreaterThan(4);
    expect(seen.wider).toEqual(sorted(seen.wider));
    expect(seen.narrower.length).toBeGreaterThan(4);
    expect(seen.narrower).toEqual(sorted(seen.narrower).reverse());
    expect(seen.narrower.at(-1)).toBeCloseTo(seen.wider[0]!);
    // Only the padding and the border of the button are beside the item.
    expect(seen.spare).toBeCloseTo(22, 0);
  });

  // A text that is readable while its ends are still cut off reads as another text.
  it('opens the width at least as fast as the new item fades in', async () => {
    const page = await open({ speed: 4 });
    const seen = await page.evaluate(async () => {
      await probe.wait(100);
      const read = () => [probe.box('button').width, Number(getComputedStyle(probe.at('long')).opacity)] as const;
      const seen = probe.rest(read);
      app.state.set('long');
      return seen;
    });
    const [from, to] = [seen[0]![0], seen.at(-1)![0]];
    const between = seen.filter(([, opacity]) => opacity > 0.05 && opacity < 1);
    expect(between.length).toBeGreaterThan(3);
    for (const [width, opacity] of between) expect((width - from) / (to - from)).toBeGreaterThan(opacity - 0.06);
  });

  it('moves the height to the new item, and shows no more than 4px of it outside', async () => {
    const page = await open({ speed: 6 });
    const seen = await page.evaluate(async () => {
      await probe.wait(100);
      const heights = probe.rest(() => probe.box('tall').height);
      app.state.set('long');
      const { overflowX, clipPath } = getComputedStyle(probe.at('tall').firstElementChild!);
      return { heights: await heights, overflowX, clipPath, item: probe.box('tall-long').height };
    });
    expect(seen.heights.length).toBeGreaterThan(4);
    expect(seen.heights).toEqual(sorted(seen.heights));
    expect(seen.heights.at(-1)).toBeCloseTo(seen.item);
    expect(seen.heights.at(-1)).toBeGreaterThan(seen.heights[0]! + 10);
    expect([seen.overflowX, seen.clipPath]).toEqual(['clip', 'inset(-4px 0px)']);
  });

  it('puts the space of the button between an icon and the text, in each size', async () => {
    const page = await open();
    const spaces = await page.evaluate(() =>
      [['button', 'short'], ['small', 'small-short']].map(([button, item]) => {
        const [icon, text] = [...probe.at(item!).children].map((child) => child.getBoundingClientRect());
        return [text!.left - icon!.right, parseFloat(getComputedStyle(probe.at(button!)).columnGap)];
      }),
    );
    expect(spaces.map(([space, gap]) => space! - gap!)).toEqual([0, 0]);
    expect(spaces[0]![1]).not.toBe(spaces[1]![1]);
    expect(spaces[1]![1]).toBeGreaterThan(0);
  });

  it('keeps both items around one center while the width moves', async () => {
    const page = await open({ speed: 3 });
    const apart = await page.evaluate(async () => {
      const center = (id: string) => probe.box(id).x + probe.box(id).width / 2;
      const centers = probe.rest(() => ['short', 'long'].map((id) => center(id) - center('button')));
      app.state.set('long');
      return Math.max(...(await centers).flat().map(Math.abs));
    });
    expect(apart).toBeLessThan(0.3);
  });

  it('fades one item out as the other fades in, and then hides it', async () => {
    const page = await open({ speed: 6 });
    const seen = await page.evaluate(async () => {
      const opacity = (id: string) => Number(getComputedStyle(probe.at(id)).opacity);
      const both = probe.rest(() => [opacity('short'), opacity('long')]);
      app.state.set('long');
      return { both: await both, hidden: getComputedStyle(probe.at('short')).visibility };
    });
    expect([seen.both[0], seen.both.at(-1)]).toEqual([[1, 0], [0, 1]]);
    expect(seen.both.some(([out, into]) => out! > 0 && out! < 1 && into! > 0 && into! < 1)).toBe(true);
    expect(seen.hidden).toBe('hidden');
  });

  it('turns back in the middle from the width it has', async () => {
    const page = await open({ speed: 4 });
    const { reached, widths, rest } = await page.evaluate(async () => {
      const width = () => probe.box('button').width;
      await probe.wait(100);
      const rest = width();
      app.state.set('long');
      while (width() < rest + 30) await probe.drawn();
      const reached = width();
      const widths = probe.rest(width);
      app.state.set('short');
      return { reached, widths: await widths, rest };
    });
    expect(Math.max(...widths)).toBeLessThan(reached + 25);
    expect(widths.at(-1)).toBeCloseTo(rest);
  });

  it.each(['reduced', 'system'] as const)('takes the new width at once and still fades, with no zoom: %s', async (motion) => {
    const page = await open({ ...(motion === 'system' ? { system: 'reduce' } : { motion }), speed: 6 });
    const seen = await page.evaluate(async () => {
      await probe.wait(100);
      const style = () => getComputedStyle(probe.at('long'));
      const [widths, fades, scales] = [
        probe.rest(() => probe.box('button').width),
        probe.rest(() => Number(style().opacity)),
        probe.rest(() => style().scale),
      ];
      app.state.set('long');
      return { widths: await widths, fades: await fades, scales: await scales };
    });
    expect(seen.widths).toHaveLength(2);
    expect(seen.fades.length).toBeGreaterThan(3);
    expect(seen.scales.every((scale) => ['1', 'none'].includes(scale))).toBe(true);
  });

  it('changes at once at level none', async () => {
    const page = await open({ motion: 'none' });
    const seen = await page.evaluate(async () => {
      await probe.wait(100);
      const read = probe.rest(() => [probe.box('button').width, Number(getComputedStyle(probe.at('long')).opacity)]);
      app.state.set('long');
      return read;
    });
    expect(seen).toHaveLength(2);
    expect(seen.map(([, opacity]) => opacity)).toEqual([0, 1]);
  });

  it('keeps the width of the widest item when it is stable', async () => {
    const page = await open({ speed: 3 });
    const widths = await page.evaluate(async () => {
      const widths = probe.rest(() => [probe.box('stable').width, Number(getComputedStyle(probe.at('stable-long')).opacity)]);
      app.state.set('long');
      return (await widths).map(([width]) => width!);
    });
    expect(new Set(widths).size).toBe(1);
    expect(await page.evaluate(() => probe.box('stable').width - probe.box('stable-long').width)).toBeCloseTo(0);
  });

  it.each(['ltr', 'rtl'] as const)('puts the items at the start of a wide swap: %s', async (dir) => {
    const page = await open({ dir, motion: 'none' });
    const gaps = await page.evaluate(async () => {
      const gap = (id: string) => {
        const [box, item] = [probe.at('wide').getBoundingClientRect(), probe.at(id).getBoundingClientRect()];
        return document.dir === 'rtl' ? box.right - item.right : item.left - box.left;
      };
      const short = gap('wide-short');
      app.state.set('long');
      await probe.drawn();
      return [short, gap('wide-long'), probe.box('wide').width];
    });
    expect(gaps).toEqual([0, 0, 384]);
  });

  it('sits on the baseline of the text around it', async () => {
    const page = await open();
    const [text, word] = await page.evaluate(() => {
      const base = (node: Node) => {
        const range = document.createRange();
        range.selectNodeContents(node);
        return range.getBoundingClientRect().bottom;
      };
      return [base(probe.at('line').firstChild!), base(probe.at('word'))];
    });
    expect(Math.abs(text! - word!)).toBeLessThan(0.6);
  });

  it('keeps focus in the swap when the item that holds it goes out', async () => {
    const page = await open({ speed: 3 });
    await page.focus('#delete');
    await page.keyboard.press('Enter');
    await focuses(page, 'cancel');
    // The browser drops the focus of an inert element some frames later. By then it is elsewhere.
    await page.evaluate(() => probe.wait(300));
    expect(await focused(page)).toBe('cancel');
    await page.keyboard.press('Enter');
    await focuses(page, 'delete');
    await page.keyboard.press('Enter');
    await focuses(page, 'cancel');
    await page.focus('#confirm');
    await page.keyboard.press('Enter');
    await focuses(page, 'done');
    await page.evaluate(() => probe.wait(300));
    expect(await focused(page)).toBe('done');
  });

  it('takes no focus and no press in an item that is out', async () => {
    const page = await open();
    const seen = await page.evaluate(() => {
      probe.at('cancel').focus();
      const { x, y, width, height } = probe.at('cancel').getBoundingClientRect();
      return [document.activeElement?.id, document.elementsFromPoint(x + width / 2, y + height / 2).includes(probe.at('cancel'))];
    });
    expect(seen).toEqual(['', false]);
  });
});
