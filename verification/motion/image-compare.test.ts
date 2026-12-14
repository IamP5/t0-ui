// Where the split, the line and the thumb of the image compare are on the page, and how they get
// there. The clip, the line and the thumb read one place, so a test reads all three at once.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';
import { STYLES } from '../../scripts/styles';
import { buildPage, describeMotion } from './harness';
import type { App } from './pages/image-compare';

const source = () => buildPage('image-compare', ['projects/registry/styles/ui-sdk-nova/ui/image-compare/image-compare.ts']);

/** The frames are 400 by 200 pixels. The thumb stays 24 pixels inside an edge. */
const WIDTH = 400;
const INSET = 24;

declare global {
  var look: (id: string) => { clip: number[]; line: number; thumb: number; inside: boolean };
}

/** Puts `look` on the page. It gives the distances from the left edge, or from the top of a vertical frame. */
const withLook = (page: Page) =>
  page.evaluate(() => {
    globalThis.look = (id) => {
      const root = probe.at(id);
      const vertical = root.dataset['orientation'] === 'vertical';
      const box = root.getBoundingClientRect();
      const size = vertical ? box.height : box.width;
      const thumb = root.querySelector('[data-slot="slider-thumb"]')!.getBoundingClientRect();
      const line = getComputedStyle(root.querySelector('[data-slot="image-compare-handle"]')!, '::before');
      const clip = getComputedStyle(root.querySelector('[data-slot="image-compare-before"]')!).clipPath;
      const round = (value: number) => Math.round(value * 10) / 10;
      return {
        // top, right, bottom and left, in pixels
        clip: clip.match(/inset\((.*)\)/)![1]!.split(' ').map((part) => round(part.endsWith('%') ? (parseFloat(part) / 100) * size : parseFloat(part))),
        line: round(parseFloat(vertical ? line.top : line.left) + 1 + parseFloat(vertical ? line.marginTop : line.marginLeft)),
        thumb: round(vertical ? thumb.y + thumb.height / 2 - box.y : thumb.x + thumb.width / 2 - box.x),
        inside: thumb.left >= box.left && thumb.right <= box.right && thumb.top >= box.top && thumb.bottom <= box.bottom,
      };
    };
  });
const look = (page: Page, id = 'frame') => page.evaluate((frame) => look(frame), id);
const rest = (page: Page, id = 'frame') => page.evaluate((frame) => probe.rest(() => look(frame)), id);
const press = async (page: Page, x: number, id = 'frame') => {
  const box = await page.evaluate((frame) => probe.box(frame), id);
  await page.mouse.move(box.x + x, box.y + 30);
  await page.mouse.down();
};
const clamp = (x: number) => Math.min(WIDTH - INSET, Math.max(INSET, x));

