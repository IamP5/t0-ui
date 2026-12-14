// A finger and a pen for a test, beside the mouse of `hand.ts`.
//
//   const finger = await press(page, engine, 'touch', 'a-text');
//   await finger.move(240);
//   await finger.release();
//
// What each engine can be sent:
//
// | Pointer | Chromium | WebKit |
// | --- | --- | --- |
// | mouse | the mouse of the browser | the mouse of the browser |
// | touch | the touches of the browser, through the DevTools protocol. They scroll, and the browser gives the finger to the element it went down on | a tap of the browser on a page of `touchPage`. For a finger that moves, the model below |
// | pen | the pen of the browser, through the DevTools protocol. Chromium gives a pen to no element, as a mouse | the model below |
//
// Playwright can send WebKit a tap and nothing else of a finger. So a finger that moves there is a
// model: pointer events from a script, and the three capture methods of an element answer for that
// pointer as the browser does for a finger. It is given to the element it goes down on, and its events
// go to the element that holds it. That is also how the pen of a tablet behaves in WebKit. The model
// scrolls nothing and clicks nothing, so a test of a scroll or a tap takes a pointer of the browser.
import type { Page } from '@playwright/test';

import { scaled } from '../../projects/registry/testing/timeouts';
import type { Engine } from './harness';
import { install } from './probe';

export type Pointer = 'mouse' | 'touch' | 'pen';

/** Whether the browser itself sends this pointer, and not the model. */
export const real = (engine: Engine, pointer: Pointer) => pointer === 'mouse' || engine === 'chromium';

export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface Finger {
  /** Moves by this much in steps of one frame each. The page has drawn it when this is done. */
  move(dx: number, dy?: number, steps?: number): Promise<void>;
  release(): Promise<void>;
}

interface Sender {
  down(at: Point): Promise<unknown>;
  move(at: Point): Promise<unknown>;
  up(at: Point): Promise<unknown>;
}

interface Model {
  down(type: string, x: number, y: number): void;
  move(x: number, y: number): void;
  up(x: number, y: number): void;
}

/** The model of a finger, in the page. */
function model(): Model {
  let held: { readonly type: string; capture: Element | null } | undefined;
  const ID = 77;
  const own = Element.prototype;
  const { hasPointerCapture, setPointerCapture, releasePointerCapture } = own;
  own.hasPointerCapture = function (id) {
    return id === ID ? held?.capture === this : hasPointerCapture.call(this, id);
  };
  own.setPointerCapture = function (id) {
    if (id !== ID) return setPointerCapture.call(this, id);
    if (!held) throw new DOMException('No such pointer.', 'NotFoundError');
    held.capture = this;
  };
  own.releasePointerCapture = function (id) {
    if (id !== ID) return releasePointerCapture.call(this, id);
    if (held?.capture === this) held.capture = null;
  };
  const send = (type: string, x: number, y: number) => {
    const target = held!.capture?.isConnected ? held!.capture : document.elementFromPoint(x, y);
    target?.dispatchEvent(
      new PointerEvent(type, {
        pointerId: ID,
        pointerType: held!.type,
        isPrimary: true,
        bubbles: true,
        cancelable: true,
        composed: true,
        clientX: x,
        clientY: y,
        button: type === 'pointermove' ? -1 : 0,
        buttons: type === 'pointerup' ? 0 : 1,
        pressure: type === 'pointerup' ? 0 : 0.5,
      }),
    );
  };
  return {
    down(type, x, y) {
      held = { type, capture: document.elementFromPoint(x, y) };
      send('pointerdown', x, y);
    },
    move: (x, y) => send('pointermove', x, y),
    up(x, y) {
      send('pointerup', x, y);
      held = undefined;
    },
  };
}

type Session = Awaited<ReturnType<ReturnType<Page['context']>['newCDPSession']>>;
const sessions = new WeakMap<Page, Promise<Session>>();
function session(page: Page): Promise<Session> {
  let made = sessions.get(page);
  if (!made) sessions.set(page, (made = page.context().newCDPSession(page)));
  return made;
}

