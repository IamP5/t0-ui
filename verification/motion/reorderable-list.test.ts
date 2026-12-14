// A list whose items are dragged with a real mouse. jsdom has no layout, so in the specs of the
// component nothing has a place and only the keys move an item.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { grab, watch } from './hand';
import { buildPage, describeMotion } from './harness';
import type { App } from './pages/reorderable-list';

declare const app: App;

const source = () =>
  buildPage('reorderable-list', [
    'projects/registry/styles/ui-sdk-nova/ui/reorderable-list/reorderable-list.ts',
    'projects/registry/styles/ui-sdk-nova/ui/button/button.ts',
  ]);

/** The order the page shows. */
const shown = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('[role="list"] > li')].map((item) => item.id).join(''),
  );
const own = (page: Page) => page.evaluate(() => app.order().join(''));
const changes = (page: Page) => page.evaluate(() => app.changes);
const focused = (page: Page) => page.evaluate(() => document.activeElement?.id);
/** The copy that follows the pointer: the middle of its box, and what lifts it. */
const copy = (page: Page) =>
  page.evaluate(() => {
    const element = document.querySelector<HTMLElement>('[data-drag-preview]');
    if (!element) return null;
    const { x, y, width, height } = element.getBoundingClientRect();
    const { scale, boxShadow, colorScheme, backgroundColor } = getComputedStyle(element);
    return {
      x: x + width / 2,
      y: y + height / 2,
      scale: scale === 'none' ? 1 : Number(scale),
      boxShadow,
      colorScheme,
      backgroundColor,
    };
  });
const middle = (page: Page, id: string) =>
  page.evaluate((id) => {
    const { x, y, width, height } = probe.at(id).getBoundingClientRect();
    return { x: x + width / 2, y: y + height / 2 };
  }, id);
const settled = (page: Page) =>
  page.evaluate(() =>
    probe.rest(() =>
      [...document.querySelectorAll('[role="list"] > li')].map(({ id }) => probe.box(id).y),
    ),
  );
const near = (value: number, other: number) => expect(Math.abs(value - other)).toBeLessThan(1);
/** One item and the space after it. */
const STEP = 56;

