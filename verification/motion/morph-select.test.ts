// The morph select with the real stylesheet and real input: the surface grows out of the box of the
// trigger and back into it, turns halfway without a jump, and ui-sdk keeps the list in the page until it
// is back. jsdom has no layout, no top layer and no Web Animations.
import { devices, type Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { press } from './finger';
import { watch } from './hand';
import { buildPage, describeMotion } from './harness';
import type { App } from './pages/morph-select';
import { install } from './probe';

declare const app: App;

const source = () => buildPage('morph-select', ['select', 'morph-select'].map((name) => `projects/registry/styles/ui-sdk-nova/ui/${name}/${name}.ts`));

interface Frame {
  /** When the height became what it is. The time of each frame would never come to rest. */
  readonly since: number;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly bottom: number;
  readonly right: number;
  /** Where the value is, in the surface or in the trigger: what a person sees. */
  readonly value: readonly [x: number, y: number, width: number];
  readonly shown: boolean;
  readonly trigger: string;
}
/** The box a person sees: that of the surface while the list is there, and that of the trigger before and after. */
const look = (id: string): Frame => {
  const content = document.getElementById(id)!;
  const trigger = document.querySelector<HTMLElement>(`#${id === 'long' ? 'long-trigger' : 'trigger'}`)!;
  const shown = content.checkVisibility();
  const seen = shown ? content.querySelector<HTMLElement>('[data-slot="morph-select-surface"]')! : trigger;
  const { x, y, width, height, bottom, right } = seen.getBoundingClientRect();
  const value = (shown ? content : trigger).querySelector('[data-slot="select-value"]')!.getBoundingClientRect();
  const last = ((globalThis as { last?: { height: number; since: number } }).last ??= { height, since: 0 });
  if (last.height !== height) Object.assign(last, { height, since: Number(document.timeline.currentTime) });
  return { since: last.since, x, y, width, height, bottom, right, value: [value.x, value.y, value.height], shown, trigger: getComputedStyle(trigger).opacity };
};
const frames = (page: Page, act: () => Promise<unknown>, id = 'content') => watch(page, look, act, id);
const sizes = (seen: readonly Frame[], side: 'width' | 'height') => seen.map((frame) => frame[side]);
const rises = (values: readonly number[]) => values.every((value, at) => at === 0 || value >= values[at - 1]! - 0.1);
const middle = (values: readonly number[]) => values.filter((value) => value > Math.min(...values) + 5 && value < Math.max(...values) - 5);
const box = (page: Page, id: string) => page.evaluate((id) => probe.at(id).getBoundingClientRect().toJSON() as DOMRect, id);
const isClosed = (page: Page, id = 'content') => page.waitForFunction((id) => !document.getElementById(id)!.checkVisibility(), id);
const opened = async (page: Page, act: () => Promise<unknown> = () => page.click('#trigger')) => (await frames(page, act)).at(-1)!;
/** Waits in the page until the surface is this high, or this low again. */
const reaches = (page: Page, height: number, way: 'above' | 'below') =>
  page.evaluate(
    async ([height, way]) => {
      const surface = document.querySelector('#content [data-slot="morph-select-surface"]')!;
      const now = () => surface.getBoundingClientRect().height;
      while (way === 'above' ? now() < height : now() > height) await probe.frame();
    },
    [height, way] as const,
  );
/** The fastest the surface may go, per ms: a critically damped spring from rest peaks at 1/e of its frequency. */
const limit = (travel: number, speed: number) => (travel * 2 * Math.PI) / (350 * speed) / Math.E;

describeMotion('morph select', source, ({ open, engine }) => {
  it.each(['ltr', 'rtl'] as const)('grows from the box of the trigger and shrinks back into it, with the value in its place: %s', async (dir) => {
    const page = await open({ dir, speed: 6 });
    const trigger = await box(page, 'trigger');
    const out = await frames(page, () => page.click('#trigger'));
    const back = await frames(page, () => page.keyboard.press('Escape'));

    for (const side of ['width', 'height'] as const) {
      expect(rises(sizes(out, side)), `${side} out: ${sizes(out, side).join(' ')}`).toBe(true);
      expect(rises(sizes(back, side).reverse()), `${side} back: ${sizes(back, side).join(' ')}`).toBe(true);
      expect(middle(sizes(out, side)).length).toBeGreaterThan(4);
      expect(middle(sizes(back, side)).length).toBeGreaterThan(4);
    }
    const content = out.at(-1)!;
    expect(content.width).toBeCloseTo(288, 0);
    expect(content.height).toBeGreaterThan(trigger.height + 80);
    expect(back.at(-1)).toMatchObject({ shown: false, trigger: '1' });
    expect([back.at(-1)!.width, back.at(-1)!.height]).toEqual([trigger.width, trigger.height]);
    // The last frame of the list is the box of the trigger: nothing is left to jump.
    const last = back.filter(({ shown }) => shown).at(-1)!;
    expect(Math.abs(last.width - trigger.width)).toBeLessThan(1.5);
    expect(Math.abs(last.height - trigger.height)).toBeLessThan(1.5);

    const edge = dir === 'ltr' ? 'x' : 'right';
    for (const frame of [...out, ...back]) {
      expect(Math.abs(frame[edge] - trigger[edge === 'x' ? 'left' : 'right'])).toBeLessThan(0.6);
      expect(Math.abs(frame.y - trigger.y)).toBeLessThan(0.6);
      expect(Math.abs(frame.value[1] - out[0]!.value[1])).toBeLessThan(0.6);
      expect(frame.value[2]).toBeCloseTo(out[0]!.value[2], 1);
      if (dir === 'ltr') expect(Math.abs(frame.value[0] - out[0]!.value[0])).toBeLessThan(0.6);
    }
    expect(await page.evaluate(() => app.log)).toEqual(['opened', 'closed']);
  });

  it('keeps the size and the place of the rows while the surface grows over them', async () => {
    const page = await open({ speed: 6 });
    const seen = await watch(page, () => {
      const row = probe.at('scale');
      return row.checkVisibility() ? [probe.box('scale').x, probe.box('scale').width, probe.box('scale').y] : null;
    }, () => page.click('#trigger'));
    const rows = seen.filter((value) => value !== null);
    expect(new Set(rows.map(String)).size, JSON.stringify(rows)).toBe(1);
  });

  it('turns halfway from the size it has at the speed it has, both ways', async () => {
    const speed = 8;
    const page = await open({ speed });
    const closed = (await box(page, 'trigger')).height;
    const full = (await opened(page)).height;
    await page.keyboard.press('Escape');
    await isClosed(page);

    const reading = await frames(page, async () => {
      await page.click('#trigger');
      await reaches(page, closed + (full - closed) * 0.4, 'above');
      await page.keyboard.press('Escape');
      await reaches(page, closed + (full - closed) * 0.3, 'below');
      await page.evaluate(() => app.open.set(true));
    });
    const heights = sizes(reading, 'height');
    // No step is longer than the fastest a spring of this travel goes in the time of the step.
    for (let at = 1; at < reading.length; at++) {
      const time = Math.max(reading[at]!.since - reading[at - 1]!.since, 1000 / 60);
      expect(Math.abs(heights[at]! - heights[at - 1]!), `step ${at} of ${heights.join(' ')}`).toBeLessThan(limit(full - closed, speed) * time * 1.25 + 1);
    }
    expect(heights.at(-1)).toBeCloseTo(full, 0);
    // It never was at either end between the two turns.
    const top = heights.findIndex((height, at) => at > 0 && heights[at + 1]! < height - 0.1);
    expect(heights[top]).toBeLessThan(full - 5);
    expect(heights[top]).toBeGreaterThan(closed + (full - closed) * 0.4);
    expect(Math.min(...heights.slice(top))).toBeGreaterThan(closed + 5);
    expect(await page.evaluate(() => app.log.filter((entry) => entry === 'closed'))).toHaveLength(1);
  });

  // The speed goes on over the turn: without it the surface would go back in the very next frame.
  it('still grows for a moment when it turns back at speed', async () => {
    const page = await open({ speed: 20 });
    const { before, after } = await page.evaluate(async () => {
      const height = () => document.querySelector('#content [data-slot="morph-select-surface"]')!.getBoundingClientRect().height;
      app.open.set(true);
      await probe.drawn();
      while (height() < 70) await probe.frame();
      const before = height();
      app.open.set(false);
      let after = before;
      for (let at = 0; at < 12; at++) {
        await probe.frame();
        after = Math.max(after, height());
      }
      return { before, after };
    });
    expect(after).toBeGreaterThan(before + 2);
  });

  it('folds into the size the trigger gets from the row that was chosen', async () => {
    const page = await open({ speed: 6 });
    await page.evaluate(() => app.width.set('auto'));
    const before = (await box(page, 'trigger')).width;
    await opened(page);
    // The surface has the new text from the start of its way back, so nothing changes as the trigger takes over.
    const text = page.evaluate(async () => {
      const lid = document.querySelector('#content [data-slot="morph-select-lid"]')!;
      while (probe.at('content').hasAttribute('data-open')) await probe.frame();
      return lid.textContent!.trim();
    });
    const seen = await frames(page, () => page.click('#scale'));
    expect(await text).toBe('Scale for larger teams');
    const trigger = await box(page, 'trigger');
    expect(trigger.width).toBeGreaterThan(before + 60);
    const last = seen.filter(({ shown }) => shown).at(-1)!;
    expect(Math.abs(last.width - trigger.width)).toBeLessThan(1.5);
    expect(await page.evaluate(() => [app.plan(), probe.at('value').textContent])).toEqual(['scale', 'Scale for larger teams']);
  });

  it('grows upward at the bottom of the window, and a long list scrolls inside to the chosen row', async () => {
    const page = await open({ speed: 4, viewport: { width: 900, height: 480 } });
    await page.evaluate(() => app.top.set(400));
    const trigger = await box(page, 'trigger');
    const seen = await frames(page, () => page.click('#trigger'));
    expect(await page.evaluate(() => probe.at('content').dataset['side'])).toBe('top');
    for (const frame of seen) expect(Math.abs(frame.bottom - trigger.bottom)).toBeLessThan(0.6);
    expect(seen.at(-1)!.y).toBeLessThan(trigger.y - 80);
    await page.keyboard.press('Escape');
    await isClosed(page);

    // Its rows are made as it opens, after ui-sdk placed it.
    const long = (await frames(page, () => page.click('#long-trigger'), 'long')).at(-1)!;
    expect(long.y).toBeGreaterThanOrEqual(7);
    expect(long.height).toBeGreaterThan(300);
    const [list, row] = await page.evaluate(() => {
      const list = document.querySelector('#long [data-slot="morph-select-list"]')!;
      return [list, probe.at('hour-30')].map((element) => element.getBoundingClientRect().toJSON() as DOMRect);
    });
    expect(row!.top).toBeGreaterThanOrEqual(list!.top - 1);
    expect(row!.bottom).toBeLessThanOrEqual(list!.bottom + 1);
    await page.keyboard.type('hour-12');
    await page.keyboard.press('Enter');
    await isClosed(page, 'long');
    expect(await page.evaluate(() => app.hour.value)).toBe('hour-12');
  });

  it('closes with a press on the row that stands for the trigger, and lets no press through to the page', async () => {
    const page = await open();
    const trigger = await box(page, 'trigger');
    await opened(page);
    await page.mouse.click(trigger.x + 20, trigger.y + 10);
    await isClosed(page);
    await opened(page);
    // The end of that row, past the trigger and over a link.
    const behind = await box(page, 'behind');
    expect(behind.x).toBeGreaterThan(trigger.right);
    await page.mouse.click(behind.x + 10, behind.y + 4);
    await isClosed(page);
    expect(await page.evaluate(() => app.log.includes('behind'))).toBe(false);
  });

  it('takes a press where the surface has not come yet as a press outside', async () => {
    const page = await open({ speed: 20 });
    await page.click('#trigger');
    await page.waitForFunction(() => probe.at('content').checkVisibility());
    const row = await box(page, 'scale');
    await page.mouse.click(row.x + 200, row.y + 10);
    await isClosed(page);
    expect(await page.evaluate(() => app.plan())).toBe('pro');
  });

  it('chooses the row a pressed pointer is let go on', async () => {
    const page = await open();
    const finger = await press(page, engine, 'mouse', 'trigger');
    await page.evaluate(() => probe.rest(() => probe.box('scale').y));
    const [from, to] = [await box(page, 'trigger'), await box(page, 'scale')];
    await finger.move(to.x + 30 - from.x - from.width / 2, to.y + to.height / 2 - from.y - from.height / 2);
    await finger.release();
    await isClosed(page);
    expect(await page.evaluate(() => app.plan())).toBe('scale');
  });

  it.each([false, true])('glides its highlight, finds a row by its first letter and gives focus back, virtualFocus %s', async (virtual) => {
    const page = await open({ speed: 4 });
    await page.evaluate((virtual) => app.virtual.set(virtual), virtual);
    await page.focus('#trigger');
    await opened(page, () => page.keyboard.press('Enter'));
    expect(await page.evaluate(() => document.activeElement?.id)).toBe(virtual ? 'trigger' : 'pro');
    const tops = await watch(page, () => document.querySelector('#content [data-slot="select-highlight-item"]')!.getBoundingClientRect().y, () => page.keyboard.press('s'));
    expect(middle(tops).length).toBeGreaterThan(1);
    expect(tops.at(-1)).toBeCloseTo((await box(page, 'scale')).y, 0);
    await page.keyboard.press('Enter');
    await isClosed(page);
    expect(await page.evaluate(() => [app.plan(), document.activeElement?.id])).toEqual(['scale', 'trigger']);
  });

  // With its blur on the host, a translucent menu would blur the page where the surface has not come.
  it('has the hooks of the menu color on the surface alone', async () => {
    const page = await open();
    const hooked = await page.evaluate(() => [...document.querySelectorAll('#content, #content *')].filter((element) => element.matches('.cn-menu-target, .cn-menu-translucent')).map((element) => element.getAttribute('data-slot')));
    expect(hooked).toEqual(['morph-select-surface']);
    expect(await page.evaluate(() => getComputedStyle(probe.at('content')).backgroundColor)).toBe('rgba(0, 0, 0, 0)');
  });

  it('is a sheet on a small touch screen, and does not grow', async () => {
    const first = await open();
    const { userAgent: _, defaultBrowserType: __, ...phone } = devices['iPhone 13'];
    const context = await first.context().browser()!.newContext(phone);
    await context.route(`${new URL(first.url()).origin}/**`, async (route) => {
      const url = route.request().url();
      const body = await first.evaluate((url) => fetch(url).then((response) => response.text()), url);
      await route.fulfill({ contentType: `${url.endsWith('.js') ? 'text/javascript' : 'text/html'}; charset=utf-8`, body: body.replace('<head>', '<head><meta name="viewport" content="width=device-width">') });
    });
    await context.addInitScript(install);
    const page = await context.newPage();
    await page.goto(first.url());
    await page.waitForFunction(() => globalThis.app !== undefined);
    const seen = await watch(page, () => {
      const surface = document.querySelector('#content [data-slot="morph-select-surface"]')!;
      // WebKit gives a size that is a few millionths of a pixel off while the sheet slides.
      return surface.checkVisibility() ? [surface.getBoundingClientRect().width, surface.getBoundingClientRect().height].map(Math.round) : null;
    }, () => page.tap('#trigger'));
    expect(await page.evaluate(() => probe.at('content').getAttribute('data-presentation'))).toBe('sheet');
    expect([...new Set(seen.filter((size) => size !== null).map(String))], JSON.stringify(seen)).toHaveLength(1);
    await page.evaluate(() => probe.rest(() => probe.box('content').y));
    const sheet = await page.evaluate(() => document.querySelector('#content [data-slot="morph-select-surface"]')!.getBoundingClientRect().toJSON() as DOMRect);
    const { width, height } = page.viewportSize()!;
    expect([sheet.x, sheet.width]).toEqual([0, width]);
    expect(sheet.bottom).toBeCloseTo(height, 0);
    expect(await page.evaluate(() => [document.querySelector('#content [data-slot="morph-select-lid"]')!.checkVisibility(), getComputedStyle(probe.at('trigger')).opacity])).toEqual([false, '1']);
    expect((await box(page, 'scale')).height).toBeGreaterThanOrEqual(44);
    await page.tap('#scale');
    await isClosed(page);
    expect(await page.evaluate(() => app.plan())).toBe('scale');
    await context.close();
  });

  it.each([{ system: 'reduce' }, { motion: 'reduced' }] as const)('fades and does not move under reduced motion: %o', async (options) => {
    const page = await open({ ...options, speed: 4 });
    const read = () => {
      const content = probe.at('content');
      const surface = content.querySelector('[data-slot="morph-select-surface"]')!;
      return content.checkVisibility() ? { opacity: Number(getComputedStyle(content).opacity), height: surface.getBoundingClientRect().height } : null;
    };
    for (const act of [() => page.click('#trigger'), () => page.keyboard.press('Escape')]) {
      const seen = (await watch(page, read, act)).filter((frame) => frame !== null);
      expect(new Set(seen.map(({ height }) => height)).size).toBe(1);
      expect(seen.some(({ opacity }) => opacity > 0.05 && opacity < 0.95)).toBe(true);
    }
    await isClosed(page);
    expect(await page.evaluate(() => getComputedStyle(probe.at('trigger')).opacity)).toBe('1');
  });

  it('opens and closes at once at level none', async () => {
    const page = await open({ motion: 'none' });
    const seen = await frames(page, () => page.click('#trigger'));
    expect(new Set(sizes(seen, 'height')).size).toBe(2);
    await page.keyboard.press('Escape');
    await isClosed(page);
    expect(await page.evaluate(() => getComputedStyle(probe.at('trigger')).opacity)).toBe('1');
  });
});
