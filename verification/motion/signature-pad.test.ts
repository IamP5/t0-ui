// What the signature pad draws. jsdom has no canvas and no layout, so the width of a line, the size of
// the canvas, its color and its images are read here from the pixels.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';
import { grab, watch } from './hand';
import { buildPage, describeMotion } from './harness';
import type { App } from './pages/signature-pad';

const source = () => buildPage('signature-pad', ['signature-pad/signature-pad.ts', 'button/button.ts'].map((file) => `projects/registry/styles/ui-sdk-nova/ui/${file}`));

interface Ink {
  /** The size of the canvas in its own pixels. */
  readonly size: readonly [number, number];
  /** How much is drawn, as the sum of the opacity of every pixel. */
  readonly amount: number;
  /** The first and the last column and row with ink, in CSS pixels. */
  readonly box: readonly number[];
  /** The red part of the color, from 0 to 255. */
  readonly red: number;
}
declare global {
  var ink: (id: string) => Ink;
  /** The thickness of the ink in a column, in CSS pixels. */
  var thick: (id: string, x: number) => number;
}

const install = () => {
  const pixels = (id: string) => {
    const canvas = probe.at(id) as unknown as HTMLCanvasElement;
    return { canvas, data: canvas.getContext('2d')!.getImageData(0, 0, canvas.width || 1, canvas.height || 1).data, density: canvas.width / canvas.clientWidth };
  };
  globalThis.ink = (id) => {
    const { canvas, data, density } = pixels(id);
    let [amount, red, left, top, right, bottom] = [0, 0, Infinity, Infinity, -1, -1];
    for (let at = 0; at < data.length; at += 4) {
      const alpha = data[at + 3]! / 255;
      if (!alpha) continue;
      amount += alpha;
      red += data[at]! * alpha;
      const [x, y] = [(at / 4) % canvas.width, Math.floor(at / 4 / canvas.width)];
      [left, top, right, bottom] = [Math.min(left, x), Math.min(top, y), Math.max(right, x + 1), Math.max(bottom, y + 1)];
    }
    return { size: [canvas.width, canvas.height], amount: Math.round(amount), box: [left, top, right, bottom].map((edge) => Math.round(edge / density)), red: Math.round(red / (amount || 1)) };
  };
  globalThis.thick = (id, x) => {
    const { canvas, data, density } = pixels(id);
    let sum = 0;
    for (let y = 0; y < canvas.height; y++) sum += data[(y * canvas.width + Math.round(x * density)) * 4 + 3]! / 255;
    return sum / density;
  };
};
const ink = (page: Page, id = 'pad') => page.evaluate((id) => ink(id), id);
const rest = async (page: Page, id = 'pad') => {
  await page.evaluate((id) => probe.rest(() => ink(id)), id);
  return ink(page, id);
};
/** Presses the canvas at a point inside its border. */
const down = async (page: Page, x: number, y: number) => {
  const box = await page.evaluate(() => probe.box('pad'));
  return grab(page, { x: box.x + 1 + x, y: box.y + 1 + y });
};
const strokes = (page: Page) => page.evaluate(() => (app as App).value()?.strokes.length ?? 0);

