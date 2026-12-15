// The announcement bar with the real `motion-fold` and `motion-swap`: it folds to nothing and takes
// its links out of the Tab order, keeps one height while its messages take turns, waits for a pointer
// and for focus, and under reduced motion and at level none shows every message. jsdom has no layout,
// no transition and no `visibility` that holds focus back.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';
import type { App } from './pages/announcement-bar';

declare const app: App;

const source = () =>
  buildPage('announcement-bar', ['announcement-bar', 'button'].map((name) => `projects/registry/styles/ui-sdk-nova/ui/${name}/${name}.ts`));
const LONG = 3_600_000;
const hold = (page: Page) => page.evaluate((long) => app.interval.set(long), LONG);
/** How many times the message changes in four turns. */
const turns = (page: Page) =>
  page.evaluate(async () => {
    const seen = await probe.record(() => app.item(), 2400);
    return seen.filter((item, at) => at > 0 && item !== seen[at - 1]).length;
  });
const pause = (page: Page) => page.getByRole('button', { name: 'Pause announcements' });

describeMotion('announcement bar', source, ({ engine, open }) => {
  it('folds to nothing with its margin, its border and its padding, and opens again', async () => {
    const page = await open({ speed: 6 });
    await hold(page);
    const seen = await page.evaluate(async () => {
      await probe.wait(100);
      const height = () => probe.box('bar').height;
      const folding = probe.rest(height);
      app.open.set(false);
      const folded = await folding;
      const after = probe.box('after').y - (probe.box('before').y + probe.box('before').height);
      const opening = probe.rest(height);
      app.open.set(true);
      return { folded, after, opened: await opening };
    });
    const sorted = [...seen.folded].sort((a, b) => b - a);
    expect(seen.folded).toEqual(sorted);
    expect(seen.folded.length).toBeGreaterThan(4);
    expect([seen.folded.at(-1), seen.opened[0], seen.after]).toEqual([0, 0, 0]);
    expect(seen.opened.length).toBeGreaterThan(4);
    expect(seen.opened.at(-1)).toBe(seen.folded[0]);
  });

  it('slides up behind its upper edge as it closes, with its lower edge in view to the end', async () => {
    const page = await open({ speed: 6 });
    await hold(page);
    const seen = await page.evaluate(async () => {
      await probe.wait(100);
      const [fold, panel] = ['fold', 'panel'].map((part) => probe.at('bar').querySelector(`[data-slot="announcement-bar-${part}"]`)!);
      const edges = probe.rest(() => [fold!.getBoundingClientRect().height, panel!.getBoundingClientRect().bottom - fold!.getBoundingClientRect().bottom]);
      app.open.set(false);
      return edges;
    });
    const open_ = seen.filter(([height]) => height! > 1);
    expect(open_.length).toBeGreaterThan(4);
    expect(Math.max(...open_.map(([, below]) => Math.abs(below!)))).toBeLessThan(1);
  });

  it('goes on when the message that has focus is taken away', async () => {
    const page = await open();
    await page.focus('#link-a');
    expect(await turns(page)).toBe(0);
    await page.evaluate(() => app.gone.set(true));
    expect(await turns(page)).toBeGreaterThan(1);
  });

  it.each(['none', 'reduced'] as const)('closes at once and is gone: %s', async (motion) => {
    const page = await open({ motion });
    await page.locator('#close').click();
    await page.waitForFunction(() => probe.box('bar').height === 0 && getComputedStyle(probe.at('close')).visibility === 'hidden');
  });

  it('has only the message on show in the Tab order, and nothing once it is closed', async () => {
    // Safari leaves links and buttons out of it, unless a setting is on.
    if (engine === 'webkit') return;
    const page = await open();
    await hold(page);
    const order = async (count: number) => {
      await page.evaluate(() => probe.drawn());
      await page.focus('#before');
      const ids = [];
      for (let at = 0; at < count; at++) {
        await page.keyboard.press('Tab');
        ids.push(await page.evaluate(() => document.activeElement!.id || document.activeElement!.getAttribute('aria-label')));
      }
      return ids;
    };
    expect(await order(4)).toEqual(['link-a', 'Pause announcements', 'close', 'after']);
    await page.evaluate(() => app.item.set('b'));
    expect(await order(4)).toEqual(['link-b', 'Pause announcements', 'close', 'after']);
    await page.evaluate(() => app.open.set(false));
    expect(await order(1)).toEqual(['after']);
  });

  it('moves focus to the next control when a key closes it, and leaves it alone for a click', async () => {
    const page = await open();
    await page.locator('#close').press('Enter');
    await page.waitForFunction(() => document.activeElement?.id === 'after');
    expect(await page.evaluate(() => app.changes)).toEqual(['close-press keyboard']);

    await page.evaluate(async () => {
      app.open.set(true);
      await probe.rest(() => probe.box('bar').height);
    });
    await page.locator('#close').click();
    await page.evaluate(() => probe.rest(() => probe.box('bar').height));
    expect(await page.evaluate(() => [app.open(), document.activeElement?.id === 'after'])).toEqual([false, false]);
  });

  it('keeps one height, one message and one center while the messages take turns', async () => {
    const page = await open({ speed: 6, viewport: { width: 420, height: 700 } });
    await hold(page);
    const seen = await page.evaluate(async () => {
      await probe.wait(100);
      const look = (id: string) => Number(getComputedStyle(probe.at(id)).opacity);
      const swap = probe.rest(() => [look('a'), look('b'), probe.box('bar').height] as const);
      app.item.set('b');
      const values = await swap;
      return { values, hidden: getComputedStyle(probe.at('a')).visibility, a: probe.box('a').height, b: probe.box('b').height };
    });
    expect(new Set(seen.values.map(([, , height]) => height)).size).toBe(1);
    expect([seen.values[0]!.slice(0, 2), seen.values.at(-1)!.slice(0, 2), seen.hidden]).toEqual([[1, 0], [0, 1], 'hidden']);
    expect(seen.values.length).toBeGreaterThan(4);
    expect(seen.b).toBeGreaterThan(seen.a);
  });

  it('is there as the page loads, and does not fold open', async () => {
    const page = await open({ speed: 3 });
    expect(await page.evaluate(() => [probe.transitions('bar'), probe.box('bar').height > 50])).toEqual([[], true]);
  });

  it('puts a short message in the middle of the bar, and at its start with align', async () => {
    const page = await open({ viewport: { width: 1300, height: 700 } });
    await hold(page);
    const read = () =>
      page.evaluate(async () => {
        await probe.drawn();
        const [bar, text] = [probe.box('bar'), probe.box('a')];
        return [text.x + text.width / 2 - (bar.x + bar.width / 2), text.x - bar.x];
      });
    expect(Math.abs((await read())[0]!)).toBeLessThan(3);
    // A margin makes the bar narrower and does not push it out.
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(1300);
    await page.evaluate(() => app.align.set('start'));
    expect((await read())[1]).toBeLessThan(40);
  });

  it.each(['ltr', 'rtl'] as const)('keeps every line of a message at the start beside its icon: %s', async (dir) => {
    const page = await open({ dir, viewport: { width: 420, height: 700 } });
    await hold(page);
    const { lines, gaps } = await page.evaluate(async () => {
      app.align.set('start');
      app.item.set('b');
      await probe.drawn();
      const icon = probe.at('icon-b').getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents([...probe.at('b').childNodes].find((node) => node.nodeType === 3 && node.textContent!.trim())!);
      const rects = [...range.getClientRects()];
      return { lines: rects.length, gaps: rects.map((line) => Math.round(document.dir === 'rtl' ? icon.left - line.right : line.left - icon.right)) };
    });
    expect(lines).toBeGreaterThan(1);
    // A line of a right to left page may end in a space, which hangs past the text.
    expect(Math.min(...gaps)).toBeGreaterThanOrEqual(4);
    if (dir === 'ltr') expect(new Set(gaps)).toEqual(new Set([6]));
  });

  it('takes turns, and waits for its button, a pointer and focus', async () => {
    const page = await open();
    expect(await turns(page)).toBeGreaterThan(1);
    expect(await page.locator('#content').getAttribute('aria-live')).toBe('off');

    await page.locator('#content').hover();
    expect(await turns(page)).toBe(0);
    await page.mouse.move(5, 600);
    expect(await turns(page)).toBeGreaterThan(1);

    await pause(page).click();
    expect(await turns(page)).toBe(0);
    expect(await page.locator('#content').getAttribute('aria-live')).toBe('polite');
    // The pointer and focus stay on the button, and that does not hold the messages.
    await pause(page).click();
    expect(await turns(page)).toBeGreaterThan(1);

    await page.mouse.move(5, 600);
    await page.evaluate(() => document.querySelector<HTMLElement>('[data-slot="announcement-bar-item"]:not([inert]) a')!.focus());
    expect(await turns(page)).toBe(0);
    await page.focus('#before');
    expect(await turns(page)).toBeGreaterThan(1);
  });

  // A message that comes in is hidden until the first frame of its transition, and a hidden element
  // refuses focus. `turns` takes four turns to the frame, so the focus after it came at that moment.
  it('lets focus into a message as soon as it is the one on show, and waits', async () => {
    const page = await open();
    const seen = await page.evaluate(async () => {
      // As a slow machine: the first frame of the transition is far away.
      probe.late(100);
      const link = await new Promise<string>((done) => {
        const drawn = new MutationObserver((records) => {
          const shown = records.map(({ target }) => target as HTMLElement).find((item) => !item.hasAttribute('inert'));
          if (!shown) return;
          drawn.disconnect();
          shown.querySelector('a')!.focus();
          done(shown.querySelector('a')!.id);
        });
        for (const id of ['a', 'b']) drawn.observe(probe.at(id), { attributes: true, attributeFilter: ['inert'] });
      });
      const at = document.activeElement?.id;
      const items = await probe.record(() => app.item(), 2400);
      return { link, at, turns: items.filter((item, i) => i > 0 && item !== items[i - 1]).length, end: document.activeElement?.id };
    });
    expect([seen.at, seen.turns, seen.end]).toEqual([seen.link, 0, seen.link]);
  });

  it('keeps focus in the bar when the message that has it goes out', async () => {
    const page = await open();
    await hold(page);
    await page.focus('#link-a');
    await page.evaluate(() => app.item.set('b'));
    await page.evaluate(() => probe.wait(400));
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('content');
    if (engine === 'webkit') return;
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('link-b');
  });

  it.each(['reduced', 'system', 'none'] as const)('shows every message, one below the other, and does not change: %s', async (motion) => {
    const page = await open(motion === 'system' ? { system: 'reduce' } : { motion });
    expect(await turns(page)).toBe(0);
    expect(await pause(page).count()).toBe(0);
    const seen = await page.evaluate(() => ({
      a: probe.box('a'),
      b: probe.box('b'),
      visible: ['a', 'b'].map((id) => [getComputedStyle(probe.at(id)).visibility, getComputedStyle(probe.at(id)).opacity]),
    }));
    expect(seen.b.y).toBeGreaterThanOrEqual(seen.a.y + seen.a.height);
    expect(seen.visible).toEqual([['visible', '1'], ['visible', '1']]);
  });

  it('turns into the list and back when the motion level changes', async () => {
    const page = await open();
    const set = (level: string) =>
      page.evaluate(async (level) => {
        document.documentElement.dataset['motion'] = level;
        document.documentElement.dispatchEvent(new Event('t0-motion-change'));
        await probe.drawn();
        return document.querySelectorAll('[data-slot="announcement-bar-item"]:not([inert])').length;
      }, level);
    expect([await set('none'), await set('default')]).toEqual([2, 1]);
  });
});
