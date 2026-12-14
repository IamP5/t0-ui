// The marquee with the real `motion-marquee`: the round has no seam, it stops for a pointer, for focus
// and for its button, the links of it can be pressed and reached wherever it is, and under reduced
// motion and at level none it is a strip that scrolls. jsdom has no layout and no animation.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';
import type { App } from './pages/marquee';

declare const app: App;

const source = () => buildPage('marquee', ['marquee', 'button'].map((name) => `projects/registry/styles/ui-sdk-nova/ui/${name}/${name}.ts`));
const DIRECTIONS = ['start', 'end', 'up', 'down'] as const;
type Direction = (typeof DIRECTIONS)[number];

const turn = (page: Page, direction: Direction) =>
  page.evaluate(async (direction) => {
    app.direction.set(direction);
    await probe.drawn();
  }, direction);

/** Puts the round of the long marquee at `part` of its length. */
const at = (page: Page, part: number) =>
  page.evaluate(async (part) => {
    const animation = document.querySelector('#long [data-slot="marquee-track"]')!.getAnimations()[0]!;
    animation.currentTime = Number(animation.effect!.getComputedTiming().duration) * part;
    await probe.drawn();
  }, part);

/** How far the track moves in a moment, on both axes. */
const travel = (page: Page) =>
  page.evaluate(async () => {
    const track = document.querySelector('#long [data-slot="marquee-track"]')!;
    await probe.drawn();
    const from = track.getBoundingClientRect();
    await probe.wait(250);
    const to = track.getBoundingClientRect();
    return [to.x - from.x, to.y - from.y] as const;
  });
const away = { x: 800, y: 650 };