describeMotion('reorderable list', source, ({ open }) => {
  it('drags a copy that lifts under the pointer, keeps an empty place, and gives the app one order', async () => {
    const page = await open();
    const start = await middle(page, 'a');
    const hand = await grab(page, 'a-handle');
    await hand.move(20, STEP * 2 + 6);
    await settled(page);
    expect([await shown(page), await own(page)]).toEqual(['bcad', 'abcd']);
    await page.waitForFunction(
      () => getComputedStyle(document.querySelector('[data-drag-preview]')!).scale === '1.02',
    );
    const held = (await copy(page))!;
    near(held.x, start.x + 20);
    near(held.y, start.y + STEP * 2 + 6);
    expect(held.boxShadow).not.toBe(
      await page.evaluate(() => getComputedStyle(probe.at('b')).boxShadow),
    );
    expect(await page.evaluate(() => getComputedStyle(probe.at('a')).opacity)).toBe('0');
    await hand.release();
    await settled(page);
    expect([await shown(page), await own(page), await copy(page)]).toEqual(['bcad', 'bcad', null]);
    expect(await changes(page)).toEqual(['bcad:drag:mouse']);
    expect(
      await page.evaluate(() =>
        ['data-dragging', 'data-lifted', 'data-instant', 'style'].filter((name) =>
          probe.at('a').getAttribute(name),
        ),
      ),
    ).toEqual([]);
    await page.waitForFunction(() => !probe.at('a').hasAttribute('data-dropping'));
  });

  it('glides the other items to make room, and not the one that is dragged', async () => {
    const page = await open({ speed: 6 });
    const hand = await grab(page, 'a-handle');
    const seen = await watch(
      page,
      () => [probe.box('a').y, probe.box('b').y],
      () => hand.move(0, STEP + 6),
    );
    const [a, b] = [seen.map(([y]) => y!), seen.map(([, y]) => y!)];
    expect(new Set(b).size).toBeGreaterThan(4);
    expect(b[0]! - b.at(-1)!).toBe(STEP);
    expect(new Set(a).size).toBe(2);
    await hand.release();
  });

  it('glides the item from under the pointer to its place, in front of the others', async () => {
    const page = await open({ speed: 6 });
    const hand = await grab(page, 'a-handle');
    await hand.move(40, STEP + 14);
    await settled(page);
    const held = (await copy(page))!;
    const seen = await watch(
      page,
      () => {
        const item = probe.at('a');
        const { x, y, width, height } = item.getBoundingClientRect();
        const { opacity, zIndex } = getComputedStyle(item);
        return {
          x: x + width / 2,
          y: y + height / 2,
          opacity,
          zIndex,
          copy: !!document.querySelector('[data-drag-preview]'),
        };
      },
      () => hand.release(),
    );
    const glide = seen.filter((frame) => !frame.copy);
    const end = glide.at(-1)!;
    // It shows from the first frame, close to where the copy was, and never jumps past it.
    expect(glide[0]).toMatchObject({ opacity: '1', zIndex: '10' });
    expect(Math.abs(glide[0]!.x - held.x)).toBeLessThan(12);
    expect(new Set(glide.map(({ x }) => Math.round(x))).size).toBeGreaterThan(6);
    near(held.x - end.x, 40);
    expect(end.zIndex).toBe('auto');
  });

  it.each(['Escape', 'a refused order'])(
    'puts a dragged item back where it was: %s',
    async (how) => {
      const page = await open();
      if (how !== 'Escape') await page.evaluate(() => (app.refuse = true));
      const start = await middle(page, 'b');
      const hand = await grab(page, 'b-handle');
      await hand.move(10, STEP * 2 + 6);
      expect(await shown(page)).toBe('acdb');
      if (how === 'Escape') await page.keyboard.press('Escape');
      await hand.release();
      await settled(page);
      expect([await shown(page), await own(page), await copy(page)]).toEqual([
        'abcd',
        'abcd',
        null,
      ]);
      expect(await middle(page, 'b')).toEqual(start);
      expect((await changes(page)).length).toBe(how === 'Escape' ? 0 : 1);
    },
  );

  it('does not take a press that does not move for a drag, or a disabled item', async () => {
    const page = await open();
    const press = await grab(page, 'a-handle');
    await press.move(1, 1);
    expect(await copy(page)).toBeNull();
    await press.release();
    await page.evaluate(() => app.locked.set('b'));
    const hand = await grab(page, 'b-handle');
    await hand.move(0, STEP);
    expect([await copy(page), await shown(page)]).toEqual([null, 'abcd']);
    await hand.release();
    expect(await changes(page)).toEqual([]);
  });

  it.each(['ltr', 'rtl'] as const)(
    'moves with the keys where they point, in a row and in a grid: %s',
    async (dir) => {
      const page = await open({ dir });
      const forward = dir === 'ltr' ? 'ArrowRight' : 'ArrowLeft';
      await page.evaluate(() => app.orientation.set('horizontal'));
      await page.focus('#a-handle');
      for (const key of ['Space', forward, 'Space']) await page.keyboard.press(key);
      expect([await shown(page), await focused(page)]).toEqual(['bacd', 'a-handle']);
      await page.evaluate(() => app.orientation.set('grid'));
      await settled(page);
      await page.focus('#b-handle');
      for (const key of ['Space', 'ArrowDown', 'Space']) await page.keyboard.press(key);
      await settled(page);
      expect([await shown(page), await focused(page)]).toEqual(['acdb', 'b-handle']);
    },
  );

  it('lifts an item that moves with the keys, and glides it', async () => {
    const page = await open({ speed: 6 });
    await page.focus('#a-handle');
    const seen = await watch(
      page,
      () =>
        [
          probe.box('a').y,
          getComputedStyle(probe.at('a')).scale,
          getComputedStyle(probe.at('a')).zIndex,
        ] as const,
      async () => {
        await page.keyboard.press('Space');
        await page.keyboard.press('ArrowDown');
      },
    );
    expect(new Set(seen.map(([y]) => Math.round(y))).size).toBeGreaterThan(6);
    expect(seen.at(-1)!.slice(1)).toEqual(['1.02', '10']);
    await page.keyboard.press('Space');
    await page.waitForFunction(() => getComputedStyle(probe.at('a')).zIndex === 'auto');
    expect(await focused(page)).toBe('a-handle');
  });

  it('moves focus on from the place of the item when Tab puts it back', async () => {
    const page = await open();
    // Safari's Tab goes over buttons only with Option held, unless a setting says otherwise.
    const tab = page.context().browser()!.browserType().name() === 'webkit' ? 'Alt+Tab' : 'Tab';
    await page.focus('#c-handle');
    for (const key of ['Space', 'Home', tab]) await page.keyboard.press(key);
    expect([await shown(page), await focused(page)]).toEqual(['abcd', 'd-handle']);
    for (const key of ['Space', 'ArrowUp', `Shift+${tab}`]) await page.keyboard.press(key);
    expect([await shown(page), await focused(page)]).toEqual(['abcd', 'c-handle']);
  });

  // A browser takes the focus from an item that moves in the page. ui-sdk gives it back in a timer, and
  // on a busy machine the next key is there before that timer: it failed 'moves focus on from the place
  // of the item' in a full run. Here every timer without a delay is late, so each key comes after the
  // render and before the timer.
  for (const [keys, order, focus] of [
    [['Home', 'cabd', 'Tab'], 'abcd', 'd-handle'],
    [['ArrowUp', 'acbd', 'Shift+Tab'], 'abcd', 'b-handle'],
    [['ArrowUp', 'acbd', 'Escape', 'abcd', 'Tab'], 'abcd', 'd-handle'],
    [['ArrowUp', 'acbd', 'Space', 'acbd', 'ArrowUp', 'acbd'], 'acbd', 'c-handle'],
  ] as const) {
    it(`gives the next key to the handle when it comes before the timers of the last one: ${keys.filter((_, at) => at % 2 === 0).join(', ')}`, async () => {
      const page = await open({
        before: () => {
          const timer = window.setTimeout;
          const late = (run: TimerHandler, ms?: number, ...rest: unknown[]) =>
            timer(run, ms || 400, ...rest);
          Object.assign(window, { setTimeout: late });
        },
      });
      const webkit = page.context().browser()!.browserType().name() === 'webkit';
      await page.focus('#c-handle');
      await page.keyboard.press('Space');
      for (let at = 0; at < keys.length; at += 2) {
        await page.keyboard.press(webkit ? keys[at]!.replace('Tab', 'Alt+Tab') : keys[at]!);
        // Tab is drawn at once. Any other key is drawn in a frame, and its timers are still to come.
        if (keys[at + 1] === undefined) break;
        await page.waitForFunction(
          (order) =>
            [...document.querySelectorAll('[role="list"] > li')].map(({ id }) => id).join('') ===
            order,
          keys[at + 1]!,
        );
      }
      expect([await shown(page), await focused(page)]).toEqual([order, focus]);
      await page.evaluate(() => probe.wait(500));
      expect([await shown(page), await focused(page), await own(page)]).toEqual([order, focus, order]);
      expect(await page.locator('[data-lifted]').count()).toBe(0);
    });
  }

  it('puts an item that moves with the keys back on a press, so the first drag after it works', async () => {
    const page = await open();
    const walk = async () => {
      await page.focus('#a-handle');
      for (const key of ['Space', 'ArrowDown']) await page.keyboard.press(key);
      await settled(page);
      expect(await shown(page)).toBe('bacd');
    };
    await walk();
    await page.mouse.click(600, 600);
    expect([await shown(page), await page.locator('[data-lifted]').count()]).toEqual(['abcd', 0]);
    await walk();
    const { x, y } = await middle(page, 'after');
    await page.mouse.click(x, y);
    expect([await shown(page), await page.locator('[data-lifted]').count()]).toEqual(['abcd', 0]);
    await walk();
    const hand = await grab(page, 'c-handle');
    await hand.move(0, STEP + 6);
    await settled(page);
    expect(await shown(page)).toBe('abdc');
    await hand.release();
    expect([await own(page), await changes(page)]).toEqual(['abdc', ['abdc:drag:mouse']]);
  });

  it('keeps the handle lit as the item takes over from its copy under the pointer', async () => {
    const page = await open({ speed: 6 });
    const hand = await grab(page, 'a-handle');
    await hand.move(10, STEP + 6);
    await settled(page);
    const seen = await watch(
      page,
      () => {
        const held = document.querySelector('[data-drag-preview]');
        const color = getComputedStyle((held ?? probe.at('a')).querySelector('button')!).backgroundColor;
        // The last number of a color that is not opaque: `oklab(0.97 0 0 / 0.5)` or `rgba(0, 0, 0, 0)`.
        return { held: !!held, lit: Number(/(?:\/|rgba\(.*,) ([\d.e-]+)\)/.exec(color)?.[1] ?? 1) };
      },
      () => hand.release(),
    );
    expect(seen[0]).toEqual({ held: true, lit: 1 });
    expect(seen.find(({ held }) => !held)!.lit).toBeGreaterThan(0.8);
  });

  it('picks up and drops once for a key that stays down', async () => {
    const page = await open();
    await page.focus('#a-handle');
    for (let times = 0; times < 4; times++) await page.keyboard.down('Space');
    await page.keyboard.up('Space');
    expect(await page.locator('#a[data-lifted]').count()).toBe(1);
    await page.keyboard.press('ArrowDown');
    for (let times = 0; times < 4; times++) await page.keyboard.down('Enter');
    await page.keyboard.up('Enter');
    expect([await page.locator('[data-lifted]').count(), await changes(page)]).toEqual([0, ['bacd:move-key:keyboard']]);
  });

  it('puts a dragged item back when the list is disabled under it', async () => {
    const page = await open();
    const start = await middle(page, 'a');
    const hand = await grab(page, 'a-handle');
    await hand.move(10, STEP + 6);
    expect(await shown(page)).toBe('bacd');
    await page.evaluate(() => app.saving.set(true));
    await settled(page);
    expect([await shown(page), await copy(page), await middle(page, 'a')]).toEqual(['abcd', null, start]);
    await hand.move(0, STEP);
    await hand.release();
    expect([await shown(page), await changes(page)]).toEqual(['abcd', []]);
    expect(await page.evaluate(() => app.list().move('a', 2))).toBe(false);
    await page.evaluate(() => app.saving.set(false));
    const again = await grab(page, 'a-handle');
    await again.move(0, STEP + 6);
    await again.release();
    expect(await own(page)).toBe('bacd');
  });

  it('glides an item that a button moves in front of the others', async () => {
    const page = await open({ speed: 6 });
    const seen = await watch(
      page,
      () => [probe.box('d').y, getComputedStyle(probe.at('d')).zIndex] as const,
      () => page.evaluate(() => void app.list().move('d', 0)),
    );
    const moving = seen.filter(([y]) => y !== seen[0]![0] && y !== seen.at(-1)![0]);
    expect(moving.length).toBeGreaterThan(4);
    expect(new Set(moving.map(([, zIndex]) => zIndex))).toEqual(new Set(['10']));
    await page.waitForFunction(() => getComputedStyle(probe.at('d')).zIndex === 'auto');
  });

  it('keeps an item that moves with the keys clear of the edge, where a scroll fade is', async () => {
    const page = await open({ motion: 'none' });
    await page.evaluate(() => app.overflow());
    await page.waitForFunction(() => probe.at('box').scrollHeight > 800);
    await page.focus('#a-handle');
    await page.keyboard.press('Space');
    const room = async (key: string, times: number) => {
      // A key that is held down comes every second frame. These would come faster.
      for (let time = 0; time < times; time++) {
        await page.keyboard.press(key);
        await page.evaluate(() => probe.drawn());
      }
      return page.evaluate(() => {
        const [box, item] = [probe.at('box').getBoundingClientRect(), probe.at('a').getBoundingClientRect()];
        return [item.top - box.top, box.bottom - item.bottom];
      });
    };
    expect((await room('ArrowDown', 8))[1]).toBeGreaterThanOrEqual(39);
    expect((await room('ArrowUp', 5))[0]).toBeGreaterThanOrEqual(39);
  });

  it('scrolls a list that is dragged to its edge, shows the copy past it, and lets a key keep the item in view', async () => {
    const page = await open();
    await page.evaluate(() => app.overflow());
    await page.waitForFunction(() => probe.at('box').scrollHeight > 800);
    const scroll = () => page.evaluate(() => probe.at('box').scrollTop);
    const hand = await grab(page, 'a-handle');
    await hand.move(0, 205);
    await page.waitForFunction(() => probe.at('box').scrollTop > 300);
    await hand.release();
    expect(await page.evaluate(() => app.order().indexOf('a'))).toBeGreaterThan(6);

    await page.evaluate(() => probe.at('box').scrollTo(0, 0));
    await page.focus(`#${(await own(page))[0]}-handle`);
    const id = (await own(page))[0]!;
    await page.keyboard.press('Space');
    await page.keyboard.press('End');
    await settled(page);
    await page.waitForFunction((id) => {
      const [box, item] = [
        probe.at('box').getBoundingClientRect(),
        probe.at(id).getBoundingClientRect(),
      ];
      return item.bottom <= box.bottom + 1 && item.top >= box.top;
    }, id);
    expect(await scroll()).toBeGreaterThan(500);
  });

  it('gives the copy the dark theme and the motion level of the list it is from', async () => {
    const page = await open();
    const light = await page.evaluate(() => getComputedStyle(probe.at('a')).backgroundColor);
    await page.evaluate(() => {
      app.darken();
      app.level.set('none');
    });
    await page.waitForFunction(
      (light) => getComputedStyle(probe.at('a')).backgroundColor !== light,
      light,
    );
    const hand = await grab(page, 'a-handle');
    await hand.move(0, 20);
    const held = (await copy(page))!;
    // No shadow shows on a dark page, so the lighter surface of a popover is what lifts it.
    const surfaces = await page.evaluate(() => {
      const probed = probe.at('box').appendChild(document.createElement('i'));
      const draw = (name: string) => {
        probed.style.backgroundColor = `var(${name})`;
        return getComputedStyle(probed).backgroundColor;
      };
      return [draw('--popover'), draw('--background')];
    });
    expect(held.backgroundColor).toBe(surfaces[0]);
    expect(await page.evaluate(() => getComputedStyle(probe.at('b')).backgroundColor)).toBe(surfaces[1]);
    expect(surfaces[0]).not.toBe(surfaces[1]);
    const color = (selector: string) =>
      page.evaluate(
        (selector) => getComputedStyle(document.querySelector(selector)!).color,
        selector,
      );
    expect(await color('[data-drag-preview]')).toBe(await color('#b'));
    expect(await color('[data-drag-preview] button')).toBe(await color('#b'));
    expect(held.scale).toBe(1);
    await hand.release();
  });

  it.each([{ motion: 'none' }, { system: 'reduce' }] as const)(
    'follows the pointer and then goes to its place at once with %o',
    async (motion) => {
      const page = await open(motion);
      const start = await middle(page, 'a');
      const hand = await grab(page, 'a-handle');
      await hand.move(30, STEP + 6);
      const held = (await copy(page))!;
      near(held.x, start.x + 30);
      expect(held.scale).toBe(1);
      const seen = await watch(
        page,
        () => ({
          x: probe.box('a').x,
          y: probe.box('a').y,
          b: probe.box('b').y,
          copy: !!document.querySelector('[data-drag-preview]'),
        }),
        () => hand.release(),
      );
      expect(
        new Set(seen.filter((frame) => !frame.copy).map(({ x, y, b }) => `${x} ${y} ${b}`)).size,
      ).toBe(1);
      expect(await own(page)).toBe('bacd');
    },
  );
});
