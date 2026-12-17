// The gestures of `@/lib/gesture` under a finger and a pen, on what an app puts inside them: the card
// of a card stack, `t0Drag`, `t0Scrub` and the hold of a hold-to-confirm button. And a drawer with a
// list longer than its sheet. `finger.ts` says which pointer each engine can be sent.
//
// A browser gives a finger to the element it goes down on. A gesture that took that for an element
// which had taken the pointer never began from a child, and one that left it out began under a
// signature pad too.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { middle, press, real, tap, touchPage, type Pointer } from './finger';
import { grab } from './hand';
import { buildPage, describeMotion, type Engine } from './harness';
import type { App } from './pages/touch';

declare const app: App;

const ui = (name: string) => `projects/registry/styles/ui-sdk-nova/ui/${name}/${name}.ts`;
const source = () => buildPage('touch', ['button', 'card-stack', 'drawer', 'hold-to-confirm', 'signature-pad', 'slider'].map(ui));

const POINTERS: readonly Pointer[] = ['mouse', 'touch', 'pen'];
/** The pointers the browser itself can tap with. Playwright has no pen for WebKit. */
const taps = (engine: Engine) => POINTERS.filter((pointer) => engine === 'chromium' || pointer !== 'pen');
const PHONE = { viewport: { width: 400, height: 900 } };

/** How far the element is from its place, along x. */
const moved = (page: Page, id: string) => page.evaluate((id) => parseFloat(getComputedStyle(probe.at(id)).translate) || 0, id);
const rests = (page: Page, id: string) => page.evaluate((id) => probe.rest(() => parseFloat(getComputedStyle(probe.at(id)).translate) || 0), id);
/** What the page heard: the cards that left, the clicks, the drags of the panel and the address. */
const heard = (page: Page) => page.evaluate(() => ({ events: app.events, clicks: app.clicks, starts: app.starts, hash: location.hash }));
const QUIET = { events: [], clicks: [], starts: [], hash: '' };
/** The gestures of this file that follow a pointer now. A slider inside a card has `data-dragging` of its own. */
const dragging = (page: Page) =>
  page.evaluate(() => ['a', 'stack', 'panel', 'scrub'].filter((id) => probe.at(id).matches('[data-dragging], [data-scrubbing]')));

/** The page for a tap of this pointer, and what closes it. */
async function forTap(open: () => Promise<Page>, engine: Engine, pointer: Pointer) {
  const first = await open();
  if (pointer !== 'touch' || engine === 'chromium') return { page: first, close: async () => {} };
  const page = await touchPage(first);
  return { page, close: () => page.context().close() };
}