async function sender(page: Page, engine: Engine, pointer: Pointer): Promise<Sender> {
  if (pointer === 'mouse') {
    return {
      down: async ({ x, y }) => {
        await page.mouse.move(x, y);
        await page.mouse.down();
      },
      move: ({ x, y }) => page.mouse.move(x, y),
      up: () => page.mouse.up(),
    };
  }
  if (engine !== 'chromium') {
    await page.evaluate(`globalThis.finger ??= (${model})()`);
    const call = (name: 'down' | 'move' | 'up', ...args: (string | number)[]) =>
      page.evaluate(([name, args]) => ((globalThis as unknown as { finger: Record<string, (...args: unknown[]) => void> }).finger[name]!)(...args), [name, args] as const);
    return {
      down: ({ x, y }) => call('down', pointer, x, y),
      move: ({ x, y }) => call('move', x, y),
      up: ({ x, y }) => call('up', x, y),
    };
  }
  const devtools = await session(page);
  if (pointer === 'touch') {
    await devtools.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', at?: Point) =>
      devtools.send('Input.dispatchTouchEvent', { type, touchPoints: at ? [at] : [] });
    return { down: (at) => touch('touchStart', at), move: (at) => touch('touchMove', at), up: () => touch('touchEnd') };
  }
  const pen = (type: 'mousePressed' | 'mouseMoved' | 'mouseReleased', { x, y }: Point) =>
    devtools.send('Input.dispatchMouseEvent', { type, x, y, button: 'left', buttons: type === 'mouseReleased' ? 0 : 1, clickCount: 1, pointerType: 'pen' });
  return { down: (at) => pen('mousePressed', at), move: (at) => pen('mouseMoved', at), up: (at) => pen('mouseReleased', at) };
}

/** The middle of the element with this id, or the point itself. */
export function middle(page: Page, on: string | Point): Promise<Point> {
  if (typeof on !== 'string') return Promise.resolve(on);
  return page.evaluate((id) => {
    const { x, y, width, height } = probe.at(id).getBoundingClientRect();
    return { x: x + width / 2, y: y + height / 2 };
  }, on);
}

/** Puts the pointer down on the middle of the element with this id, or on a point, and holds it there. */
export async function press(page: Page, engine: Engine, pointer: Pointer, on: string | Point): Promise<Finger> {
  const send = await sender(page, engine, pointer);
  let at = await middle(page, on);
  await send.down(at);
  await page.evaluate(() => probe.frame());
  return {
    async move(dx, dy = 0, steps = 10) {
      const from = at;
      for (let step = 1; step <= steps; step++) {
        at = { x: from.x + (dx * step) / steps, y: from.y + (dy * step) / steps };
        await send.move(at);
        // ui-sdk takes the last move of each frame.
        await page.evaluate(() => probe.frame());
      }
      await page.evaluate(() => probe.frame());
    },
    async release() {
      await send.up(at);
      await page.evaluate(() => probe.frame());
    },
  };
}

/** A tap of the browser itself. In WebKit a finger taps on a page of `touchPage` alone, and no pen taps. */
export async function tap(page: Page, engine: Engine, pointer: Pointer, on: string | Point): Promise<void> {
  const at = await middle(page, on);
  if (pointer === 'mouse') await page.mouse.click(at.x, at.y);
  else if (engine !== 'chromium') {
    if (pointer === 'pen') throw new Error(`Playwright has no pen for ${engine}.`);
    await page.touchscreen.tap(at.x, at.y);
  } else {
    const send = await sender(page, engine, pointer);
    await send.down(at);
    await send.up(at);
  }
  await page.evaluate(() => probe.drawn());
}

/**
 * The page of `first` again, in a context that has a touch screen, which `touchscreen.tap` asks for.
 * `open` of the harness has no option for it. Close the context of the page when the test is done.
 */
export async function touchPage(first: Page): Promise<Page> {
  const context = await first.context().browser()!.newContext({ hasTouch: true, viewport: first.viewportSize() });
  await context.route(`${new URL(first.url()).origin}/**`, async (route) => {
    const url = route.request().url();
    const body = await first.evaluate((url) => fetch(url).then((response) => response.text()), url);
    await route.fulfill({ contentType: `${url.endsWith('.js') ? 'text/javascript' : 'text/html'}; charset=utf-8`, body });
  });
  await context.addInitScript(install);
  const page = await context.newPage();
  await page.goto(first.url());
  await page.waitForFunction(() => globalThis.app !== undefined, undefined, { timeout: scaled(15_000) });
  await page.evaluate(() => probe.drawn());
  return page;
}
