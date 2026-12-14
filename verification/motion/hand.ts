// What a test does to a page while it reads it: a mouse with a time of its own, and a reading that
// starts before the change. Both are there because the machine is busy: eight workers and a build
// share it, so two calls to the page can be 100ms apart.
//
//   const hand = await grab(page, 'card');
//   await hand.move(80, 0, { ms: 60 });
//   const places = await watch(page, () => probe.box('card').x, () => hand.release());
import type { Page } from '@playwright/test';

export interface Hand {
  /**
   * Moves the mouse by this much at one speed, which `ms` gives: 80 pixels in 60ms are a flick, on a
   * busy machine too. The page has drawn it when this is done.
   */
  move(dx: number, dy?: number, options?: { readonly ms?: number; readonly steps?: number }): Promise<void>;
  /** Holds still, so a release after it has no speed. It takes no time of the test. */
  wait(ms: number): Promise<void>;
  release(): Promise<void>;
}

/**
 * Presses the mouse on the middle of the element with this id, or on a point. It is the real mouse of
 * the browser, with its capture and its clicks. Only the times of its events are written by the test,
 * and what reads a speed takes them from `event.timeStamp`.
 */
export async function grab(page: Page, on: string | { readonly x: number; readonly y: number }): Promise<Hand> {
  let { x, y } =
    typeof on === 'string'
      ? await page.evaluate((id) => {
          const { x, y, width, height } = probe.at(id).getBoundingClientRect();
          return { x: x + width / 2, y: y + height / 2 };
        }, on)
      : on;
  await page.mouse.move(x, y);
  await page.evaluate(() => probe.hand.take());
  await page.mouse.down();
  return {
    async move(dx, dy = 0, { ms = 100, steps = 6 } = {}) {
      await page.evaluate((pace) => probe.hand.pace(pace), ms / Math.hypot(dx, dy));
      const from = { x, y };
      for (let step = 1; step <= steps; step++) {
        [x, y] = [from.x + (dx * step) / steps, from.y + (dy * step) / steps];
        await page.mouse.move(x, y);
        // ui-sdk takes the last move of each frame. Two in one frame are one sample less of the speed.
        await page.evaluate(() => probe.frame());
      }
      await page.evaluate(() => probe.frame());
    },
    wait: (ms) => page.evaluate((ms) => probe.hand.wait(ms), ms),
    async release() {
      await page.mouse.up();
      await page.evaluate(() => probe.hand.drop());
    },
  };
}

/**
 * What `read` gives in the page in each frame, from before `act` until it stays the same after it.
 * Repeats are left out. So a motion that `act` starts is seen from its first frame, and the first value
 * is the one before it. Like a function for `page.evaluate`, `read` uses only its argument and the page.
 */
export async function watch<T, A = undefined>(page: Page, read: (arg: A) => T, act: () => Promise<unknown>, arg?: A): Promise<T[]> {
  const reading = await page.evaluateHandle(`probe.roll(() => (${read})(${JSON.stringify(arg)}))`);
  await act();
  return page.evaluate((reading) => (reading as ReturnType<typeof probe.roll<T>>).stop(), reading);
}