describeMotion('marquee', source, ({ engine, open }) => {
  it.each([
    ['start', 'ltr', [-1, 0]],
    ['start', 'rtl', [1, 0]],
    ['end', 'ltr', [1, 0]],
    ['end', 'rtl', [-1, 0]],
    ['up', 'ltr', [0, -1]],
    ['down', 'ltr', [0, 1]],
  ] as const)('moves to the %s in %s', async (direction, dir, expected) => {
    const page = await open({ dir });
    await turn(page, direction);
    await at(page, 0.3);
    const moved = await travel(page);
    expect(moved.map((distance) => Math.sign(Math.round(distance * 10)) + 0)).toEqual(expected);
  });

  it.each(DIRECTIONS)('ends a round where it began, with the same space where the copies meet: %s', async (direction) => {
    const page = await open();
    await page.evaluate(() => app.paused.set(true));
    await turn(page, direction);
    const seen = await page.evaluate(async (vertical) => {
      const [content, copy] = document.querySelectorAll('#long [data-slot="marquee-track"] > *');
      const animation = content!.parentElement!.getAnimations()[0]!;
      const place = (element: Element) => element.getBoundingClientRect()[vertical ? 'y' : 'x'];
      const end = Number(animation.effect!.getComputedTiming().duration);
      const read = async (time: number) => {
        animation.currentTime = time;
        await probe.drawn();
        return [place(content!), place(copy!)] as const;
      };
      const space = (a: Element, b: Element) => place(b) - a.getBoundingClientRect()[vertical ? 'bottom' : 'right'];
      const [first, last] = [await read(0), await read(end - 0.01)];
      return {
        first,
        last,
        spaces: [space(content!.children[0]!, content!.children[1]!), space(content!.lastElementChild!, copy!.children[0]!)],
      };
    }, direction === 'up' || direction === 'down');
    const reverse = direction === 'end' || direction === 'down';
    const [whole, moved] = reverse ? [seen.last, seen.first] : [seen.first, seen.last];
    // What stood where the copy begins is, at the end, where the content began.
    expect(moved[1]).toBeCloseTo(whole[0], 0);
    expect(seen.spaces[0]).toBeCloseTo(seen.spaces[1]!, 1);
    expect(seen.spaces[0]).toBeCloseTo(20, 0);
  });

  it('fills the width with a few short items, and shares the space out evenly', async () => {
    const page = await open({ motion: 'default' });
    const { spaces, content, view } = await page.evaluate(() => {
      const items = [...document.querySelectorAll('#short i')].map((item) => item.getBoundingClientRect());
      const size = (slot: string) => document.querySelector(`#short [data-slot="${slot}"]`)!.getBoundingClientRect().width;
      return {
        spaces: items.slice(1).map((item, index) => item.left - items[index]!.right),
        content: size('marquee-content'),
        view: size('marquee-viewport'),
      };
    });
    expect(content).toBeCloseTo(view, 1);
    expect(spaces).toHaveLength(3);
    for (const space of spaces) expect(space).toBeCloseTo(160, 0);
  });

  it('does not widen what it is in', async () => {
    const page = await open();
    expect(await page.evaluate(() => [probe.box('long').width, document.documentElement.scrollWidth])).toEqual([400, 900]);
  });

  it('stops for its button, for a pointer and for focus, and goes on after', async () => {
    const page = await open();
    const moves = async () => (await travel(page))[0] !== 0;
    expect(await moves()).toBe(true);

    await page.focus('#before');
    await page.hover('#long [data-slot="marquee-viewport"]');
    expect(await moves()).toBe(false);
    await page.mouse.move(away.x, away.y);
    expect(await moves()).toBe(true);

    const button = page.getByRole('button', { name: 'Pause animation' });
    await button.press('Space');
    expect([await moves(), await page.evaluate(() => app.paused())]).toEqual([false, true]);
    // The button keeps focus, and that does not stop the row again.
    await button.press('Enter');
    expect([await moves(), await page.evaluate(() => app.paused())]).toEqual([true, false]);

    await button.click();
    expect(await page.evaluate(() => app.changes)).toEqual(['true press keyboard', 'false press keyboard', 'true press mouse']);
    await button.click();
    await page.mouse.move(away.x, away.y);

    await page.evaluate(() => document.querySelector<HTMLElement>('#long a')!.focus());
    expect(await moves()).toBe(false);
    await page.focus('#before');
    expect(await moves()).toBe(true);
  });

  it.each(DIRECTIONS)('presses the link under the pointer, also where the copy is drawn: %s', async (direction) => {
    const page = await open();
    await page.evaluate(() => app.duration.set('4000s'));
    await turn(page, direction);
    const view = (await page.locator('#long [data-slot="marquee-viewport"]').boundingBox())!;
    for (const part of [0.1, 0.5, 0.9, 0.97]) {
      await page.mouse.move(away.x, away.y);
      await at(page, part);
      const seen = await page.evaluate(() => {
        const view = document.querySelector('#long [data-slot="marquee-viewport"]')!.getBoundingClientRect();
        // The part of each link that shows, also of one that the edge cuts off.
        return [...document.querySelectorAll('#long a')]
          .map((link) => ({ letter: link.textContent!.trim(), box: link.getBoundingClientRect() }))
          .map(({ letter, box }) => ({
            letter,
            x: [Math.max(box.left, view.left), Math.min(box.right, view.right)] as const,
            y: [Math.max(box.top, view.top), Math.min(box.bottom, view.bottom)] as const,
          }))
          .filter(({ x, y }) => x[1] - x[0] > 8 && y[1] - y[0] > 8)
          .map(({ letter, x, y }) => ({ letter, x: (x[0] + x[1]) / 2, y: (y[0] + y[1]) / 2 }));
      });
      expect(seen.length).toBeGreaterThan(1);
      for (const { letter, x, y } of seen) {
        await page.evaluate(() => void app.pressed.splice(0));
        await page.mouse.move(x, y);
        await page.mouse.click(x, y);
        expect(await page.evaluate(() => app.pressed), `${letter} at ${part} in ${view.width}px`).toEqual([letter]);
      }
    }
  });

  // A finger has no hover. The browser looks for the link again after the touch ends.
  it('puts the content under a finger', async () => {
    const page = await open();
    await page.evaluate(() => app.paused.set(true));
    await at(page, 0.95);
    const under = await page.evaluate(() => {
      const link = [...document.querySelectorAll('#long [data-slot="marquee-copy"] a')][1]!.getBoundingClientRect();
      const [x, y] = [link.x + link.width / 2, link.y + link.height / 2];
      const find = () => document.elementFromPoint(x, y)!;
      const before = find().textContent!.trim().length;
      find().dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, clientX: x, clientY: y, pointerType: 'touch' }));
      return { before, after: find().textContent!.trim(), place: link.x - find().getBoundingClientRect().x };
    });
    expect(under.before).toBeGreaterThan(1);
    expect(under.after).toBe('B');
    expect(under.place).toBeCloseTo(0, 1);
  });

  it.each([
    ['start', 'ltr'],
    ['start', 'rtl'],
    ['end', 'ltr'],
    ['up', 'ltr'],
    ['down', 'ltr'],
  ] as const)('brings each link into view when Tab reaches it: %s in %s', async (direction, dir) => {
    const page = await open({ dir });
    await turn(page, direction);
    await at(page, 0.6);
    await page.focus('#before');
    // A press on a key, as Safari leaves links out of Tab unless a setting is on.
    for (const letter of 'ABCDEFGHIJ') {
      const seen = await page.evaluate(async (letter) => {
        const link = [...document.querySelectorAll<HTMLElement>('#long [data-slot="marquee-content"] a')].find((link) => link.textContent!.trim() === letter)!;
        link.focus();
        await probe.drawn();
        const view = document.querySelector('#long [data-slot="marquee-viewport"]')!;
        const [a, b] = [link.getBoundingClientRect(), view.getBoundingClientRect()];
        // Where the content fades at the two ends, a link with focus would be dim.
        const mask = getComputedStyle(view).maskImage;
        const tall = document.querySelector('#long')!.getAttribute('data-orientation') === 'vertical';
        const [x, y] = tall ? [0, b.height * 0.08] : [b.width * 0.08, 0];
        return {
          fades: mask.includes('92%'),
          focused: document.activeElement === link,
          inside: a.left >= b.left + x - 0.5 && a.right <= b.right - x + 0.5 && a.top >= b.top + y - 0.5 && a.bottom <= b.bottom - y + 0.5,
          scrolled: [view.scrollLeft, view.scrollTop],
        };
      }, letter);
      expect(seen, letter).toEqual({ fades: true, focused: true, inside: true, scrolled: [0, 0] });
    }
  });

  it('leaves the copy out of the Tab order', async () => {
    // Safari leaves links and buttons out of it too, unless a setting is on.
    if (engine === 'webkit') return;
    const page = await open();
    await page.focus('#before');
    const order = [];
    for (let at = 0; at < 12; at++) {
      await page.keyboard.press('Tab');
      order.push(await page.evaluate(() => document.activeElement!.getAttribute('aria-label') ?? document.activeElement!.textContent!.trim()));
    }
    expect(order).toEqual([...'ABCDEFGHIJ', 'Pause animation', 'After']);
  });

  it('does not move when the link that takes focus is in view', async () => {
    const page = await open();
    await page.evaluate(() => app.duration.set('4000s'));
    await at(page, 0.05);
    const [before, after] = await page.evaluate(async () => {
      const link = document.querySelectorAll<HTMLElement>('#long a')[2]!;
      const before = link.getBoundingClientRect().x;
      link.focus();
      await probe.drawn();
      return [before, link.getBoundingClientRect().x];
    });
    expect(Math.abs(after! - before!)).toBeLessThan(2);
  });

  it.each(['reduced', 'system', 'none'] as const)('is a strip that scrolls, with no copy and no button: %s', async (motion) => {
    const page = await open(motion === 'system' ? { system: 'reduce' } : { motion });
    expect(await page.locator('#long [data-slot="marquee-copy"]').count()).toBe(0);
    expect(await page.getByRole('button', { name: 'Pause animation' }).count()).toBe(0);
    const strip = page.getByRole('group', { name: 'Letters' });
    expect(await strip.getAttribute('tabindex')).toBe('0');
    expect(await travel(page)).toEqual([0, 0]);
    await strip.focus();
    // The ring is that of a button with focus: a line in the whole ring color, where the button has its
    // border, and the soft band outside it. The band alone is 1.3:1 to 1.9:1 against the page.
    const ring = await page.evaluate(() => {
      const { outlineStyle, outlineWidth, outlineColor, boxShadow, borderRadius } = getComputedStyle(probe.at('long'));
      const swatch = document.body.appendChild(document.createElement('i'));
      swatch.style.color = 'var(--ring)';
      const line = getComputedStyle(swatch).color;
      swatch.remove();
      return [outlineStyle, outlineWidth, outlineColor === line, /0px 0px 0px 3px/.test(boxShadow), borderRadius !== '0px'];
    });
    expect(ring).toEqual(['solid', '1px', true, true, true]);
    // A headless WebKit scrolls no element for an arrow key, not even a plain one.
    if (engine !== 'webkit') {
      await page.keyboard.press('ArrowRight');
      await page.waitForFunction(() => document.querySelector('#long [data-slot="marquee-viewport"]')!.scrollLeft > 0);
    }
    const spare = await page.evaluate(() => {
      const view = document.querySelector('#long [data-slot="marquee-viewport"]')!;
      view.scrollTo(99999, 0);
      return view.getBoundingClientRect().right - [...view.querySelectorAll('a')].at(-1)!.getBoundingClientRect().right;
    });
    expect(spare).toBeCloseTo(0, 0);
  });

  it('turns into the strip and back when the motion level changes', async () => {
    const page = await open();
    const set = (level: string) =>
      page.evaluate(async (level) => {
        document.documentElement.dataset['motion'] = level;
        document.documentElement.dispatchEvent(new Event('t0-motion-change'));
        await probe.drawn();
        return [document.querySelectorAll('#long [data-slot="marquee-copy"]').length, document.querySelector('#long [data-slot="marquee-track"]')!.getAnimations().length];
      }, level);
    expect(await set('none')).toEqual([0, 0]);
    expect(await set('default')).toEqual([1, 1]);
  });
});
