// A row that swipes, with a real mouse. jsdom has no layout, so in the specs of the component every
// group is as wide as the stub says and nothing moves.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { press } from './finger';
import { grab, watch, type Hand } from './hand';
import { buildPage, describeMotion } from './harness';
import type { App } from './pages/swipe-actions';

declare const app: App;

const source = () =>
  buildPage('swipe-actions', [
    'projects/registry/styles/ui-sdk-nova/ui/swipe-actions/swipe-actions.ts',
    'projects/docs/src/app/examples/swipe-actions/exit-demo.ts',
    'projects/docs/src/app/examples/swipe-actions/reveal-demo.ts',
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

describeMotion('swipe actions', source, ({ engine, open }) => {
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

  it('goes on at the speed of the finger, and at none after a stop', async () => {
    const page = await open({ speed: 6 });
    const room = await width(page, 'one-end');
    const farthest = async (letGo: () => Promise<void>) => {
      hand = await grab(page, 'one-content');
      await hand.move(-80, 0, { ms: 80 });
      const seen = await way(page, 'one', letGo);
      near(seen.at(-1)!, -room);
      await page.focus('#one');
      await page.keyboard.press('Escape');
      await way(page, 'one');
      return -Math.min(...seen);
    };
    near(await farthest(release), room);
    expect(await farthest(() => hand.release())).toBeGreaterThan(room + 20);
  });

  it('runs the action for a fast flick past the actions, and not for a slow one', async () => {
    const page = await open();
    await page.evaluate(() => app.stays.set(true));
    await drag(page, 'one-content', -150);
    await hand.wait(200);
    await hand.move(-20, 0, { ms: 400 });
    expect(await page.evaluate(() => probe.at('one-end').hasAttribute('data-full'))).toBe(false);
    await hand.release();
    near(await offset(page, 'one'), -(await width(page, 'one-end')));
    await page.focus('#one');
    await page.keyboard.press('Escape');
    await way(page, 'one');
    expect(await page.evaluate(() => app.logged)).toEqual([]);

    await drag(page, 'one-content', -150);
    await hand.wait(200);
    await hand.move(-24, 0, { ms: 16 });
    await hand.release();
    await way(page, 'one');
    expect(await page.evaluate(() => app.logged)).toEqual(['delete one']);
  });

  it('cancels a full swipe that is flicked home, although it is still far enough', async () => {
    const page = await open();
    await drag(page, 'one-content', -240);
    await hand.wait(200);
    await hand.move(24, 0, { ms: 16 });
    expect(await page.evaluate(() => probe.at('one-end').hasAttribute('data-full'))).toBe(true);
    await hand.release();
    expect(await offset(page, 'one')).toBe(0);
    expect(await page.evaluate(() => app.logged)).toEqual([]);
  });

  it('keeps a full swipe armed until it has come back 20px', async () => {
    const page = await open();
    const line = 0.6 * (await width(page, 'one'));
    let at = 0;
    const armed = async (to: number) => {
      if (at) await hand.move(at - to);
      else await drag(page, 'one-content', -to);
      at = to;
      return page.evaluate(() => probe.at('one-end').hasAttribute('data-full'));
    };
    const seen = [];
    for (const to of [line - 4, line + 2, line - 16, line - 24, line - 4, line + 2]) seen.push(await armed(to));
    expect(seen).toEqual([false, true, true, false, false, true]);
    await hand.move(line);
    await release();
  });

  it.each(['ltr', 'rtl'] as const)('shares the width it uncovers between the actions, and gives them their own back: %s', async (dir) => {
    const page = await open({ dir });
    const sign = dir === 'ltr' ? 1 : -1;
    const boxes = () =>
      page.evaluate(() => {
        const row = probe.at('one').getBoundingClientRect();
        const ltr = document.documentElement.dir !== 'rtl';
        const all = ['one-keep', 'one-delete'].map((id) => probe.at(id).getBoundingClientRect());
        // From the edge of the row to the far side of the outer and the inner action.
        return { room: all.map((box) => (ltr ? row.right - box.left : box.right - row.left)), widths: all.map(({ width }) => width) };
      });
    const rest = await (async () => {
      await drag(page, 'one-content', -sign * 80);
      await release();
      await way(page, 'one');
      return (await boxes()).widths;
    })();
    await page.focus('#one');
    await page.keyboard.press('Escape');
    await way(page, 'one');

    await drag(page, 'one-content', -sign * 60);
    const some = await boxes();
    expect(some.room[0]).toBeCloseTo(60 - 4, 0);
    expect(some.widths.every((width, at) => width > 0 && width < rest[at]!)).toBe(true);
    await hand.move(-sign * 110);
    const more = await boxes();
    expect(more.room[0]).toBeCloseTo(170 - 4, 0);
    expect(more.widths.every((width, at) => width > rest[at]!)).toBe(true);
    await release();
    await way(page, 'one');
    expect((await boxes()).widths).toEqual(rest);
  });

  it('brings the icon of an action in before its text', async () => {
    const page = await open({ viewport: { width: 900, height: 1200 } });
    const row = await page.evaluate(() => {
      const { x, y, width } = document.querySelector('#reveal [data-slot="swipe-actions"]')!.getBoundingClientRect();
      return { x: x + width / 2, y: y + 10 };
    });
    const look = () =>
      page.evaluate(() => {
        const action = document.querySelector('#reveal [data-side="end"] button')!;
        const alpha = /\/ ([\d.]+)\)$/.exec(getComputedStyle(action).webkitTextFillColor)?.[1];
        return { icon: Number(getComputedStyle(action.querySelector('svg')!).opacity), text: alpha === undefined ? 1 : Number(alpha) };
      });
    const room = await page.evaluate(() => document.querySelector('#reveal [data-side="end"]')!.getBoundingClientRect().width);
    hand = await grab(page, row);
    const seen = [];
    let at = 0;
    for (const part of [0.2, 0.6, 0.92, 1]) {
      await hand.move(at - part * room);
      at = part * room;
      seen.push(await look());
    }
    expect(seen[0]).toEqual({ icon: 0, text: 0 });
    expect(seen[1]!.icon).toBeGreaterThan(0.4);
    expect(seen[1]!.text).toBe(0);
    expect(seen[2]!.icon).toBe(1);
    expect(seen[2]!.text).toBeGreaterThan(0.4);
    expect(seen[2]!.text).toBeLessThan(1);
    expect(seen[3]).toEqual({ icon: 1, text: 1 });
    await release();
  });

  it('catches a row that still settles where it is, and lets it go on', async () => {
    const page = await open({ speed: 12 });
    const room = await width(page, 'one-end');
    await drag(page, 'one-content', -70);
    await release();
    // Halfway to its place.
    await page.waitForFunction((to) => probe.box('one-content').x - probe.box('one').x < to, -80);
    hand = await grab(page, 'one-content');
    const caught = await page.evaluate(() => probe.record(() => probe.box('one-content').x - probe.box('one').x, 150));
    expect(new Set(caught).size).toBe(1);
    expect(caught[0]).toBeLessThan(-79);
    expect(caught[0]).toBeGreaterThan(-room + 1);
    await hand.move(-12);
    near(await offset(page, 'one'), caught[0]! - 12);
    const seen = await way(page, 'one', release);
    expect(seen.length).toBeGreaterThan(3);
    near(seen.at(-1)!, -room);
  });

  it('takes the content of a removed row away before its height closes: the demo of the docs', async () => {
    const page = await open({ speed: 4 });
    await page.locator('#exit [aria-label="Contract.pdf"]').focus();
    await page.keyboard.press('ArrowLeft');
    await page.evaluate(() => probe.rest(() => document.querySelector('#exit [aria-label="Contract.pdf"] [data-slot="swipe-actions-content"]')!.getBoundingClientRect().x));
    const seen = await page.evaluate(() => {
      const row = probe.at('exit').querySelector<HTMLElement>('[aria-label="Contract.pdf"]')!;
      const [item, content] = [row.closest('li')!, row.querySelector('[data-slot="swipe-actions-content"]')!];
      const places = probe.rest(() => [item.getBoundingClientRect().height, (row.getBoundingClientRect().x - content.getBoundingClientRect().x) / (row.offsetWidth || 1)] as const);
      row.querySelector<HTMLElement>('[aria-label^="Delete"]')!.click();
      return places;
    });
    const full = seen[0]![0];
    const still = seen.filter(([height]) => height > full - 1);
    expect(still.length).toBeGreaterThan(3);
    expect(Math.max(...still.map(([, out]) => out))).toBeGreaterThan(0.6);
    expect(seen.at(-1)![0]).toBeLessThan(1);
  });

  it('shakes the phone once as a swipe by touch arms, and for no mouse', async () => {
    const page = await open({
      before: () => {
        const shakes: unknown[] = [];
        Object.assign(globalThis, { shakes });
        Object.defineProperty(navigator, 'vibrate', { value: (ms: unknown) => shakes.push(ms), configurable: true });
      },
    });
    const shakes = () => page.evaluate(() => (globalThis as unknown as { shakes: unknown[] }).shakes);
    await page.evaluate(() => app.stays.set(true));
    await drag(page, 'one-content', -230);
    await hand.move(200);
    await release();
    expect(await shakes()).toEqual([]);
    const finger = await press(page, engine, 'touch', 'two-content');
    await finger.move(-150);
    expect(await shakes()).toEqual([]);
    await finger.move(-80);
    expect(await shakes()).toEqual([8]);
    await finger.release();
    await way(page, 'two');
    expect(await shakes()).toEqual([8]);
    expect(await page.evaluate(() => app.logged)).toEqual(['delete two']);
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