describeMotion('t0SignaturePad', source, ({ engine, open: openPage }) => {
  const open = async (options?: Parameters<typeof openPage>[0]) => {
    const page = await openPage(options);
    await page.evaluate(install);
    return page;
  };

  it('draws the line under the pointer while it moves, and keeps it after the release', async () => {
    const page = await open();
    expect(await ink(page)).toMatchObject({ size: [400, 160], amount: 0 });
    const hand = await down(page, 50, 60);
    await page.evaluate(() => probe.drawn());
    expect((await ink(page)).box).toEqual([48, 58, 52, 62]);
    await hand.move(200, 40, { ms: 400, steps: 12 });
    const { box } = await ink(page);
    expect(box[0]).toBeGreaterThanOrEqual(48);
    expect(box[2]).toBeGreaterThan(249);
    expect(box[2]).toBeLessThan(253);
    expect(box[3]).toBeGreaterThan(99);
    expect(await strokes(page)).toBe(0);
    const drawn = await ink(page);
    const path = await watch(page, () => ink('pad').amount, () => hand.release());
    expect(await strokes(page)).toBe(1);
    expect(Math.min(...path)).toBeGreaterThan(drawn.amount * 0.95);
    expect((await rest(page)).box).toEqual(drawn.box);
  });

  it('draws a fast line thinner than a slow one', async () => {
    const page = await open();
    for (const [y, ms] of [[40, 2000], [110, 60]] as const) {
      const hand = await down(page, 30, y);
      await hand.move(300, 0, { ms, steps: 14 });
      await hand.release();
    }
    const width = (stroke: number) =>
      page.evaluate((at) => {
        const points = (app as App).value()!.strokes[at]!;
        return points[points.length - 3]!.width;
      }, stroke);
    const [slow, fast] = [await width(0), await width(1)];
    expect(slow).toBeGreaterThan(2);
    expect(fast).toBeLessThan(1.3);
    // What is drawn at the end is as thick as the value says.
    const sum = await page.evaluate(() => thick('pad', 300));
    expect(sum).toBeGreaterThan((slow + fast) * 0.8);
    expect(sum).toBeLessThan((slow + fast) * 1.25);
  });

  // No speed is known at the press. The first points take the width of the first speeds.
  it('starts a fast line thin, and keeps a tap as a dot of the full width', async () => {
    const page = await open();
    const fast = await down(page, 30, 110);
    await fast.move(300, 0, { ms: 60, steps: 14 });
    await fast.release();
    const tap = await down(page, 30, 40);
    await tap.release();
    const starts = await page.evaluate(() => (app as App).value()!.strokes.map((points) => [points.length, points[0]!.width, points[1]?.width]));
    expect(starts[0]![1]).toBeLessThan(1.5);
    expect(starts[0]![2]).toBeLessThan(1.5);
    expect(starts[1]).toEqual([1, 3, undefined]);
    // The start is as thin on the canvas as it is in the middle.
    const [start, middle] = await page.evaluate(() => [thick('pad', 32), thick('pad', 180)]);
    expect(start).toBeLessThan(middle * 1.5);
  });

  it('draws on past its edge, and not with the pointer of a hand that did not press it', async () => {
    const page = await open();
    const hand = await down(page, 350, 60);
    await hand.move(200, 0, { steps: 6 });
    await hand.move(0, 60, { steps: 3 });
    await hand.move(-180, 0, { steps: 6 });
    await hand.release();
    expect(await strokes(page)).toBe(1);
    expect((await rest(page)).box[3]).toBeGreaterThan(119);
    const { amount } = await ink(page);
    await page.mouse.move(100, 100);
    await page.evaluate(() => probe.drawn());
    expect((await ink(page)).amount).toBe(amount);
  });

  it('takes the line back on Escape', async () => {
    const page = await open();
    const hand = await down(page, 50, 60);
    await hand.move(100, 0);
    expect((await ink(page)).amount).toBeGreaterThan(50);
    await page.keyboard.press('Escape');
    await hand.move(50, 0);
    await hand.release();
    expect(await strokes(page)).toBe(0);
    expect((await rest(page)).amount).toBe(0);
  });

  it('has a pixel for each pixel of the screen', async () => {
    const page = await open(engine === 'chromium' ? {} : { before: () => Object.defineProperty(window, 'devicePixelRatio', { value: 3 }) });
    // As a window that moves to another screen.
    if (engine === 'chromium') {
      const session = await page.context().newCDPSession(page);
      await session.send('Emulation.setDeviceMetricsOverride', { width: 900, height: 700, deviceScaleFactor: 3, mobile: false });
      await page.waitForFunction(() => devicePixelRatio === 3);
    }
    const hand = await down(page, 50, 60);
    await hand.move(100, 0);
    await hand.release();
    const drawn = await rest(page);
    expect(drawn.size).toEqual([1200, 480]);
    expect(drawn.box[0]).toBeGreaterThanOrEqual(48);
    expect(drawn.box[2]).toBeLessThanOrEqual(152);
  });

  it('scales the signature with the pad, and shows it in every frame', async () => {
    const page = await open();
    await page.evaluate(() => (app as App).value.set((app as App).saved));
    expect((await rest(page)).box).toEqual([38, 38, 162, 122]);
    const path = await watch(
      page,
      () => [ink('pad').size[0], ink('pad').amount > 0] as const,
      () =>
        page.evaluate(async () => {
          for (const width of [352, 302, 252, 202]) {
            probe.at('box').style.width = `${width}px`;
            await probe.frame();
          }
        }),
    );
    expect(path.at(-1)).toEqual([200, true]);
    expect(path.every(([, shown]) => shown)).toBe(true);
    expect((await rest(page)).box).toEqual([19, 19, 81, 61]);
    // A new line on the smaller pad is where the pointer is, and as thick as before.
    const hand = await down(page, 100, 150);
    await hand.release();
    expect((await rest(page)).box[3]).toBe(152);
  });

  it('cuts a signature at its own edge on a pad of another shape', async () => {
    const page = await open();
    // Signed on a pad half as wide, with a line that went on past its right edge and its lower one.
    await page.evaluate(() =>
      (app as App).value.set({ width: 200, height: 160, strokes: [[100, 180, 260, 340].map((x) => ({ x, y: 40, width: 4 })), [120, 160, 200].map((y) => ({ x: 50, y, width: 4 }))] }),
    );
    expect((await rest(page)).box).toEqual([48, 38, 200, 160]);
    // What is taken away fades inside the same edge.
    const page2 = await open({ speed: 6 });
    await page2.evaluate(() => (app as App).value.set({ width: 200, height: 160, strokes: [[100, 180, 260, 340].map((x) => ({ x, y: 40, width: 4 }))] }));
    await rest(page2);
    const seen = await watch(page2, () => ink('pad').box[2]!, () => page2.click('#clear'));
    expect(Math.max(...seen.filter((right) => right > 0))).toBe(200);
  });

  it('draws on a pad that is hidden at first', async () => {
    const page = await open();
    await page.evaluate(() => (probe.at('closed').hidden = false));
    const { size, box } = await rest(page, 'saved');
    expect(size[0]).toBe(200);
    expect(box).toEqual([19, 19, 81, 61]);
  });

  it('puts the line under the pointer while the pad is drawn smaller than it is', async () => {
    const page = await open();
    await page.evaluate(() => Object.assign(probe.at('box').style, { scale: '0.5', transformOrigin: '0 0' }));
    const hand = await down(page, 99, 39);
    await hand.release();
    const [left, top, right, bottom] = (await rest(page)).box as number[];
    expect(Math.abs((left! + right!) / 2 - 199)).toBeLessThanOrEqual(1);
    expect(Math.abs((top! + bottom!) / 2 - 79)).toBeLessThanOrEqual(1);
  });

  it.each(['default', 'reduced', 'none'] as const)('draws its ink in the new color when the theme changes, with motion %s', async (motion) => {
    const page = await open({ motion });
    await page.evaluate(() => (app as App).value.set((app as App).saved));
    expect((await rest(page)).red).toBeLessThan(40);
    await page.evaluate(() => document.documentElement.classList.add('dark'));
    await expect.poll(async () => (await ink(page)).red).toBeGreaterThan(200);
    // An app that switches its theme may turn every transition off for that moment.
    await page.evaluate(async () => {
      const off = document.head.appendChild(Object.assign(document.createElement('style'), { textContent: '* { transition: none !important }' }));
      document.documentElement.classList.remove('dark');
      void getComputedStyle(document.body).color;
      await new Promise((done) => setTimeout(done, 1));
      off.remove();
    });
    await expect.poll(async () => (await ink(page)).red).toBeLessThan(40);
    await page.evaluate(() => document.documentElement.classList.add('dark'));
    await expect.poll(async () => (await ink(page)).red).toBeGreaterThan(200);
    // And when a class on the canvas alone changes it.
    await page.evaluate(() => (probe.at('pad').style.color = 'rgb(120, 0, 0)'));
    await expect.poll(async () => (await ink(page)).red).toBe(120);
  });

  it('draws ink that lets the light through evenly, where lines cross too', async () => {
    const page = await open();
    await page.evaluate(() => {
      probe.at('pad').style.color = 'rgb(0 0 0 / 0.5)';
      const { width, height, strokes } = (app as App).saved;
      (app as App).value.set({ width, height, strokes: [...strokes, [{ x: 100, y: 10, width: 4 }, { x: 100, y: 150, width: 4 }]] });
    });
    await rest(page);
    const most = await page.evaluate(() => {
      const canvas = probe.at('pad') as unknown as HTMLCanvasElement;
      return Math.max(...canvas.getContext('2d')!.getImageData(0, 0, 400, 160).data.filter((_, at) => at % 4 === 3));
    });
    expect([127, 128]).toContain(most);
  });

  it('keeps the line on the pad until an app that saves it first gives it back', async () => {
    const page = await open();
    await page.evaluate(() => ((app as App).wait = 300));
    const hand = await down(page, 50, 60);
    await hand.move(150, 0);
    const { amount } = await ink(page);
    const path = await watch(page, () => ink('pad').amount, async () => {
      await hand.release();
      await page.waitForFunction(() => (app as App).value() !== null);
    });
    expect(Math.min(...path)).toBeGreaterThan(amount * 0.95);
  });

  it('fades what was cleared, and leaves a stroke that stays alone', async () => {
    const page = await open({ speed: 6 });
    await page.evaluate(() => (app as App).value.set((app as App).saved));
    const { amount } = await rest(page);
    const undone = await watch(page, () => ink('pad').amount, () => page.evaluate(() => (app as App).pad().undo()));
    expect(undone.at(-1)).toBeGreaterThan(amount * 0.45);
    expect(undone.at(-1)).toBeLessThan(amount * 0.55);
    expect(undone.filter((part) => part > amount * 0.55 && part < amount * 0.95).length).toBeGreaterThan(1);
    const cleared = await watch(page, () => ink('pad').amount, () => page.click('#clear'));
    expect(cleared.at(-1)).toBe(0);
    expect(cleared.filter((part) => part > amount * 0.05 && part < amount * 0.45).length).toBeGreaterThan(1);
  });

  it('takes it away at once with the motion level at none', async () => {
    const page = await open({ motion: 'none' });
    await page.evaluate(() => (app as App).value.set((app as App).saved));
    const { amount } = await rest(page);
    expect(await watch(page, () => ink('pad').amount, () => page.click('#clear'))).toEqual([amount, 0]);
  });

  it('gives an image with black ink in a dark theme, on white where the type needs it, and cut to the ink', async () => {
    const page = await open();
    await page.evaluate(() => {
      document.documentElement.classList.add('dark');
      (app as App).value.set((app as App).saved);
    });
    await rest(page);
    const read = (options?: object) =>
      page.evaluate(async (options) => {
        const url = (app as App).pad().toDataURL(options);
        const image = new Image();
        image.src = url;
        await image.decode();
        const canvas = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height });
        const context = canvas.getContext('2d')!;
        context.drawImage(image, 0, 0);
        const at = (x: number, y: number) => [...context.getImageData(x, y, 1, 1).data];
        const scale = image.width / 400;
        return { type: url.slice(5, url.indexOf(';')), size: [image.width, image.height], corner: at(0, 0), line: at(100 * scale, 40 * scale) };
      }, options);
    expect(await read()).toEqual({ type: 'image/png', size: [800, 320], corner: [0, 0, 0, 0], line: [0, 0, 0, 255] });
    const photo = await read({ type: 'image/jpeg', scale: 1 });
    expect([photo.type, photo.size]).toEqual(['image/jpeg', [400, 160]]);
    expect(photo.corner[0]).toBeGreaterThan(250);
    expect(photo.line[0]).toBeLessThan(40);
    // 40 to 160 and 40 to 120, and 4 pixels on each side.
    expect((await read({ trim: true, scale: 1 })).size).toEqual([128, 88]);
    // A line that went on past the edge has points out there. The image ends where the pad did.
    await page.evaluate(() => (app as App).value.set({ width: 400, height: 160, strokes: [[200, 330, 460, 590].map((x) => ({ x, y: 80, width: 4 }))] }));
    await rest(page);
    expect((await read({ trim: true, scale: 1 })).size).toEqual([204, 8]);
    expect(await page.evaluate(() => ((app as App).value.set(null), new Promise((done) => setTimeout(() => done((app as App).pad().toDataURL()), 50))))).toBe('');
  });
});
