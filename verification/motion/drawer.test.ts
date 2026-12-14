// How the sheet of a drawer moves at each motion level. ui-sdk plays the move as an animation of
// `translate`, which jsdom does not have, so the specs of the component see no motion at all.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { grab, watch } from './hand';
import { buildPage, describeMotion, type OpenOptions } from './harness';
import type { App } from './pages/drawer';

declare const app: App;

const UI = 'projects/registry/styles/ui-sdk-nova/ui';
const source = () => buildPage('drawer', ['drawer/drawer.ts', 'button/button.ts'].map((file) => `${UI}/${file}`));

const STILL: readonly (readonly [string, OpenOptions])[] = [
  ['level none', { motion: 'none' }],
  ['data-motion="reduced"', { motion: 'reduced' }],
];

const WAYS = [['pointer', 'bottom'], ['pointer', 'right'], ['scroll-snap', 'bottom']] as const;

/**
 * Each place of the sheet, along the axis it moves on, from a press on `id` until it rests. A closed
 * sheet is at the edge of the screen: hidden, or waiting somewhere past it.
 */
const placesAfter = (page: Page, id: string) =>
  page.evaluate(async (id) => {
    const reading = probe.rest(() => {
      const [place, edge] = app.side() === 'bottom' ? [probe.box('sheet').y, innerHeight] : [probe.box('sheet').x, innerWidth];
      return probe.at('sheet').checkVisibility() ? Math.min(place, edge) : edge;
    });
    probe.at(id).click();
    const places = await reading;
    if (places.length < 2) throw new Error(`#${id} did not move the sheet.`);
    return places;
  }, id);
/** How long the move that a press on `id` starts takes, in ms. */
const timeOf = (page: Page, id: string) =>
  page.evaluate(async (id) => {
    const moving = () => probe.at('sheet').getAnimations().filter((one) => !(one instanceof CSSTransition) && one.playState !== 'finished');
    probe.at(id).click();
    while (!moving().length) await probe.drawn();
    const time = Number(moving()[0]!.effect!.getTiming().duration);
    await probe.rest(() => probe.box('sheet').y);
    return time;
  }, id);
const between = (places: readonly number[]) => places.filter((at) => at !== places[0] && at !== places.at(-1));
/**
 * A jump is an animation of 1 ms, the shortest ui-sdk plays, and a frame can fall inside it. So one
 * place in between is a jump too. A sheet that moves shows more than three.
 */
const jumps = (places: readonly number[], what = 'places') => expect(between(places).length, `${what}: ${places.join(', ')}`).toBeLessThanOrEqual(1);

