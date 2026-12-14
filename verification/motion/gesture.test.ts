// `t0Drag` and `t0Hold` with a real mouse, the real `motion-follow` and the spring. jsdom has no
// pointer capture, no layout and no transition, so the spec dispatches the events one by one.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { grab, watch } from './hand';
import { describeMotion } from './harness';
import type { App } from './pages/gesture';

declare const app: App;

const left = (page: Page, id: string) => page.evaluate((id) => probe.box(id).x, id);
const rest = (page: Page, id: string) => page.evaluate((id) => probe.rest(() => probe.box(id).x), id);
/** Where the element is on each frame, from before `act` until it rests. */
const way = (page: Page, id: string, act: () => Promise<unknown>) => watch(page, (id: string) => probe.box(id).x, act, id);

describeMotion('gesture', 'gesture', ({ open }) => {
  it('follows the pointer from the edge of the slop, and stays where it is let go', async () => {
    const page = await open();
    const home = await left(page, 'photo');
    const hand = await grab(page, 'photo');
    await hand.move(3, 0, { steps: 1 });
    expect(await left(page, 'photo')).toBe(home);
    await hand.move(51);
    expect(await left(page, 'photo')).toBe(home + 50);
    await hand.release();
    expect((await rest(page, 'photo')).at(-1)).toBe(home + 50);
    expect(await page.evaluate(() => [app.clicks, app.settled])).toEqual([0, [50]]);
  });

  it('lets a press without a drag click what is inside', async () => {
    const page = await open();
    await page.click('#inside');
    expect(await page.evaluate(() => [app.clicks, app.ends.length])).toEqual([1, 0]);
  });

  it('throws to the snap point its speed would reach, and a slow release returns', async () => {
    const page = await open({ speed: 3 });
    const home = await left(page, 'card');
    let hand = await grab(page, 'card');
    await hand.move(80, 0, { ms: 60 });
    const thrown = await way(page, 'card', () => hand.release());
    expect(thrown.at(-1)).toBe(home + 250);
    expect(thrown.filter((at) => at > home + 85 && at < home + 245).length).toBeGreaterThan(1);

    hand = await grab(page, 'card');
    await hand.move(60, 0, { ms: 60 });
    await hand.wait(200);
    await hand.release();
    expect((await rest(page, 'card')).at(-1)).toBe(home + 250);

    const ends = await page.evaluate(() => app.ends.map(({ velocity, target, canceled }) => ({ velocity: velocity.x, target: target.x, canceled })));
    expect(ends[0]!.velocity).toBeGreaterThan(0.1);
    expect(ends[1]!.velocity).toBe(0);
    expect(ends.map(({ target, canceled }) => [target, canceled])).toEqual([[250, false], [250, false]]);
  });

  it('keeps the speed of the pointer on the way to a snap point', async () => {
    const page = await open({ speed: 3 });
    const home = await left(page, 'card');
    const hand = await grab(page, 'card');
    await hand.move(480, 0, { ms: 80 });
    const places = await way(page, 'card', () => hand.release());
    // Let go 24px before 500. From rest the spring would not pass it by a pixel.
    expect(Math.max(...places)).toBeGreaterThan(home + 500 + 3);
    expect(places.at(-1)).toBe(home + 500);
  });

  it('runs no transition of its own, also when the spring lets go', async () => {
    const page = await open();
    await page.evaluate(async () => {
      probe.at('card').focus();
      await probe.drawn();
    });
    await page.keyboard.press('End');
    await rest(page, 'card');
    await page.keyboard.press('Home');
    await rest(page, 'card');
    expect(await page.evaluate(() => [probe.transitions('card'), app.settled])).toEqual([[], [500, 0]]);
  });

  it('stretches past the edge of its bounds, and returns flush with it', async () => {
    const page = await open();
    // 500px of room, 20px from its edge and 100px wide.
    const home = await left(page, 'photo');
    const hand = await grab(page, 'photo');
    await hand.move(800);
    const pulled = (await left(page, 'photo')) - home;
    expect(pulled).toBeGreaterThan(372 + 20);
    expect(pulled).toBeLessThan(372 + 100);
    await hand.wait(150);
    await hand.release();
    expect((await rest(page, 'photo')).at(-1)).toBe(home + 372);
  });

  it.each(['reduced', 'none'] as const)('stops at the edge and jumps to a snap point: %s', async (motion) => {
    const page = await open({ motion });
    const home = { photo: await left(page, 'photo'), card: await left(page, 'card') };
    const hand = await grab(page, 'photo');
    await hand.move(800);
    expect((await left(page, 'photo')) - home.photo).toBe(372);
    await hand.release();
    const seen = await page.evaluate(async () => {
      probe.at('card').focus();
      const moved = probe.rest(() => probe.box('card').x);
      probe.at('card').dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true }));
      return moved;
    });
    expect(seen.every((at) => at === home.card || at === home.card + 500)).toBe(true);
    expect(seen.at(-1)).toBe(home.card + 500);
  });

  it('is caught in the middle of a settle, and holds still under the pointer', async () => {
    // Nothing waits for the end, so the way is as slow as the busiest machine needs.
    const page = await open({ speed: 40 });
    const home = await left(page, 'card');
    await page.focus('#card');
    await page.keyboard.press('End');
    await page.waitForFunction((home) => probe.box('card').x > home + 60, home);
    const { x, y } = await page.evaluate(() => {
      const { x, y, height } = probe.at('card').getBoundingClientRect();
      return { x: x + 90, y: y + height / 2 };
    });
    const hand = await grab(page, { x, y });
    await hand.move(5, 0, { steps: 1 });
    const held = await page.evaluate(() => probe.record(() => probe.box('card').x, 200));
    expect(await page.evaluate(() => probe.at('card').hasAttribute('data-dragging'))).toBe(true);
    const still = held.slice(2);
    expect(Math.max(...still) - Math.min(...still)).toBe(0);
    expect(still[0]).toBeGreaterThan(home + 60);
    expect(still[0]).toBeLessThan(home + 500);
    await hand.release();
  });

  it.each(['pointercancel', 'blur'] as const)('goes back to where the drag began when the pointer is lost: %s', async (how) => {
    const page = await open();
    const home = await left(page, 'card');
    await page.evaluate(() => {
      addEventListener('pointerdown', ({ pointerId }) => Object.assign(globalThis, { pointer: pointerId }), { capture: true });
    });
    const hand = await grab(page, 'card');
    // Nearer to the snap point at 250 than to the start, which a release here would go to.
    await hand.move(160);
    expect(await left(page, 'card')).toBe(home + 156);
    // Another element that takes the capture does not end the drag, because it hears the whole document.
    await page.evaluate(() => probe.at('card').releasePointerCapture((globalThis as unknown as { pointer: number }).pointer));
    await hand.move(10, 0, { steps: 1 });
    expect(await left(page, 'card')).toBe(home + 166);

    await page.evaluate((how) => {
      const { pointer } = globalThis as unknown as { pointer: number };
      if (how === 'blur') dispatchEvent(new Event('blur'));
      else probe.at('card').dispatchEvent(new PointerEvent('pointercancel', { pointerId: pointer, bubbles: true }));
    }, how);
    expect((await rest(page, 'card')).at(-1)).toBe(home);
    expect(await page.evaluate(() => app.ends.map(({ canceled, target }) => [canceled, target.x]))).toEqual([[true, 0]]);
    await hand.release();
  });

  it.each(['scrub', 'core', 'inner'] as const)('leaves the press to the gesture inside it: %s', async (id) => {
    const page = await open();
    const value = () =>
      page.evaluate((id) => {
        if (id === 'inner') return probe.at('inner').style.getPropertyValue('--motion-x');
        return id === 'scrub' ? probe.at('scrub').getAttribute('aria-valuenow') : `${app.followed}`;
      }, id);
    const [home, before] = [await left(page, 'panel'), await value()];
    const hand = await grab(page, id);
    await hand.move(40);
    expect(await value()).not.toBe(before);
    if (id === 'inner') expect(await value()).toBe('36px');
    expect(await left(page, 'panel')).toBe(home);
    await hand.release();
  });

  it('comes back into a parent that gets smaller', async () => {
    const page = await open();
    const home = await left(page, 'photo');
    const hand = await grab(page, 'photo');
    await hand.move(344);
    await hand.wait(150);
    await hand.release();
    expect((await rest(page, 'photo')).at(-1)).toBe(home + 340);
    const resize = (width: string, display = '') =>
      page.evaluate(
        ([width, display]) => {
          Object.assign(probe.at('room').style, { width, display });
          return probe.rest(() => probe.box('photo').x);
        },
        [width, display] as const,
      );
    expect((await resize('300px')).at(-1)).toBe(home + 172);
    // While it is hidden the room has no size, and the photo keeps its place.
    await resize('300px', 'none');
    expect((await resize('300px')).at(-1)).toBe(home + 172);
  });

  it('completes a hold, and takes a short press for a click', async () => {
    const page = await open();
    const hand = await grab(page, 'hold');
    await page.waitForFunction(() => app.holds.length > 0);
    await hand.release();
    expect(await page.evaluate(() => app.holds.splice(0))).toEqual(['complete']);
    await page.click('#hold');
    expect(await page.evaluate(() => app.holds)).toEqual(['cancel', 'click']);
    expect((await page.evaluate(() => probe.rest(() => probe.at('hold').style.getPropertyValue('--motion-progress')))).at(-1)).toMatch(/^0?$/);
  });
});
