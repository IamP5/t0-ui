// The action button with the real stylesheet, mouse and finger: the width follows each label, the arrow
// leaves forward when the action starts and comes back from behind, the check draws itself, and a
// change halfway turns the motion where it is. jsdom has no layout and no transition.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { tap, touchPage } from './finger';
import { watch } from './hand';
import { buildPage, describeMotion } from './harness';
import type { App } from './pages/action-button';

declare const app: App;

const TREE = 'projects/registry/styles/ui-sdk-nova/ui';
const source = () => buildPage('action-button', ['action-button', 'action-swap', 'button', 'spinner'].map((name) => `${TREE}/${name}/${name}.ts`));
const status = (page: Page, id: string, is: string) =>
  page.waitForFunction(([id, is]) => probe.at(id!).getAttribute('data-status') === is, [id, is] as const);
const rest = (page: Page, id: string) => page.evaluate(async (id) => (await probe.rest(() => probe.box(id).width)).at(-1)!, id);
/** How far the arrow is drawn ahead of its place, along the line, and how much of it shows. */
const arrow = (id: string) => {
  const svg = probe.at(id).querySelector('svg.lucide-arrow-right')!;
  const style = getComputedStyle(svg);
  // `translate` is on the page, and `transform` after the mirror of right to left.
  const ahead = getComputedStyle(probe.at(id)).direction === 'rtl' ? -1 : 1;
  const at = ahead * (Number.parseFloat(style.translate) || 0) + new DOMMatrix(style.transform === 'none' ? undefined : style.transform).m41;
  return { at, shown: Number(getComputedStyle(svg.parentElement!).opacity) };
};
const ascending = (values: readonly number[]) => [...values].sort((a, b) => a - b);

describeMotion('action button', source, ({ engine, open }) => {
  it('follows each label with its width, from idle to pending to success', async () => {
    const page = await open({ speed: 2 });
    const idle = await rest(page, 'send');
    const widths = await watch(page, () => probe.box('send').width, () => page.click('#send'));
    expect(widths).toEqual(ascending(widths));
    expect(widths.at(-1)).toBeGreaterThan(idle + 20);
    expect(widths.filter((width) => width > idle + 1 && width < widths.at(-1)! - 1).length).toBeGreaterThan(2);
    const done = await watch(page, () => probe.box('send').width, () => page.evaluate(() => app.finish()));
    expect(done).toEqual(ascending(done).reverse());
    expect(done.at(-1)).toBeLessThan(idle);
    await status(page, 'send', 'success');
  });

  it.each(['send', 'rtl'])('sends the arrow forward and out when the action starts: %s', async (id) => {
    const page = await open({ speed: 4 });
    const frames = await watch(page, arrow, () => page.click(`#${id}`), id);
    const places = frames.filter(({ shown }) => shown > 0.05).map(({ at }) => at);
    // It is a few pixels ahead before it is gone, and ends a step ahead, then behind once hidden.
    expect(places.at(-1)!).toBeGreaterThan(3);
    expect(places).toEqual(ascending(places));
    expect(frames.at(-1)!.at).toBeLessThan(0);
  });

  it('draws the check, then brings the arrow back from behind', async () => {
    const page = await open({ speed: 4 });
    await page.click('#send');
    await status(page, 'send', 'pending');
    await rest(page, 'send');
    const check = await watch(
      page,
      () => Number.parseFloat(getComputedStyle(probe.at('send').querySelector('path[pathLength]')!).strokeDashoffset) || 0,
      () => page.evaluate(() => app.finish()),
    );
    expect(check[0]).toBeGreaterThan(0.9);
    expect(check.at(-1)).toBe(0);
    expect(check.filter((offset) => offset > 0.05 && offset < 0.95).length).toBeGreaterThan(1);
    // `back` goes back to idle 4s after its success, once the arrow is hidden behind.
    await page.click('#back');
    await status(page, 'back', 'pending');
    await page.evaluate(() => app.finish());
    await status(page, 'back', 'success');
    await page.evaluate(() => probe.rest(() => getComputedStyle(probe.at('back').querySelector('svg')!).translate));
    const frames = await watch(page, arrow, () => status(page, 'back', 'idle'), 'back');
    const places = frames.filter(({ shown }) => shown > 0.05).map(({ at }) => at);
    expect(places[0]).toBeLessThan(-2);
    expect(places.at(-1)).toBeCloseTo(0, 1);
    // A spring may pass its place by a hair on the way in, but never goes back toward behind.
    for (let at = 1; at < places.length; at++) expect(places[at]).toBeGreaterThan(places[at - 1]! - 0.1);
  });

  it('comes back to idle from behind after a rejected action, and tells the page', async () => {
    const page = await open({ speed: 4 });
    const idle = await rest(page, 'fails');
    await page.click('#fails');
    await status(page, 'fails', 'pending');
    await page.evaluate(() => app.fail());
    await status(page, 'fails', 'idle');
    await page.waitForFunction(() => app.errors === 1);
    expect(await rest(page, 'fails')).toBeCloseTo(idle, 0);
  });

  it('turns the width where it is when the action ends halfway through the swap', async () => {
    const page = await open({ speed: 4 });
    const idle = await rest(page, 'send');
    const widths = await watch(
      page,
      () => probe.box('send').width,
      async () => {
        await page.click('#send');
        await page.waitForFunction((idle) => probe.box('send').width > idle + 10, idle);
        await page.evaluate(() => app.finish());
      },
    );
    const top = Math.max(...widths);
    const back = widths.slice(widths.indexOf(top));
    expect(back).toEqual(ascending(back).reverse());
    // It turned where it was: no frame jumps to the width the pending label would have reached.
    for (let at = 1; at < widths.length; at++) expect(Math.abs(widths[at]! - widths[at - 1]!)).toBeLessThan(top / 4);
    await status(page, 'send', 'success');
    expect(widths.at(-1)).toBeLessThan(idle);
  });

  it.runIf(engine === 'chromium' || engine === 'webkit')('runs once for a tap of a finger', async () => {
    const first = await open();
    const page = await touchPage(first);
    try {
      await tap(page, engine, 'touch', 'send');
      await status(page, 'send', 'pending');
      await tap(page, engine, 'touch', 'send');
      await page.evaluate(() => app.finish());
      await status(page, 'send', 'success');
    } finally {
      await page.context().close();
    }
  });

  it.each([{ motion: 'none' }, { system: 'reduce' }] as const)('moves nothing: the width changes at once and the arrow stays: %o', async (options) => {
    const page = await open(options);
    const frames = await watch(page, () => ({ width: probe.box('send').width, at: Math.round(probe.at('send').querySelector('svg')!.getBoundingClientRect().x) }), () => page.click('#send'));
    expect(new Set(frames.map(({ width }) => width)).size).toBeLessThanOrEqual(2);
    expect(new Set(frames.map(({ at }) => at)).size).toBeLessThanOrEqual(2);
  });
});
