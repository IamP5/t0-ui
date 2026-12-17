// The quick look with the real stylesheet and real input: one surface between the card and the panel,
// the way back to where the card is now, a turn halfway, and a finger that pulls the panel down.
// jsdom has no layout, no animation and no touch.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { press, tap } from './finger';
import { buildPage, describeMotion } from './harness';
import type { App } from './pages/quick-look';

declare const app: App;

const source = () => buildPage('quick-look', ['quick-look', 'card', 'button'].map((name) => `projects/registry/styles/ui-sdk-nova/ui/${name}/${name}.ts`));
const log = (page: Page) => page.evaluate(() => app.log.splice(0));
const box = (page: Page, id: string) => page.evaluate((id) => probe.box(id), id);
const focused = (page: Page, id: string) => page.waitForFunction((id) => document.activeElement?.id === id, id);
const opened = (page: Page, name: string) => page.waitForFunction((name) => app.log.at(-1) === `${name} opened`, name);
const closed = (page: Page, name: string) => page.waitForFunction((name) => app.log.at(-1) === `${name} closed`, name);
const PHONE = { width: 390, height: 700 };

/** What a person sees of the card and the panel `name` in one frame. */
function look(name: string) {
  const [card, panel] = [probe.at(name), probe.at(`${name}-panel`)];
  const there = panel.getClientRects().length > 0;
  const surface = there ? panel : card;
  const text = (id: string) => {
    const range = document.createRange();
    range.selectNodeContents(probe.at(id));
    const { x, y, width, height } = range.getBoundingClientRect();
    return { x, y, width, height };
  };
  const { x, y, width, height } = surface.getBoundingClientRect();
  return {
    there,
    card: Number(getComputedStyle(card).opacity),
    panel: there ? Number(getComputedStyle(panel).opacity) : 0,
    x,
    y,
    width,
    height,
    title: text(there ? `${name}-panel-title` : `${name}-open`),
    body: there ? Number(getComputedStyle(probe.at(`${name}-body`)).opacity) : 0,
  };
}
type Look = ReturnType<typeof look>;

/** Reads the look in each frame while `act` runs and until all is at rest. */
async function watch(page: Page, name: string, act: () => Promise<unknown>): Promise<Look[]> {
  await page.evaluate(`globalThis.rolled = probe.roll(() => (${look})(${JSON.stringify(name)}))`);
  await act();
  return page.evaluate(`rolled.stop()`) as Promise<Look[]>;
}
const widthsOf = (frames: readonly Look[]) => frames.map(({ width }) => Math.round(width * 10) / 10);
const boxOf = ({ x, y, width, height }: Look) => [x, y, width, height];
const near = (a: readonly number[], b: readonly number[], by: number) => a.forEach((value, index) => expect(Math.abs(value - b[index]!), `${a} and ${b}`).toBeLessThanOrEqual(by));
const sorted = (values: readonly number[]) => [...values].sort((a, b) => a - b);
/** One surface: the card is out of its place for as long as the panel is there, and the two never show together. */
const isOneSurface = (frames: readonly Look[]) => frames.forEach(({ there, card, panel }) => expect([there, card, panel]).toEqual(there ? [true, 0, 1] : [false, 1, 0]));