describeMotion('t0ImageCompare', source, ({ engine, open: openPage }) => {
  const open = async (options?: Parameters<typeof openPage>[0]) => {
    const page = await openPage(options);
    await withLook(page);
    return page;
  };

  it('starts at its value, with the line and the thumb on the split', async () => {
    const page = await open();
    expect(await look(page)).toEqual({ clip: [0, 200, 0, 0], line: 200, thumb: 200, inside: true });
    // Vertical counts from the bottom, as the ui-sdk slider does. The before image is above.
    expect(await look(page, 'tall')).toMatchObject({ clip: [0, 0, 50], line: 150, thumb: 150, inside: true });
  });

  // A form writes the first value after the first render.
  it('is at the value of a form at load with no glide', async () => {
    const page = await open({ speed: 8 });
    await page.evaluate(() => probe.drawn());
    expect(await look(page, 'model')).toMatchObject({ line: 300, thumb: 300 });
    await page.evaluate(() => (app as App).model.set(25));
    const path = await rest(page, 'model');
    expect(path.filter(({ line }) => line > 105 && line < 295).length).toBeGreaterThan(2);
  });

  it('takes the height of its image, or the shape of its class', async () => {
    const page = await open();
    const size = (id: string) => page.evaluate((frame) => { const { width, height } = probe.box(frame); return [width, height]; }, id);
    expect(await size('frame')).toEqual([400, 200]);
    expect(await size('before')).toEqual([400, 200]);
    // A portrait image in a landscape frame, which a flex column would stretch.
    expect(await size('framed')).toEqual([320, 180]);
  });

  it('glides to a press through the places between, and ends under the pointer', async () => {
    const page = await open({ speed: 2 });
    await press(page, 340);
    const path = await rest(page);
    await page.mouse.up();
    expect(path.at(-1)).toEqual({ clip: [0, 60, 0, 0], line: 340, thumb: 340, inside: true });
    expect(path.filter(({ line }) => line > 205 && line < 335).length).toBeGreaterThan(2);
    for (const { clip, line, thumb } of path) {
      expect(Math.abs(WIDTH - clip[1]! - line), 'the clip and the line').toBeLessThan(0.6);
      expect(Math.abs(thumb - clamp(line)), 'the thumb and the line').toBeLessThan(0.6);
    }
  });

  it('glides with a key', async () => {
    const page = await open({ speed: 2 });
    await page.evaluate(() => probe.at('frame').querySelector('input')!.focus());
    await page.keyboard.press('End');
    const path = await rest(page);
    expect(path.filter(({ line }) => line > 205 && line < 395).length).toBeGreaterThan(2);
    expect(path.at(-1)).toEqual({ clip: [0, 0, 0, 0], line: 400, thumb: 376, inside: true });
  });

  it('keeps the thumb in the frame at the level expressive, where the spring passes its end', async () => {
    const page = await open({ motion: 'expressive', speed: 2 });
    await press(page, 396);
    const path = await rest(page);
    await page.mouse.up();
    expect(path.every(({ inside }) => inside)).toBe(true);
    expect(path.at(-1)).toMatchObject({ line: 396, thumb: 376 });
  });

  it('follows a drag of the thumb with no delay', async () => {
    const page = await open({ speed: 8 });
    const box = await page.evaluate(() => probe.box('frame'));
    // Off the center of the thumb, which keeps that distance.
    await page.mouse.move(box.x + 206, box.y + 100);
    await page.mouse.down();
    for (const x of [220, 300, 120, 40]) {
      await page.mouse.move(box.x + x + 6, box.y + 150);
      await page.evaluate((line) => new Promise<void>((done, fail) => {
        const limit = performance.now() + 5000;
        const read = () => (Math.abs(look('frame').line - line) < 0.6 ? done() : performance.now() > limit ? fail(new Error(`the line is at ${look('frame').line}, not ${line}`)) : requestAnimationFrame(read));
        read();
      }), x);
      // A glide would still be on its way: at this speed one takes seconds.
      expect(await page.evaluate(() => parseFloat(probe.at('frame').style.getPropertyValue('--image-compare-lag') || '0'))).toBe(0);
    }
    await page.mouse.up();
    expect(await look(page)).toEqual({ clip: [0, 360, 0, 0], line: 40, thumb: 40, inside: true });
  });

  it('goes on with the glide when a press turns into a drag', async () => {
    const page = await open({ speed: 4 });
    await page.evaluate(() => {
      const seen: number[] = [];
      Object.assign(globalThis, { seen });
      const read = () => {
        seen.push(look('frame').line);
        requestAnimationFrame(read);
      };
      read();
    });
    await press(page, 380);
    const box = await page.evaluate(() => probe.box('frame'));
    await page.mouse.move(box.x + 376, box.y + 30);
    const path = await rest(page);
    await page.mouse.up();
    expect(path.at(-1)!.line).toBe(376);
    // The first drag step does not skip the rest of the way.
    const seen = await page.evaluate(() => (globalThis as unknown as { seen: number[] }).seen);
    expect(seen.filter((line) => line > 205 && line < 370).length).toBeGreaterThan(2);
  });

  it('eases a value the app sets, from where it is', async () => {
    const page = await open({ speed: 4 });
    await page.evaluate(() => (app as App).place.set(100));
    await page.waitForFunction(() => look('frame').line > 230);
    const turn = await page.evaluate(async () => {
      const from = look('frame').line;
      (app as App).place.set(0);
      await probe.drawn();
      return { from, to: look('frame').line };
    });
    // It turns around there and does not start again from the end it never reached.
    expect(turn.to).toBeGreaterThan(turn.from - 150);
    expect((await rest(page)).at(-1)).toMatchObject({ line: 0, thumb: 24 });
  });

  for (const [name, options] of [
    ['at the level none', { motion: 'none' }],
    ['at the level reduced', { motion: 'reduced' }],
    ['with the reduced motion of the system', { system: 'reduce' }],
  ] as const) {
    it(`jumps ${name}`, async () => {
      const page = await open(options);
      await press(page, 340);
      const path = await rest(page);
      await page.mouse.up();
      expect([...new Set(path.map(({ line }) => line))].filter((line) => line !== 200)).toEqual([340]);
    });
  }

  it('reads from right to left', async () => {
    const page = await open({ dir: 'rtl' });
    expect(await look(page, 'tall'), 'a vertical frame reads as it does from left to right').toMatchObject({ clip: [0, 0, 50], line: 150, thumb: 150 });
    await press(page, 100);
    const path = await rest(page);
    await page.mouse.up();
    // The before image is on the right, 300 pixels wide.
    expect(path.at(-1)).toEqual({ clip: [0, 0, 0, 100], line: 100, thumb: 100, inside: true });
    expect(await page.evaluate(() => (app as App).place())).toBe(75);
    await page.evaluate(() => probe.at('frame').querySelector('input')!.focus());
    await page.keyboard.press('ArrowLeft');
    expect(await page.evaluate(() => (app as App).place())).toBe(76);
  });

  it('moves up and down when vertical', async () => {
    const page = await open();
    await press(page, 100, 'tall');
    await rest(page, 'tall');
    await page.mouse.up();
    // 30 pixels from the top is 85% from the bottom.
    expect(await look(page, 'tall')).toMatchObject({ clip: [0, 0, 170], line: 30, thumb: 30 });
  });

  it('puts the value back when Escape ends a drag', async () => {
    const page = await open();
    await press(page, 340);
    await page.keyboard.press('Escape');
    expect((await rest(page)).at(-1)).toMatchObject({ line: 200, thumb: 200 });
    await page.mouse.up();
    expect(await page.evaluate(() => (app as App).commits)).toEqual([]);
  });

  // Playwright sends the touches of a finger, with the scroll they start, to Chromium alone.
  it.skipIf(engine !== 'chromium')('lets a finger scroll the page, and follows one that moves sideways', async () => {
    const page = await open();
    const session = await page.context().newCDPSession(page);
    await session.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', x = 0, y = 0) =>
      session.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    const state = () => page.evaluate(() => ({ place: (app as App).place(), commits: [...(app as App).commits] }));

    await touch('touchStart', 120, 200);
    for (let step = 1; step < 10; step++) await touch('touchMove', 120 + step, 200 - step * 12);
    await touch('touchEnd');
    await page.waitForFunction(() => scrollY > 40);
    expect(await state()).toEqual({ place: 50, commits: [] });

    // The page rolls on after the swipe.
    await page.evaluate(() => probe.rest(() => scrollY));
    await page.evaluate(() => scrollTo(0, 0));
    await touch('touchStart', 240, 100);
    for (let step = 1; step < 11; step++) await touch('touchMove', 240 + step * 10, 100 + step);
    await page.waitForFunction(() => (app as App).place() === 75);
    await touch('touchEnd');
    expect((await rest(page)).at(-1)).toMatchObject({ line: 300, thumb: 300 });
    expect(await page.evaluate(() => scrollY)).toBe(0);

    // A tap moves it too.
    await touch('touchStart', 140, 60);
    await touch('touchEnd');
    expect((await rest(page)).at(-1)).toMatchObject({ line: 100, thumb: 100 });
    expect(await state()).toEqual({ place: 25, commits: [75, 25] });
  });
});

