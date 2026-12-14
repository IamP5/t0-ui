// A row that swipes, with a real mouse. jsdom has no layout, so in the specs of the component every
// group is as wide as the stub says and nothing moves.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { grab, watch, type Hand } from './hand';
import { buildPage, describeMotion } from './harness';
import type { App } from './pages/swipe-actions';

declare const app: App;

const source = () =>
  buildPage('swipe-actions', [
    'projects/registry/styles/ui-sdk-nova/ui/swipe-actions/swipe-actions.ts',
    'projects/docs/src/app/examples/swipe-actions/exit-demo.ts',
  ]);

/** What holds the mouse in the test that runs. */
let hand: Hand;
/** Puts the pointer down on the middle of the element, and moves it by `dx`. */
async function drag(page: Page, id: string, dx: number): Promise<void> {
  hand = await grab(page, id);
  await hand.move(dx);
}
/** Lets go with no speed left, so what decides is the place alone. */
async function release(): Promise<void> {
  await hand.wait(200);
  await hand.release();
}
/** How far the content of a row is from its place, after each frame until it rests. */
const way = (page: Page, name: string, act: () => Promise<unknown> = async () => {}) =>
  watch(page, (name: string) => probe.box(`${name}-content`).x - probe.box(name).x, act, name);
const offset = async (page: Page, name: string) => (await way(page, name)).at(-1)!;
const width = (page: Page, id: string) => page.evaluate((id) => probe.box(id).width, id);
const focused = (page: Page) => page.evaluate(() => document.activeElement?.id);
const near = (value: number, other: number) => expect(Math.abs(value - other)).toBeLessThan(0.6);