describeMotion('drawer', source, ({ open }) => {
  it.each(['pointer', 'scroll-snap'] as const)('passes through the places in between, and never over its place, at every level: %s', async (driver) => {
    for (const motion of ['subtle', 'default', 'expressive'] as const) {
      const page = await open({ motion, speed: 6 });
      await page.evaluate((driver) => app.driver.set(driver), driver);
      for (const id of ['open', 'handle']) {
        const places = await placesAfter(page, id);
        const end = places.at(-1)!;
        expect(between(places).length, `${motion} ${id}`).toBeGreaterThan(3);
        // Up is a smaller place. A sheet above its place shows the page below its edge.
        expect(Math.min(...places), `${motion} ${id}`).toBeGreaterThan(end - 0.6);
      }
      expect(await page.evaluate(() => [app.snapPoint(), probe.at('sheet').dataset['driver']])).toEqual([0.6, driver]);
    }
  });

  it('takes longer at a higher level, and by its own physics as long as ui-sdk says', async () => {
    const times: number[] = [];
    for (const motion of ['subtle', 'default', 'expressive'] as const) times.push(await timeOf(await open({ motion }), 'open'));
    expect(times).toEqual([...times].sort((a, b) => a - b));
    expect(new Set(times).size).toBe(3);

    const slow = await open({ motion: 'default' });
    await slow.evaluate(() => app.physics.set({ response: 0.7 }));
    expect(await timeOf(slow, 'open')).toBeGreaterThan(times[1]! * 1.8);
    // What the user leaves out still comes from the level.
    const other = await open({ motion: 'subtle' });
    await other.evaluate(() => app.physics.set({ rubberBand: 1 }));
    expect(await timeOf(other, 'open')).toBe(times[0]);
  });

  it.each(STILL.flatMap(([name, options]) => WAYS.map((way) => [name, ...way, options] as const)))('opens, snaps and closes at once: %s, %s, %s', async (_name, driver, side, options) => {
    const page = await open(options);
    await page.evaluate(([driver, side]) => (app.driver.set(driver), app.side.set(side)), [driver, side] as const);
    // The sheet fills the height of a side, so it has one place there.
    for (const id of side === 'bottom' ? ['open', 'handle', 'close'] : ['open', 'close']) {
      jumps(await placesAfter(page, id), id);
    }
    expect(await page.evaluate(() => probe.at('sheet').checkVisibility())).toBe(false);
  });

  it.each(STILL)('jumps whatever physics the user passes, and after a drag and a refused Escape: %s', async (_name, options) => {
    const page = await open(options);
    await page.evaluate(() => (app.physics.set({ response: 2, dampingRatio: 0.5 }), app.dismissible.set(false)));
    jumps(await placesAfter(page, 'open'));

    const rests = (await page.evaluate(() => probe.box('sheet'))).y;
    expect(await watch(page, () => probe.box('sheet').y, () => page.keyboard.press('Escape'))).toEqual([rests]);

    const title = await page.evaluate(() => probe.box('title'));
    const hand = await grab(page, { x: title.x + title.width - 20, y: title.y + title.height / 2 });
    await hand.move(0, -150);
    // The sheet is under the pointer, and its release puts it on the snap point.
    expect((await page.evaluate(() => probe.box('sheet'))).y).toBeLessThan(rests - 100);
    const released = await watch(page, () => Math.round(probe.box('sheet').y), () => hand.release());
    expect(released.length).toBeLessThanOrEqual(2);
    expect(await page.evaluate(() => app.snapPoint())).toBe(0.6);
  });

  // On a touch screen the sheet is in a scroller, and a finger that goes down on its content scrolls it
  // along. A box in between that stops the scroll from passing on leaves the sheet where it is.
  it('follows a scroll that starts on its content, with the scroll-snap driver', async () => {
    const page = await open();
    await page.evaluate(() => app.driver.set('scroll-snap'));
    await placesAfter(page, 'open');
    const title = await page.evaluate(() => probe.box('title'));
    const rests = Math.round((await page.evaluate(() => probe.box('sheet'))).y);
    await page.mouse.move(title.x + title.width / 2, title.y + title.height / 2);
    const places = await watch(page, () => Math.round(probe.box('sheet').y), () => page.mouse.wheel(0, -60));
    expect(Math.max(...places), places.join(', ')).toBeGreaterThan(rests + 20);
  });

  it('follows the level of the element around it, and a level that changes', async () => {
    const page = await open({ motion: 'expressive', speed: 6 });
    const setAround = (level: string | null) =>
      page.evaluate(async (level) => {
        app.around.set(level);
        await probe.drawn();
        document.documentElement.dispatchEvent(new Event('t0-motion-change'));
        await probe.drawn();
      }, level);
    await setAround('none');
    jumps(await placesAfter(page, 'open'));
    await setAround(null);
    expect(between(await placesAfter(page, 'close')).length).toBeGreaterThan(3);
  });

  it("fades under the system's setting, as ui-sdk does", async () => {
    const page = await open({ system: 'reduce' });
    const opacities = await watch(page, () => Number(getComputedStyle(probe.at('sheet')).opacity), async () => {
      jumps(await placesAfter(page, 'open'));
    });
    expect(opacities.filter((opacity) => opacity > 0 && opacity < 1).length).toBeGreaterThan(0);
  });
});
