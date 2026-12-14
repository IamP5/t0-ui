// The confirm morph with the real stylesheet and real input: the width moves between the trigger and
// the question both ways, focus goes where the buttons go, and neither a double click nor a key that
// is still down answers. jsdom has no layout, no transition and no key that repeats.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';
import type { App } from './pages/confirm-morph';

declare const app: App;

const source = () =>
  buildPage('confirm-morph', [
    ...['confirm-morph', 'button-group', 'button'].map((name) => `projects/registry/styles/ui-sdk-nova/ui/${name}/${name}.ts`),
    ...['confirm-morph-demo', ...['full-width', 'pending', 'sizes', 'timeout'].map((name) => `confirm-morph/${name}-demo`)].map((name) => `projects/docs/src/app/examples/${name}.ts`),
  ]);
const sorted = (values: readonly number[]) => [...values].sort((a, b) => a - b);
const log = (page: Page) => page.evaluate(() => app.log);
const focuses = (page: Page, id: string) => page.waitForFunction((id) => document.activeElement?.id === id, id);
const rests = (page: Page, id = 'short') => page.evaluate((id) => probe.rest(() => probe.box(id).width), id);

describeMotion('confirm morph', source, ({ open }) => {
  it.each(['ltr', 'rtl'] as const)('moves its width to the question and back, and stays in its place: %s', async (dir) => {
    const page = await open({ dir, speed: 4 });
    const seen = await page.evaluate(async () => {
      await probe.wait(100);
      const run = async (id: string) => {
        const frames = probe.rest(() => ({ ...probe.box('short') }));
        probe.at(id).click();
        return await frames;
      };
      return [await run('delete'), await run('no')];
    });
    const [wider, narrower] = seen.map((frames) => frames.map(({ width }) => width));
    expect(wider!.length).toBeGreaterThan(4);
    expect(wider).toEqual(sorted(wider!));
    expect(wider!.at(-1)).toBeGreaterThan(wider![0]! + 60);
    expect(narrower!.length).toBeGreaterThan(4);
    expect(narrower).toEqual(sorted(narrower!).reverse());
    expect(narrower!.at(-1)).toBeCloseTo(wider![0]!, 1);
    const starts = seen.flat().map(({ x, width }) => (dir === 'ltr' ? x : x + width));
    expect(Math.max(...starts) - Math.min(...starts)).toBeLessThan(0.3);
    const heights = seen.flat().map(({ height }) => height);
    expect(Math.max(...heights) - Math.min(...heights)).toBeLessThan(0.3);
  });

  it('turns back in the middle from the width it has', async () => {
    const page = await open({ speed: 6 });
    const seen = await page.evaluate(async () => {
      const width = () => probe.box('short').width;
      await probe.wait(100);
      const rest = width();
      probe.at('delete').click();
      while (width() < rest + 30) await probe.drawn();
      const reached = width();
      const widths = probe.rest(width);
      probe.at('no').click();
      return { rest, reached, widths: await widths };
    });
    expect(seen.widths[0]).toBeGreaterThanOrEqual(seen.reached);
    expect(seen.widths.at(-1)).toBeCloseTo(seen.rest, 1);
    expect(Math.max(...seen.widths)).toBeLessThan(seen.reached + 90);
  });

  it('gives focus to No and back to the trigger, for a pointer and for keys', async () => {
    const page = await open();
    await page.click('#delete');
    await focuses(page, 'no');
    await page.keyboard.press('Escape');
    await focuses(page, 'delete');
    await page.keyboard.press('Enter');
    await focuses(page, 'no');
    await page.keyboard.press('Space');
    await focuses(page, 'delete');
    expect(await log(page)).toEqual(['asks', 'rests', 'asks', 'rests']);
  });

  it('leaves room for the focus ring around the buttons', async () => {
    const page = await open();
    await page.click('#delete');
    await focuses(page, 'no');
    await rests(page);
    const room = await page.evaluate(() => {
      const [clip, group] = [document.querySelector('#short [t0AutoSize]')!, probe.at('answers')].map((element) => element.getBoundingClientRect());
      return [group!.left - clip!.left, clip!.right - group!.right, group!.top - clip!.top, clip!.bottom - group!.bottom];
    });
    for (const side of room) expect(side).toBeCloseTo(4, 0);
  });

  it('does not confirm a double click', async () => {
    const page = await open();
    await page.locator('#delete').dblclick();
    await page.waitForFunction(() => probe.at('short').hasAttribute('data-confirming'));
    await rests(page);
    expect(await log(page)).toEqual(['asks']);
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('no');
  });

  it('asks once for a key that stays down, and answers with the next press', async () => {
    const page = await open();
    await page.focus('#delete');
    const start = Date.now();
    while (Date.now() - start < 1000) await page.keyboard.down('Enter');
    await page.keyboard.up('Enter');
    expect(await log(page)).toEqual(['asks']);
    await page.focus('#yes');
    await page.keyboard.press('Enter');
    await focuses(page, 'delete');
    expect(await log(page)).toEqual(['asks', 'rests', 'confirm']);
  });

  it('presses nothing in a dialog that opens while the key is still down', async () => {
    const page = await open();
    await page.focus('#again');
    await page.keyboard.press('Enter');
    await focuses(page, 'again-no');
    await page.focus('#again-yes');
    const start = Date.now();
    while (Date.now() - start < 1500) await page.keyboard.down('Enter');
    expect(await page.evaluate(() => [app.asking(), document.activeElement?.id])).toEqual([true, 'close']);
    await page.keyboard.up('Enter');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => !app.asking());
  });

  it('goes back with a press elsewhere, and after the timeout once the pointer has left', async () => {
    const page = await open();
    await page.click('#delete');
    await focuses(page, 'no');
    await page.mouse.click(700, 500);
    await page.waitForFunction(() => !probe.at('short').hasAttribute('data-confirming'));
    await page.evaluate(() => app.timeout.set(600));
    await page.waitForTimeout(450);
    await page.click('#delete');
    await page.waitForTimeout(1200);
    expect(await page.locator('#short').getAttribute('data-confirming')).toBe('');
    await page.mouse.move(700, 500);
    await page.waitForFunction(() => !probe.at('short').hasAttribute('data-confirming'));
    await focuses(page, 'delete');
    expect(await log(page)).toEqual(['asks', 'rests', 'asks', 'rests']);
  });

  // The button beside the question moves when the question goes away, and a press that takes longer
  // than that would end on something else.
  it('a press on a button beside the question reaches the button, and then the question goes away', async () => {
    const page = await open();
    await page.click('#row-trigger');
    await focuses(page, 'row-no');
    await rests(page, 'row');
    const { x, y } = await page.evaluate(() => probe.box('beside'));
    await page.mouse.move(x + 10, y + 10);
    await page.mouse.down();
    await page.evaluate(() => probe.wait(400));
    expect(Math.abs((await page.evaluate(() => probe.box('beside').x)) - x)).toBeLessThan(2);
    expect(await page.evaluate(() => probe.at('row').hasAttribute('data-confirming'))).toBe(true);
    await page.mouse.up();
    await page.waitForFunction(() => !probe.at('row').hasAttribute('data-confirming'));
    expect(await log(page)).toEqual(['beside']);
  });

  it('confirms a double click once, also when the app keeps the question', async () => {
    const page = await open();
    await page.evaluate(() => void (app.keeps = true));
    await page.click('#row-trigger');
    await focuses(page, 'row-no');
    await page.evaluate(() => probe.wait(600));
    await page.locator('#row-yes').dblclick();
    expect(await log(page)).toEqual(['row']);
  });

  it('in the demos a second press in the same place cancels, and never confirms', async () => {
    const page = await open({ viewport: { width: 900, height: 1200 } });
    const triggers = page.locator('#demos [t0ConfirmMorphTrigger]');
    const under: string[] = [];
    for (let at = 0; at < (await triggers.count()); at++) {
      const { x, y, width, height } = (await triggers.nth(at).boundingBox())!;
      const point = [x + width / 2, y + height / 2] as const;
      await page.mouse.click(...point);
      await page.waitForFunction(() => !!document.activeElement?.matches('[t0ConfirmMorphCancel]'));
      await page.evaluate(() => probe.rest(() => document.activeElement!.getBoundingClientRect().x));
      under.push(
        await page.evaluate((point) => {
          const part = document.elementFromPoint(...point)!.closest('[t0ConfirmMorphConfirm], [t0ConfirmMorphCancel], [t0ConfirmMorphQuestion]');
          return part?.hasAttribute('t0ConfirmMorphCancel') ? 'cancel' : part?.hasAttribute('t0ConfirmMorphConfirm') ? 'confirm' : 'question';
        }, point),
      );
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => !!document.activeElement?.matches('[t0ConfirmMorphTrigger]'));
    }
    // At full width the question is in the middle.
    expect(under).toEqual([...Array(7).fill('cancel'), 'question']);
  });

  it('draws no ellipsis while the question still gets its width', async () => {
    const page = await open({ speed: 6 });
    const seen = await page.evaluate(async () => {
      await probe.wait(100);
      const text = document.querySelector('#answers > span')!.firstElementChild!;
      const frames = probe.rest(() => ({ width: text.clientWidth, cut: text.scrollWidth > text.clientWidth, end: getComputedStyle(text).textOverflow }));
      probe.at('delete').click();
      return await frames;
    });
    expect(seen.some(({ cut }) => cut)).toBe(true);
    for (const { cut, end } of seen.slice(1)) if (cut) expect(end).toBe('clip');
    expect(seen.at(-1)).toMatchObject({ cut: false, end: 'ellipsis' });
  });

  it('ends a question that does not fit with an ellipsis at level none too', async () => {
    const page = await open({ motion: 'none' });
    await page.click('#wide-trigger');
    await focuses(page, 'wide-no');
    await page.waitForFunction(() => getComputedStyle(document.querySelector('#wide-answers > span')!.firstElementChild!).textOverflow === 'ellipsis');
  });

  it('keeps the width it is given, cuts the question and not the buttons, and follows a new width at once', async () => {
    const page = await open({ speed: 4 });
    await page.click('#wide-trigger');
    await focuses(page, 'wide-no');
    await page.evaluate(() => probe.rest(() => getComputedStyle(probe.at('wide-answers').parentElement!).opacity));
    const seen = await page.evaluate(async () => {
      const text = document.querySelector('#wide-answers > span')!.firstElementChild!;
      const inner = probe.box('wide-no');
      const outer = probe.box('wide');
      const widths = probe.rest(() => probe.box('wide-answers').width);
      app.width.set(220);
      return { cut: text.scrollWidth > text.clientWidth, over: inner.x + inner.width - outer.x - outer.width, whole: probe.at('wide-no').scrollWidth <= probe.at('wide-no').clientWidth, widths: await widths };
    });
    expect(seen.cut).toBe(true);
    expect(seen.over).toBeCloseTo(0, 0);
    expect(seen.whole).toBe(true);
    expect(seen.widths).toEqual([260, 220]);
  });

  it.each([{ motion: 'none' }, { system: 'reduce' }] as const)('changes its width at once: %o', async (options) => {
    const page = await open(options);
    const widths = await page.evaluate(async () => {
      await probe.wait(100);
      const widths = probe.rest(() => probe.box('short').width);
      probe.at('delete').click();
      return [...new Set(await widths)];
    });
    expect(widths).toHaveLength(2);
    await focuses(page, 'no');
  });
});