describeMotion('swipe actions', source, ({ open }) => {
  it.each(['ltr', 'rtl'] as const)('opens to the width of the actions on the side they sit on: %s', async (dir) => {
    const page = await open({ dir });
    const sign = dir === 'ltr' ? 1 : -1;
    await drag(page, 'one-content', sign * 40);
    near(await offset(page, 'one'), sign * 40);
    await release();
    near(await offset(page, 'one'), sign * (await width(page, 'one-start')));
    await drag(page, 'two-content', -sign * 80);
    await release();
    near(await offset(page, 'two'), -sign * (await width(page, 'two-end')));
    near(await offset(page, 'one'), 0);
    expect(await page.evaluate(() => app.changes)).toEqual(['start:swipe:mouse', 'null:outside-press:mouse', 'end:swipe:mouse']);
  });

  it('goes back when it is let go before the middle of the actions, and a flick opens it from there', async () => {
    const page = await open();
    await drag(page, 'one-content', 15);
    await release();
    expect(await offset(page, 'one')).toBe(0);
    const { x, y } = await page.evaluate(() => probe.at('one-content').getBoundingClientRect().toJSON());
    hand = await grab(page, { x: x + 300, y: y + 5 });
    await hand.move(-40, 0, { ms: 40 });
    await hand.release();
    near(await offset(page, 'one'), -(await width(page, 'one-end')));
  });

  // The other side would show for a moment.
  it.each(['default', 'expressive'] as const)('never passes its place on the way home: %s', async (motion) => {
    const page = await open({ motion, speed: 6 });
    await drag(page, 'one-content', 40);
    await release();
    await way(page, 'one');
    await page.focus('#one-pin');
    const seen = await way(page, 'one', () => page.keyboard.press('Escape'));
    expect(seen.length).toBeGreaterThan(3);
    expect(Math.min(...seen)).toBeGreaterThanOrEqual(0);
    expect([seen.at(-1), await focused(page)]).toEqual([0, 'one']);
  });

  it('runs the marked action when the swipe goes most of the way, once, and focuses nothing', async () => {
    const page = await open();
    await page.evaluate(() => app.stays.set(true));
    await drag(page, 'one-content', -230);
    expect(await page.evaluate(() => [app.logged, probe.at('one-end').hasAttribute('data-full')])).toEqual([[], true]);
    await release();
    expect(await offset(page, 'one')).toBe(0);
    expect(await page.evaluate(() => app.logged)).toEqual(['delete one']);
    expect(await page.evaluate(() => probe.at('one-end').inert)).toBe(true);
  });

  // A full swipe has an ending. Left where the finger let go, a strip of the content would stay beside
  // the action until the row is gone.
  it('carries the content on to the edge after a full swipe, shows nothing else on the way, and brings back a row that stays', async () => {
    const page = await open({ speed: 6 });
    await page.evaluate(() => app.stays.set(true));
    await drag(page, 'one-content', -230);
    await hand.wait(200);
    await page.evaluate(() => app.leaving.set('one'));
    const seen = await watch(
      page,
      () => ({
        x: probe.box('one-content').x - probe.box('one').x,
        keep: getComputedStyle(probe.at('one-keep')).visibility,
        start: getComputedStyle(probe.at('one-start')).visibility,
        full: probe.at('one-end').hasAttribute('data-full'),
      }),
      () => hand.release(),
    );
    const edge = -(await width(page, 'one'));
    expect(await page.evaluate(() => app.logged)).toEqual(['delete one']);
    expect(seen[0]!.x).toBe(-230);
    near(seen.at(-1)!.x, edge);
    expect(seen.filter(({ x }) => x < -235 && x > edge + 5).length).toBeGreaterThan(2);
    expect(seen.every(({ x }, at) => !at || x <= seen[at - 1]!.x)).toBe(true);
    expect(seen.filter(({ x, keep, start, full }) => x < -230 && (keep !== 'hidden' || start !== 'hidden' || !full))).toEqual([]);
    const back = await way(page, 'one', () => page.evaluate(() => app.leaving.set(null)));
    expect(back.at(-1)).toBe(0);
    expect(back.filter((x) => x < -5 && x > edge + 5).length).toBeGreaterThan(2);
  });

  it.each([{ motion: 'none' }, { system: 'reduce' }] as const)('puts the content at the edge at once after a full swipe: %o', async (options) => {
    const page = await open(options);
    await page.evaluate(() => app.stays.set(true));
    await drag(page, 'one-content', -230);
    await hand.wait(200);
    await page.evaluate(() => app.leaving.set('one'));
    const seen = await way(page, 'one', () => hand.release());
    expect(seen.length).toBe(2);
    near(seen[1]!, -(await width(page, 'one')));
  });

  it('draws the actions as tall as the row', async () => {
    const page = await open();
    const heights = await page.evaluate(() => ['one', 'one-keep', 'one-delete'].map((id) => probe.at(id).getBoundingClientRect().height));
    expect(heights).toEqual([64, 56, 56]);
  });

  it('stays open under a dialog its action opened, and takes focus back through the action', async () => {
    const page = await open();
    await page.evaluate(() => app.asks.set(true));
    await page.focus('#one');
    await page.keyboard.press('ArrowLeft');
    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.activeElement?.id === 'cancel');
    // It stays there, and the row under the dialog stays open.
    near(await offset(page, 'one'), -(await width(page, 'one-end')));
    expect(await focused(page)).toBe('cancel');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.activeElement?.id === 'one');
    expect([await offset(page, 'one'), await focused(page)]).toEqual([0, 'one']);
  });

  it('takes a full swipe back when the pointer comes back', async () => {
    const page = await open();
    await drag(page, 'one-content', -230);
    await hand.move(160);
    await release();
    near(await offset(page, 'one'), -(await width(page, 'one-end')));
    expect(await page.evaluate(() => app.logged)).toEqual([]);
  });

  it('resists past the actions of a side with no marked action, or a disabled one', async () => {
    const page = await open();
    await drag(page, 'one-content', 150);
    const start = await offset(page, 'one');
    expect(start).toBeGreaterThan(await width(page, 'one-start'));
    expect(start).toBeLessThan(150);
    await release();
    near(await offset(page, 'one'), await width(page, 'one-start'));

    await page.evaluate(() => app.locked.set(true));
    await drag(page, 'two-content', -230);
    expect(await page.evaluate(() => probe.at('two-end').hasAttribute('data-full'))).toBe(false);
    expect(await offset(page, 'two')).toBeGreaterThan(-230);
    await release();
    near(await offset(page, 'two'), -(await width(page, 'two-end')));
    expect(await page.evaluate(() => app.logged)).toEqual([]);
  });

  it('opens wide actions without running one', async () => {
    const page = await open();
    await page.evaluate(() => app.label.set('Keep this one for a long, long time'));
    const wide = await width(page, 'one-end');
    expect(wide).toBeGreaterThan(0.6 * (await width(page, 'one')));
    await drag(page, 'one-content', -0.85 * wide);
    await release();
    near(await offset(page, 'one'), -wide);
    expect(await page.evaluate(() => app.logged)).toEqual([]);
  });

  it('hides the actions of the other side while it is swiped and on the way home', async () => {
    const page = await open({ speed: 3 });
    const seen = () => page.evaluate(() => ['one-start', 'one-end'].map((id) => getComputedStyle(probe.at(id)).visibility));
    await page.evaluate(() => app.stays.set(true));
    await drag(page, 'one-content', -230);
    expect(await seen()).toEqual(['hidden', 'visible']);
    await release();
    expect(await seen()).toEqual(['hidden', 'visible']);
  });

  it('clicks nothing inside after a swipe that starts on it, and everything without one', async () => {
    const page = await open();
    for (const id of ['one-inside', 'one-link']) {
      await drag(page, id, 60);
      await release();
      await page.evaluate(() => probe.wait(50));
      expect(await page.evaluate(() => [app.logged, location.hash])).toEqual([[], '']);
      near(await offset(page, 'one'), await width(page, 'one-start'));
      await page.focus('#one');
      await page.keyboard.press('Escape');
      await way(page, 'one');
    }
    await page.click('#one-inside');
    await page.click('#one-link');
    expect(await page.evaluate(() => app.logged)).toEqual(['inside one', 'link one']);
  });

  // A menu opens as the mouse goes down, before anyone can tell a swipe from a press.
  it('closes a menu that the press of a swipe opened, and leaves one that a click opens', async () => {
    const page = await open();
    const menu = () => page.evaluate(() => [app.menu, probe.at('menu-trigger').getAttribute('aria-expanded')]);
    await drag(page, 'menu-trigger', -60);
    expect(await menu()).toEqual([[true, false], 'false']);
    await release();
    near(await offset(page, 'menu'), -(await width(page, 'menu-end')));
    expect(await menu()).toEqual([[true, false], 'false']);
    await page.mouse.click(5, 5);
    await way(page, 'menu');
    await page.click('#menu-trigger');
    await page.waitForFunction(() => probe.at('menu-trigger').getAttribute('aria-expanded') === 'true');
    // A menu that closes again does so at once.
    await page.evaluate(() => probe.wait(200));
    expect(await menu()).toEqual([[true, false, true], 'true']);
  });

  it('gives an action room for a finger, however short its text', async () => {
    const page = await open();
    await page.evaluate(() => app.label.set('i'));
    expect(await width(page, 'one-keep')).toBe(48);
  });

  it('leaves a drag in a text field to the field, and one down the page to the page', async () => {
    const page = await open();
    await drag(page, 'one-input', 60);
    await release();
    expect(await offset(page, 'one')).toBe(0);
    const { x, y } = await page.evaluate(() => probe.at('two-content').getBoundingClientRect().toJSON());
    hand = await grab(page, { x: x + 250, y: y + 10 });
    await hand.move(10, 40);
    await hand.move(-80);
    expect(await offset(page, 'two')).toBe(0);
    await hand.release();
    expect(await page.evaluate(() => getComputedStyle(probe.at('two')).touchAction)).toBe('pan-y pinch-zoom');
  });

  it('closes on a press on its content and on one elsewhere', async () => {
    const page = await open();
    const row = await page.evaluate(() => probe.box('one'));
    for (const [x, y] of [[row.x + 100, row.y + 20], [5, 5]] as const) {
      await drag(page, 'one-content', -80);
      await release();
      await way(page, 'one');
      await page.mouse.click(x, y);
      expect(await offset(page, 'one')).toBe(0);
    }
  });

  it('opens and closes with a button of its content, which shows the actions', async () => {
    const page = await open();
    await page.click('#one-more');
    near(await offset(page, 'one'), -(await width(page, 'one-end')));
    expect(await focused(page)).toBe('one-keep');
    await page.click('#one-more');
    expect(await offset(page, 'one')).toBe(0);
    expect(await focused(page)).toBe('one');
    expect(await page.evaluate(() => app.changes)).toEqual(['end:imperative:programmatic', 'null:outside-press:mouse']);
  });

  it('moves focus to the next row when the action took the row away, and to the last one at the end', async () => {
    const page = await open();
    for (const [from, to] of [['two', 'three'], ['three', 'one']] as const) {
      await page.focus(`#${from}`);
      await page.keyboard.press('ArrowLeft');
      expect(await focused(page)).toBe(`${from}-keep`);
      await page.keyboard.press('ArrowRight');
      expect(await focused(page)).toBe(`${from}-delete`);
      await page.keyboard.press('Enter');
      await page.waitForFunction((to) => document.activeElement?.id === to, to);
    }
    expect(await page.evaluate(() => app.names())).toEqual(['one']);
    expect(await page.evaluate(() => app.changes[0])).toBe('end:list-navigation:keyboard');
  });

  it('closes the space of a row that leaves, with no jump at the end: the demo of the docs', async () => {
    const page = await open({ speed: 4 });
    const seen = await page.evaluate(() => {
      const row = (name: string) => probe.at('exit').querySelector<HTMLElement>(`[aria-label="${name}"]`)!;
      const last = row('Logo.svg');
      const places = probe.rest(() => Math.round(last.getBoundingClientRect().y));
      row('Contract.pdf').querySelector<HTMLElement>('[aria-label^="Delete"]')!.click();
      return places;
    });
    const way = seen[0]! - seen.at(-1)!;
    expect(way).toBeGreaterThan(20);
    expect(Math.max(...seen.slice(1).map((place, index) => seen[index]! - place))).toBeLessThan(way / 2);
  });

  it('is in place at load with no glide, and follows a new size of the actions at once', async () => {
    const page = await open();
    near(await offset(page, 'open'), await width(page, 'open-start'));
    expect(await page.evaluate(() => probe.transitions('open-content'))).toEqual([]);
    await page.evaluate(() => app.label.set('Keep it for later'));
    near(await offset(page, 'open'), await width(page, 'open-start'));
    expect(await page.evaluate(() => probe.transitions('open-content'))).toEqual([]);
  });

  it('glides when the app opens it through its input', async () => {
    const page = await open({ speed: 6 });
    const seen = await way(page, 'bound', () => page.evaluate(() => app.side.set('end')));
    near(seen.at(-1)!, -(await width(page, 'bound-end')));
    expect(seen.length).toBeGreaterThan(3);
    // The app says it is open, so a press elsewhere only asks to close it.
    await page.click('#after');
    near(await offset(page, 'bound'), -(await width(page, 'bound-end')));
  });

  it.each(['reduced', 'none', 'system'] as const)('follows the pointer and then jumps: %s', async (motion) => {
    const page = await open(motion === 'system' ? { system: 'reduce' } : { motion });
    await drag(page, 'one-content', 30);
    near(await offset(page, 'one'), 30);
    const room = await width(page, 'one-start');
    const seen = await way(page, 'one', release);
    expect(seen.every((at) => [30, room].some((end) => Math.abs(at - end) < 0.6))).toBe(true);
    near(seen.at(-1)!, room);
  });
});
