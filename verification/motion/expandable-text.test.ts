// The expandable text with the real `motion-collapse` and its fade: the heights it moves between, what
// shows at rest, when the trigger is there, and how the browser opens it. jsdom has no layout, so the
// specs of the component see no height.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';
import type { App } from './pages/expandable-text';

declare const app: App;

const source = () =>
  buildPage('expandable-text', ['expandable-text', 'button'].map((name) => `projects/registry/styles/ui-sdk-nova/ui/${name}/${name}.ts`));
const sorted = (values: readonly number[]) => [...values].sort((a, b) => a - b);
/** The height of the content, the height of its lines and what it would be open. */
const heights = (page: Page, id: string) =>
  page.evaluate((id) => {
    const line = parseFloat(getComputedStyle(probe.at(id)).lineHeight);
    const text = probe.at(id).querySelector('.flow-root')!.getBoundingClientRect().height;
    return { shown: probe.box(id).height / line, full: Math.round(text / line) };
  }, id);
const shows = (page: Page, id: string) => page.evaluate((id) => probe.at(id).checkVisibility(), id);
const mask = (page: Page, id: string) => page.evaluate((id) => getComputedStyle(probe.at(id)).maskImage, id);

describeMotion('expandable text', source, ({ open }) => {
  it('cuts the text after its lines, with a fade and a trigger', async () => {
    const page = await open();
    const { shown, full } = await heights(page, 'content');
    expect(shown).toBeCloseTo(3, 1);
    expect(full).toBeGreaterThan(4);
    expect([await shows(page, 'trigger'), await mask(page, 'content')]).toEqual([true, expect.stringContaining('gradient')]);
    expect((await heights(page, 'linked')).shown).toBeCloseTo(1, 1);
  });

  it('has no trigger and no fade when the text fits, or when it is taken out', async () => {
    const page = await open();
    expect([await shows(page, 'short-trigger'), await mask(page, 'short')]).toEqual([false, 'none']);
    await page.evaluate(() => app.text.set('Now it fits.'));
    await page.waitForFunction(() => !probe.at('trigger').checkVisibility());
    expect(await mask(page, 'content')).toBe('none');
    expect((await heights(page, 'content')).shown).toBeCloseTo(1, 1);
    await page.evaluate(() => app.text.set(app.long));
    await page.waitForFunction(() => probe.at('trigger').checkVisibility());
    expect((await heights(page, 'content')).shown).toBeCloseTo(3, 1);
  });

  it('measures again when the width changes, and when it is shown later', async () => {
    const page = await open();
    await page.evaluate(() => (app.text.set('Two lines in a narrow column, one in a wide one, and no more.'), app.width.set(180)));
    await page.waitForFunction(() => probe.at('trigger').checkVisibility());
    await page.evaluate(() => app.width.set(900));
    await page.waitForFunction(() => !probe.at('trigger').checkVisibility());
    await page.evaluate(() => (app.width.set(480), app.away.set(false)));
    await page.waitForFunction(() => probe.at('later').hasAttribute('data-fade'));
    expect((await heights(page, 'later')).shown).toBeCloseTo(3, 1);
  });

  it('opens to the whole text and closes again, through the heights between', async () => {
    const page = await open({ speed: 3 });
    const seen = await page.evaluate(async () => {
      const height = () => probe.box('content').height;
      const opening = probe.rest(height);
      probe.at('trigger').click();
      const opened = await opening;
      const closing = probe.rest(height);
      probe.at('trigger').click();
      return { opened, closed: await closing, done: app.done };
    });
    expect(seen.opened.length).toBeGreaterThan(4);
    expect(seen.opened).toEqual(sorted(seen.opened));
    expect(seen.closed.length).toBeGreaterThan(4);
    expect(seen.closed).toEqual(sorted(seen.closed).reverse());
    expect(seen.closed.at(-1)).toBeCloseTo(seen.opened[0]!);
    expect(seen.done).toEqual([true, false]);
  });

  it('is as tall as its text and has no fade once it is open, also when the text grows', async () => {
    const page = await open();
    await page.click('#trigger');
    await page.waitForFunction(() => app.done.length === 1);
    const { shown, full } = await heights(page, 'content');
    expect(shown).toBeCloseTo(full, 1);
    expect(await mask(page, 'content')).toBe('none');
    await page.evaluate(() => app.text.set(app.long + app.long));
    await page.evaluate(() => probe.drawn());
    const more = await heights(page, 'content');
    expect(more.full).toBeGreaterThan(full + 2);
    expect(more.shown).toBeCloseTo(more.full, 1);
  });

  it('moves the fade out below the text as it opens, and back in', async () => {
    const page = await open({ speed: 3 });
    const read = (id: string) =>
      page.evaluate(async (id) => {
        const size = probe.rest(() => getComputedStyle(probe.at('content')).maskSize.split(',')[0]);
        probe.at(id).click();
        return size;
      }, id);
    const opening = await read('trigger');
    expect(opening.length).toBeGreaterThan(4);
    expect(opening[0]).toBe('100% 100%');
    const closing = await read('trigger');
    expect(closing.length).toBeGreaterThan(4);
    expect(closing.at(-1)).toBe('100% 100%');
  });

  it('turns back in the middle from the height it has', async () => {
    const page = await open({ speed: 4 });
    const seen = await page.evaluate(async () => {
      const height = () => probe.box('content').height;
      const rest = height();
      probe.at('trigger').click();
      while (height() < rest + 15) await probe.drawn();
      const reached = height();
      const heights = probe.rest(height);
      probe.at('trigger').click();
      return { rest, reached, heights: await heights, done: app.done };
    });
    expect(Math.max(...seen.heights)).toBeLessThan(seen.reached + 25);
    expect(seen.heights.at(-1)).toBeCloseTo(seen.rest);
    expect(seen.done).toEqual([false]);
  });

  it('starts open without a move, and closes from there', async () => {
    const page = await open({ speed: 3 });
    const { shown, full } = await heights(page, 'opened');
    expect(shown).toBeCloseTo(full, 1);
    const closed = await page.evaluate(async () => {
      const heights = probe.rest(() => probe.box('opened').height);
      probe.at('opened-trigger').click();
      return heights;
    });
    expect(closed.length).toBeGreaterThan(4);
    expect((await heights(page, 'opened')).shown).toBeCloseTo(3, 1);
  });

  it.each(['reduced', 'none', 'system'] as const)('changes its height at once: %s', async (motion) => {
    const page = await open(motion === 'system' ? { system: 'reduce' } : { motion });
    const heights = await page.evaluate(async () => {
      const heights = probe.rest(() => probe.box('content').height);
      probe.at('trigger').click();
      return heights;
    });
    expect(heights).toHaveLength(2);
    await page.waitForFunction(() => app.done.length === 1);
    expect(await mask(page, 'content')).toBe('none');
  });

  it('keeps the trigger as wide when its label changes, and moves nothing below it but by the text', async () => {
    const page = await open({ motion: 'none' });
    const seen = await page.evaluate(async () => {
      const read = () => [probe.box('trigger').width, probe.box('below').y - probe.box('content').y - probe.box('content').height];
      const before = read();
      probe.at('trigger').click();
      await probe.drawn();
      return [before, read()];
    });
    expect(seen[1]![0]).toBeCloseTo(seen[0]![0]!, 0);
    expect(seen[1]![1]).toBeCloseTo(seen[0]![1]!, 0);
  });

  it('opens when focus moves into the cut part', async () => {
    const page = await open();
    await page.focus('#link');
    await page.waitForFunction(() => probe.at('linked').hasAttribute('data-open'));
  });

  it('opens for a link to an element in the cut part, where the browser finds text in hidden elements', async () => {
    const page = await open();
    if (!(await page.evaluate(() => 'onbeforematch' in document.body))) return;
    expect(await page.evaluate(() => probe.at('linked').textContent)).toContain('The end.');
    await page.evaluate(() => void (location.hash = '#target'));
    await page.waitForFunction(() => probe.at('linked').hasAttribute('data-open'));
    expect(await page.evaluate(() => probe.at('content').hasAttribute('data-open'))).toBe(false);
  });

  it('shows the start of the text again when it closes above the window', async () => {
    const page = await open({ viewport: { width: 600, height: 120 } });
    await page.evaluate(async () => {
      app.open.set(true);
      await probe.rest(() => probe.box('content').height);
      scrollTo(0, scrollY + probe.box('trigger').y - 20);
      await probe.drawn();
    });
    expect(await page.evaluate(() => probe.box('content').y)).toBeLessThan(-20);
    await page.click('#trigger');
    await page.evaluate(() => probe.rest(() => [scrollY, probe.box('content').height]));
    const { y } = await page.evaluate(() => probe.box('content'));
    expect(y).toBeGreaterThanOrEqual(-1);
    expect(y).toBeLessThan(60);
  });
});