// The frame clips what is outside it, and the thumb and its ring are as large as the style says. The
// app draws nova, so the thumb of each style is drawn alone, in the place ui-sdk gives it.
for (const style of STYLES) {
  const file = `projects/registry/styles/ui-sdk-${style}/ui/image-compare/image-compare.ts`;
  const thumb = /thumbClasses =\s*"([^"]+)"/.exec(readFileSync(join(import.meta.dirname, '../..', file), 'utf8'))![1]!;
  const frame = (orientation: string, at: string) => `
    <div style="position: relative; width: 400px; height: 200px; --image-compare-at: ${at}">
      <div class="${thumb}" data-orientation="${orientation}" style="position: absolute; ${orientation === 'horizontal' ? 'top' : 'left'}: 50%"><input style="position: absolute; opacity: 0" /></div>
    </div>`;
  const html = ['horizontal', 'vertical'].flatMap((orientation) => ['0%', '100%'].map((at) => frame(orientation, at))).join('');
  describeMotion(`the thumb of t0ImageCompare in ${style}`, async () => ({ ...(await source()), js: '', css: (await buildPage('image-compare', [file])).css }), ({ open }) => {
    it('keeps its focus ring whole at every edge, and draws it opaque with a white line around it', async () => {
      const page = await open({ html });
      for (const index of [0, 1, 2, 3]) {
        await page.locator('input').nth(index).focus();
        const seen = await page.evaluate(async (index) => {
          // Two styles fade the color of the line in.
          await probe.wait(300);
          const thumb = document.querySelectorAll('input')[index]!.parentElement!;
          const [box, at, style] = [thumb.parentElement!.getBoundingClientRect(), thumb.getBoundingClientRect(), getComputedStyle(thumb)];
          const ring = parseFloat(style.outlineOffset) + parseFloat(style.outlineWidth);
          return {
            line: [style.outlineStyle, style.outlineWidth, style.outlineColor],
            ring: style.getPropertyValue('--tw-ring-color'),
            own: style.getPropertyValue('--ring'),
            room: Math.min(at.left - box.left, box.right - at.right, at.top - box.top, box.bottom - at.bottom) - ring,
          };
        }, index);
        expect(seen.line).toEqual(['solid', '2px', 'rgb(255, 255, 255)']);
        expect(seen.ring).toBe(seen.own);
        expect(seen.room, `thumb ${index}`).toBeGreaterThanOrEqual(0);
      }
    });
  });
}