describeMotion('quick look', source, ({ open, engine }) => {
  it.each(['ltr', 'rtl'] as const)('grows out of the card and shrinks into it, as one surface: %s', async (dir) => {
    const page = await open({ dir, speed: 3 });
    const card = await page.evaluate(`(${look})('b')`) as Look;
    const out = await watch(page, 'a', () => page.click('#a-open'));
    const start = out[0]!;
    isOneSurface(out);
    expect(out.length).toBeGreaterThan(10);
    near(boxOf(out[1]!), boxOf(start), 8);
    expect(widthsOf(out)).toEqual(sorted(widthsOf(out)));
    expect(out.at(-1)).toMatchObject({ x: 210, width: 480, body: 1 });
    // The title is the one of the card, goes to its place in the panel, and keeps its size.
    near([out[1]!.title.x, out[1]!.title.y], [start.title.x, start.title.y], 8);
    for (const { title } of out) near([title.width, title.height], [start.title.width, start.title.height], 1.5);

    const back = await watch(page, 'a', () => page.keyboard.press('Escape'));
    isOneSurface(back);
    expect(widthsOf(back)).toEqual(sorted(widthsOf(back)).reverse());
    near(boxOf(back.at(-1)!), boxOf(start), 0.01);
    near(boxOf(back.at(-2)!), boxOf(start), 4);
    // The others stay where they are, and no copy of the card is left.
    expect(await page.evaluate(`(${look})('b')`)).toEqual(card);
    expect(await page.evaluate(() => document.querySelectorAll('[data-quick-look-copy]').length)).toBe(0);
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
  });

  it('turns back halfway from the box and the speed it has, and again', async () => {
    const page = await open({ speed: 5 });
    // The width in each frame with the time of the frame, which `watch` cannot hold: it waits until nothing changes.
    await page.evaluate(() => {
      const drawn: [number, number][] = [];
      const read = () => {
        const panel = probe.at('a-panel');
        const surface = panel.getClientRects().length ? panel : probe.at('a');
        drawn.push([Number(document.timeline.currentTime), surface.getBoundingClientRect().width]);
        requestAnimationFrame(read);
      };
      requestAnimationFrame(read);
      Object.assign(globalThis, { drawn });
    });
    const seen = await watch(page, 'a', async () => {
      await page.click('#a-open');
      await page.waitForFunction(() => probe.box('a-panel').width > 360);
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => probe.box('a-panel').width < 340);
      // The place of the card is a button again as soon as the panel closes.
      await page.mouse.click(40, 220);
    });
    isOneSurface(seen);
    const widths = seen.map(({ width }) => width);
    // No frame is further from the one before than the motion goes in that time. A busy machine drops frames.
    const drawn = (await page.evaluate('drawn')) as [number, number][];
    const steps = drawn.slice(1).map(([time, width], index) => Math.abs(width - drawn[index]![1]) / Math.max(1, (time - drawn[index]![0]) / (1000 / 60)));
    const worst = steps.indexOf(Math.max(...steps));
    expect(Math.max(...steps), `${engine}: ${JSON.stringify(drawn.slice(Math.max(0, worst - 4), worst + 5))}`).toBeLessThan(30);
    const top = widths.findIndex((width, index) => index > 0 && width > widths[index + 1]!);
    expect(widths[top]).toBeGreaterThan(360);
    expect(widths[top]).toBeLessThan(470);
    expect(widths.at(-1)).toBe(480);
    expect((await log(page)).filter((line) => / /.test(line))).toEqual(['a opens', 'a closes', 'a opens', 'a opened']);
  });

  // Chromium rounds the start time of an animation that is set back, and in one close of seven it is a
  // hair before the clock. ui-sdk takes that for an animation that was there before, and does not wait.
  it('shrinks into the card from halfway also when the browser rounds the start of the motion down', async () => {
    const page = await open({
      speed: 5,
      before: () => {
        const clock = Object.getOwnPropertyDescriptor(AnimationTimeline.prototype, 'currentTime')!;
        Object.defineProperty(AnimationTimeline.prototype, 'currentTime', { ...clock, get: () => Number(clock.get!.call(document.timeline)) + 1e-6 });
      },
    });
    const seen = await watch(page, 'a', async () => {
      await page.click('#a-open');
      await page.waitForFunction(() => probe.box('a-panel').width > 360);
      await page.keyboard.press('Escape');
      await closed(page, 'a');
    });
    isOneSurface(seen);
    const widths = widthsOf(seen);
    const way = widths.slice(widths.indexOf(Math.max(...widths)) + 1).filter((width) => width > widths.at(-1)! + 5 && width < 355);
    expect(way.length, `${widths}`).toBeGreaterThan(3);
  });

  it('returns to where the card is now, after a change of the page and during the close', async () => {
    const page = await open({ speed: 3 });
    await page.click('#c-open');
    await opened(page, 'c');
    await page.setViewportSize({ width: 700, height: 640 });
    await page.evaluate(() => app.above.set(90));
    await page.evaluate(() => scrollTo(0, 30));
    const seen = await watch(page, 'c', async () => {
      await page.keyboard.press('Escape');
      await page.waitForFunction(() => probe.box('c-panel').width < 440);
      await page.evaluate(() => scrollTo(0, 60));
    });
    isOneSurface(seen);
    near(boxOf(seen.at(-2)!), boxOf(seen.at(-1)!), 4);
  });

  it('gives focus, Escape, the press beside it and the return of focus to ui-sdk', async () => {
    const page = await open();
    await page.focus('#b-open');
    await focused(page, 'b-open');
    expect(await page.evaluate(() => getComputedStyle(probe.at('b')).outlineStyle)).toBe('solid');
    await page.keyboard.press('Enter');
    await opened(page, 'b');
    expect(await page.evaluate(() => probe.at('b-panel').contains(document.activeElement))).toBe(true);
    for (let step = 0; step < 8; step++) {
      await page.keyboard.press('Tab');
      expect(await page.evaluate(() => document.activeElement === document.body || probe.at('b-panel').contains(document.activeElement))).toBe(true);
    }
    await page.keyboard.press('Escape');
    await closed(page, 'b');
    await focused(page, 'b-open');
    await page.mouse.click(40, 200);
    await opened(page, 'a');
    await page.mouse.click(5, 5);
    await closed(page, 'a');
    await focused(page, 'a-open');
    expect((await log(page)).filter((line) => !/ /.test(line))).toEqual(['trigger-press', 'escape-key', 'trigger-press', 'outside-press']);
  });

  it('leaves a control of the card its own press', async () => {
    const page = await open();
    await page.click('#a-like');
    await page.click('#c-like');
    expect(await log(page)).toEqual(['a liked', 'c liked']);
    await page.mouse.click(60, 100);
    await opened(page, 'a');
  });

  it('scrolls what is taller than the window inside the panel', async () => {
    const page = await open({ viewport: { width: 900, height: 420 } });
    await page.click('#b-open');
    await opened(page, 'b');
    const panel = await box(page, 'b-panel');
    expect(panel.y).toBeGreaterThanOrEqual(11.9);
    expect(panel.height).toBeLessThanOrEqual(396.1);
    await page.mouse.move(450, 200);
    await page.mouse.wheel(0, 300);
    const scroller = '#b-panel [data-slot=quick-look-scroller]';
    await page.waitForFunction((scroller) => document.querySelector(scroller)!.scrollTop > 250, scroller);
    expect(await page.evaluate(() => scrollY)).toBe(0);
    expect(await page.getAttribute(scroller, 'tabindex')).toBe('0');
    const back = await watch(page, 'b', () => page.keyboard.press('Escape'));
    isOneSurface(back);
  });

  it('only fades under reduced motion, and does nothing in between at level none', async () => {
    const page = await open({ system: 'reduce', speed: 3 });
    for (const act of [() => page.click('#a-open'), () => page.keyboard.press('Escape')]) {
      const seen = (await watch(page, 'a', act)).filter(({ there }) => there);
      expect(new Set(seen.map((frame) => boxOf(frame).join())).size).toBe(1);
      const opacities = seen.map(({ panel }) => panel);
      expect(opacities.filter((opacity) => opacity > 0 && opacity < 1).length).toBeGreaterThan(2);
    }
    expect(await page.evaluate(() => getComputedStyle(probe.at('a')).opacity)).toBe('1');
    const still = await open({ motion: 'none' });
    expect(new Set((await watch(still, 'a', () => still.click('#a-open'))).map((frame) => boxOf(frame).join())).size).toBe(2);
    await still.keyboard.press('Escape');
    await closed(still, 'a');
    expect(await still.evaluate(() => getComputedStyle(probe.at('a')).opacity)).toBe('1');
  });

  it('flies for an app that holds `open` too, and stays when the app refuses a close', async () => {
    const page = await open({ speed: 3 });
    await page.evaluate(() => app.held.set(true));
    await page.waitForFunction(() => app.log.at(-1) === 'held true');
    const widths = (await page.evaluate(async () => {
      const seen = probe.rest(() => probe.box('held-panel').width);
      app.held.set(false);
      return await seen;
    })).filter(Boolean);
    expect(widths.length).toBeGreaterThan(10);
    expect(widths.at(-1)).toBeLessThan(245);
    await log(page);

    await page.click('#a-open');
    await opened(page, 'a');
    await page.evaluate(() => void (app.keeps = true));
    const seen = await watch(page, 'a', () => page.keyboard.press('Escape'));
    expect(new Set(seen.map((frame) => boxOf(frame).join())).size).toBe(1);
  });

  it('is nearly as wide as a phone, and keeps out of the safe areas', async () => {
    const page = await open({ viewport: PHONE });
    if (engine === 'chromium') {
      const devtools = await page.context().newCDPSession(page);
      await devtools.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: 50, bottom: 34, left: 0, right: 0 } });
    }
    await page.click('#b-open');
    await opened(page, 'b');
    const panel = await box(page, 'b-panel');
    expect([panel.x, panel.width]).toEqual([12, 366]);
    if (engine === 'chromium') expect([panel.y, panel.y + panel.height]).toEqual([62, 654]);
  });

  it('follows a finger down, goes back from a short pull and closes from a long one', async () => {
    const page = await open({ viewport: PHONE, speed: 2 });
    await page.click('#a-open');
    await opened(page, 'a');
    const rest = await box(page, 'a-panel');
    const finger = await press(page, engine, 'touch', 'a-panel-media');
    await finger.move(0, 60);
    const pulled = await box(page, 'a-panel');
    expect(pulled.y).toBeGreaterThan(rest.y + 40);
    expect(pulled.width).toBeLessThan(rest.width);
    expect(pulled.width / pulled.height).toBeCloseTo(rest.width / rest.height, 2);
    await finger.move(0, 0, 8);
    await finger.release();
    const settled = await watch(page, 'a', () => Promise.resolve());
    near(boxOf(settled.at(-1)!), [rest.x, rest.y, rest.width, rest.height], 0.1);
    expect(await page.evaluate(() => [probe.at('a-panel').style.translate, probe.at('a-panel').style.scale])).toEqual(['', '']);

    const long = await press(page, engine, 'touch', 'a-panel-media');
    await long.move(0, 200);
    await long.move(0, 0, 8);
    const seen = await watch(page, 'a', () => long.release());
    isOneSurface(seen);
    // It leaves from where the finger let go.
    near(boxOf(seen[1]!), boxOf(seen[0]!), 25);
    expect((await log(page)).slice(-3)).toEqual(['swipe', 'a closes', 'a closed']);
  });

  it('closes from a flick, and not when it is not dismissible', async () => {
    const page = await open({ viewport: PHONE });
    await page.click('#a-open');
    await opened(page, 'a');
    await page.evaluate(() => app.dismissible.set(false));
    for (const ends of ['refused swipe', 'a closed']) {
      await page.evaluate(() => (probe.hand.take(), probe.hand.pace(0.5)));
      const finger = await press(page, engine, 'touch', 'a-panel-media');
      await finger.move(0, 90, 4);
      await finger.release();
      await page.waitForFunction((ends) => app.log.at(-1) === ends, ends);
      await page.evaluate(() => probe.rest(() => probe.box('a-panel').y));
      await page.evaluate(() => app.dismissible.set(true));
    }
  });

  // Playwright has no finger of WebKit that scrolls.
  it.runIf(engine === 'chromium')('leaves a finger the scroll of the content, and its taps', async () => {
    const page = await open({ viewport: PHONE });
    await page.click('#b-open');
    await opened(page, 'b');
    const top = () => page.evaluate(() => document.querySelector('#b-panel [data-slot=quick-look-scroller]')!.scrollTop);
    const rest = await box(page, 'b-panel');
    const up = await press(page, engine, 'touch', { x: 195, y: 500 });
    await up.move(0, -200);
    await up.move(0, 0, 8);
    await up.release();
    const scrolled = await top();
    expect(scrolled).toBeGreaterThan(120);
    const down = await press(page, engine, 'touch', { x: 195, y: 300 });
    await down.move(0, 60);
    expect(await box(page, 'b-panel')).toEqual(rest);
    await down.release();
    await page.evaluate(() => document.querySelector('#b-panel [data-slot=quick-look-scroller]')!.scrollTo(0, 5000));
    await page.evaluate(() => probe.drawn());
    expect(await top()).toBeGreaterThan(scrolled);
    await tap(page, engine, 'touch', 'b-done');
    await closed(page, 'b');
  });
});