describeMotion('touch', source, ({ engine, open }) => {
  const phone = () => open(PHONE);

  for (const pointer of POINTERS) {
    const sent = real(engine, pointer) ? pointer : `model of a ${pointer}`;

    it.each(['a-text', 'a-button', 'a-link'])(`card stack: a ${sent} that lands on %s takes the card away, and clicks nothing`, async (child) => {
      const page = await phone();
      const finger = await press(page, engine, pointer, child);
      await finger.move(240, 12);
      expect(await moved(page, 'a')).toBeGreaterThan(200);
      await finger.release();
      await rests(page, 'b');
      // ui-sdk reads the kind of pointer from an event of the browser alone.
      expect(await heard(page)).toEqual({ ...QUIET, events: [`a right swipe ${real(engine, pointer) ? pointer : 'programmatic'}`] });
      expect(await page.evaluate(() => [scrollX, scrollY])).toEqual([0, 0]);
    });

    it(`card stack: a ${sent} on a field, a slider or a signature pad inside the card leaves the card where it is`, async () => {
      const page = await phone();
      for (const [child, by] of [['a-input', 120], ['a-thumb', 60], ['a-track', 60], ['a-pad', 60]] as const) {
        const finger = await press(page, engine, pointer, child);
        await finger.move(by, 0, 6);
        expect([child, await moved(page, 'a'), await dragging(page)]).toEqual([child, 0, []]);
        await finger.release();
      }
      expect(await page.evaluate(() => [Number(app.volume()) > 20, app.signature()?.strokes.length])).toEqual([true, 1]);
      expect(await heard(page)).toEqual(QUIET);
    });

    it(`t0Drag: a ${sent} that lands on a child moves the panel, and leaves a drag of ui-sdk inside it alone`, async () => {
      const page = await phone();
      for (const [child, at] of [['panel-text', 56], ['panel-button', 112]] as const) {
        const finger = await press(page, engine, pointer, child);
        await finger.move(60);
        expect([child, await moved(page, 'panel')]).toEqual([child, at]);
        await finger.release();
      }
      expect(await heard(page)).toEqual({ ...QUIET, starts: ['panel', 'panel'] });

      const finger = await press(page, engine, pointer, 'panel-core');
      await finger.move(40);
      expect(await page.evaluate(() => app.followed())).toBeGreaterThan(30);
      expect([await moved(page, 'panel'), (await heard(page)).starts.length]).toEqual([112, 2]);
      await finger.release();
    });

    it(`t0Scrub: a ${sent} that lands on a child changes the value`, async () => {
      const page = await phone();
      const finger = await press(page, engine, pointer, 'scrub-text');
      await finger.move(40);
      expect(await dragging(page)).toEqual(['scrub']);
      await finger.release();
      expect(await page.evaluate(() => app.opacity())).toBeGreaterThan(60);
    });

    it(`hold to confirm: a ${sent} that holds its text confirms once`, async () => {
      const page = await phone();
      const finger = await press(page, engine, pointer, 'hold-text');
      await page.waitForFunction(() => app.holds.length > 0);
      await finger.release();
      expect(await page.evaluate(() => app.holds)).toEqual(['confirm']);
    });
  }

  it.each(taps(engine))('a tap of the browser reaches the button, the link and the field inside a gesture, and starts none: %s', async (pointer) => {
    const { page, close } = await forTap(phone, engine, pointer);
    try {
      for (const id of ['a-button', 'panel-button', 'a-link', 'a-input', 'scrub-text', 'hold-text']) await tap(page, engine, pointer, id);
      await tap(page, engine, pointer, 'a-input');
      expect(await page.evaluate(() => document.activeElement?.id)).toBe('a-input');
      expect(await heard(page)).toEqual({ ...QUIET, clicks: ['button', 'panel'], hash: '#linked' });
      expect(await page.evaluate(() => [app.opacity(), app.holds.includes('confirm')])).toEqual([50, false]);
      expect([await moved(page, 'a'), await moved(page, 'panel'), await dragging(page)]).toEqual([0, 0, []]);
    } finally {
      await close();
    }
  });

  // What the gesture does about it is in `free` of gesture.ts. This holds that both engines give a
  // finger to the element under it, and that the gesture has given it back when the page hears the press.
  it('gives the pointer of a finger back before the page hears the press', async () => {
    const { page, close } = await forTap(phone, engine, 'touch');
    try {
      await page.evaluate(() => {
        const seen: unknown[] = [];
        Object.assign(globalThis, { seen });
        const held = (event: PointerEvent) => (event.target as Element).hasPointerCapture(event.pointerId);
        addEventListener('pointerdown', (event) => seen.push([(event.target as Element).id, event.pointerType, 'given', held(event)]), true);
        addEventListener('pointerdown', (event) => seen.push([(event.target as Element).id, event.pointerType, 'kept', held(event)]));
      });
      for (const id of ['a-button', 'scrub-text', 'a-input', 'open']) await tap(page, engine, 'touch', id);
      expect(await page.evaluate(() => (globalThis as unknown as { seen: unknown[] }).seen)).toEqual(
                // No engine gives a finger to a field. The last one is a button outside every gesture.
        [['a-button', true, false], ['scrub-text', true, false], ['a-input', false, false], ['open', true, true]].flatMap(([id, given, kept]) => [
          [id, 'touch', 'given', given],
          [id, 'touch', 'kept', kept],
        ]),
      );
    } finally {
      await close();
    }
  });

  // The fingers below scroll, which only a finger of the browser does.
  it.skipIf(engine !== 'chromium')('card stack: a finger scrolls a list and a strip inside the card, and the card stays', async () => {
    const page = await phone();
    let finger = await press(page, engine, 'touch', 'a-list');
    await finger.move(4, -48);
    expect([await page.evaluate(() => probe.at('a-list').scrollTop > 20), await moved(page, 'a')]).toEqual([true, 0]);
    await finger.release();

    finger = await press(page, engine, 'touch', 'a-strip');
    const places = page.evaluate(() => probe.record(() => parseFloat(getComputedStyle(probe.at('a')).translate) || 0, 600));
    await finger.move(-120, 4);
    expect(await page.evaluate(() => probe.at('a-strip').scrollLeft > 60)).toBe(true);
    await finger.release();
    expect((await places).filter((at) => at !== 0)).toEqual([]);
    expect(await heard(page)).toEqual(QUIET);

    // The browser takes a finger that moves sideways on the list too, though the list has nothing to
    // show that way: its `overflow-x` is `auto`. With `touch-action: pan-y` the finger has the card.
    await page.evaluate(() => (probe.at('a-list').scrollTop = 0));
    finger = await press(page, engine, 'touch', 'a-list');
    const still = page.evaluate(() => probe.record(() => parseFloat(getComputedStyle(probe.at('a')).translate) || 0, 600));
    await finger.move(120, 6);
    await finger.release();
    expect((await still).filter((at) => at !== 0)).toEqual([]);

    await page.evaluate(() => (probe.at('a-list').style.touchAction = 'pan-y'));
    finger = await press(page, engine, 'touch', 'a-list');
    await finger.move(240, 12);
    expect(await moved(page, 'a')).toBeGreaterThan(200);
    await finger.release();
    await rests(page, 'b');
    expect((await heard(page)).events).toEqual(['a right swipe touch']);
  });

  it.skipIf(engine !== 'chromium')('a finger that moves down on a card or on a scrub scrolls the page, and moves neither', async () => {
    const page = await open({ viewport: { width: 400, height: 500 } });
    for (const id of ['a-text', 'scrub-text']) {
      const before = await page.evaluate(() => scrollY);
      const finger = await press(page, engine, 'touch', id);
      await finger.move(4, -80);
      expect([id, (await page.evaluate(() => scrollY)) > before + 40, await moved(page, 'a'), await dragging(page)]).toEqual([id, true, 0, []]);
      await finger.release();
      await page.evaluate(() => (scrollTo(0, 0), probe.drawn()));
    }
    expect(await page.evaluate(() => [app.opacity(), app.events])).toEqual([50, []]);
  });

  it('card stack: a mouse drags the card from a list and from a strip inside it, as it did', async () => {
    const page = await phone();
    for (const child of ['a-list', 'a-strip']) {
      const hand = await grab(page, child);
      await hand.move(60);
      expect([child, await moved(page, 'a')]).toEqual([child, 56]);
      // A release with no speed, so the card goes home on the busiest machine too.
      await hand.wait(200);
      await hand.release();
      await rests(page, 'a');
    }
    expect(await page.evaluate(() => [probe.at('a-list').scrollTop, probe.at('a-strip').scrollLeft, app.events])).toEqual([0, 0, []]);
  });

  // Drawer -------------------------------------------------------------------------------------------

  const sheet = (page: Page) => page.evaluate(() => Math.round(probe.box('sheet').y));
  const scrolled = (page: Page, to?: number) =>
    page.evaluate((to) => {
      if (to !== undefined) probe.at('rows').scrollTop = to;
      return Math.round(probe.at('rows').scrollTop);
    }, to);
  async function openDrawer(page: Page): Promise<number> {
    await page.evaluate(() => {
      app.open.set(true);
      return probe.rest(() => (probe.at('sheet').checkVisibility() ? probe.box('sheet').y : innerHeight));
    });
    return sheet(page);
  }

  // On a touch screen the sheet is in a scroller of ui-sdk, and the list is a scroller inside the sheet.
  it.skipIf(engine !== 'chromium')('drawer: a finger scrolls the list in the sheet, and moves the sheet only from the top of the list', async () => {
    const page = await phone();
    const home = await openDrawer(page);
    const at = await middle(page, 'rows');

    let finger = await press(page, engine, 'touch', at);
    await finger.move(0, -160);
    expect([(await scrolled(page)) > 100, await sheet(page)]).toEqual([true, home]);
    await finger.release();

    // In the middle of the list a finger that moves down scrolls the list back.
    await scrolled(page, 300);
    await page.evaluate(() => probe.drawn());
    finger = await press(page, engine, 'touch', at);
    await finger.move(0, 120);
    const back = await scrolled(page);
    expect([back < 250 && back > 100, await sheet(page)]).toEqual([true, home]);
    await finger.release();

    await scrolled(page, 0);
    await page.evaluate(() => probe.drawn());
    finger = await press(page, engine, 'touch', at);
    await finger.move(0, 120);
    // The browser scrolls the sheet itself, and a slow machine may draw that some frames after the finger.
    const held = await page.evaluate(() => probe.rest(() => probe.box('sheet').y));
    expect(await scrolled(page)).toBe(0);
    expect(held.at(-1), `the sheet from ${home}, with the finger held: ${held}`).toBeGreaterThan(home + 60);
    await finger.release();
  });

  it.skipIf(engine !== 'chromium')('drawer: a finger on the title moves the sheet', async () => {
    const page = await phone();
    const home = await openDrawer(page);
    const finger = await press(page, engine, 'touch', 'title');
    await finger.move(0, 120);
    expect((await sheet(page)) > home + 60).toBe(true);
    await finger.release();
  });

  // No engine but Chromium can be sent a finger that scrolls. A wheel goes the same way: to the list
  // first, and on to the scroller of the sheet where the list has no more to give.
  it('drawer: a wheel scrolls the list in the sheet, and moves the sheet only from the top of the list', async () => {
    const page = await phone();
    const home = await openDrawer(page);
    const { x, y } = await middle(page, 'rows');
    await page.mouse.move(x, y);
    await page.mouse.wheel(0, 200);
    await page.waitForFunction(() => probe.at('rows').scrollTop > 100);
    expect(await sheet(page)).toBe(home);

    await scrolled(page, 0);
    await page.evaluate(() => probe.drawn());
    const places = page.evaluate(() => probe.record(() => Math.round(probe.box('sheet').y), 800));
    await page.mouse.wheel(0, -60);
    expect(Math.max(...(await places))).toBeGreaterThan(home + 20);
    expect(await scrolled(page)).toBe(0);
  });
});
