// The thumbs of a color picker as they are drawn: under the pointer in every frame of a drag, gliding to a
// color that comes from a key, a preset or the app, and larger while they are dragged. And what jsdom can
// not show: the hues of a slider, the painted canvas, a number typed into a channel, and the eye dropper.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { grab, watch } from './hand';
import { buildPage, describeMotion } from './harness';
import type { App } from './pages/color-picker';

declare const app: App;

const ui = 'projects/registry/styles/ui-sdk-nova/ui';
const source = () => buildPage('color-picker', ['color-picker', 'button', 'input', 'input-group', 'popover'].map((name) => `${ui}/${name}/${name}.ts`));

/** The middle of the thumb, from the start corner of its track at the top, in pixels. */
const place = ([track, thumb]: readonly [string, string]) => {
  const [a, b] = [probe.at(track).getBoundingClientRect(), probe.at(thumb).getBoundingClientRect()];
  return [b.x + b.width / 2 - a.x, b.y + b.height / 2 - a.y].map((value) => Math.round(value * 10) / 10) as [number, number];
};
const AREA = ['area', 'area-thumb'] as const;
const HUE = ['hue', 'hue-thumb'] as const;
const WIDE = ['wide', 'wide-thumb'] as const;
const UPRIGHT = ['upright', 'upright-thumb'] as const;
const scaleOf = (id: string) => Number(getComputedStyle(probe.at(id)).scale.replace('none', '1'));
const at = async (page: Page, id: string, x: number, y: number) => {
  const box = await page.evaluate((id) => probe.box(id), id);
  return { x: box.x + x, y: box.y + y };
};
/** Whether the values leave `from` and reach `to` through places between the two. */
const glides = (values: readonly number[]) => {
  const [from, to] = [values[0]!, values.at(-1)!];
  return values.some((value) => Math.abs(value - from) > 2 && Math.abs(value - to) > 2);
};
const near = (seen: readonly number[], expected: readonly number[], by = 1) => seen.forEach((value, index) => expect(Math.abs(value - expected[index]!), `${seen} is not ${expected}`).toBeLessThanOrEqual(by));

describeMotion('color picker', source, ({ open }) => {
  it('draws each thumb on its color at load, and moves nothing', async () => {
    const page = await open({ speed: 4 });
    const seen = await page.evaluate(async () => {
      await probe.wait(200);
      return document.getAnimations().length;
    });
    expect(seen).toBe(0);
    // #804040 is hue 0, saturation 50% and brightness 50%.
    near(await page.evaluate(place, AREA), [120, 80]);
    expect((await page.evaluate(place, HUE))[0]).toBe(0);
    const [, y] = await page.evaluate(place, UPRIGHT);
    const { height } = await page.evaluate(() => probe.box('upright'));
    near([y], [height * 0.4]);
  });

  it('puts the thumb under the pointer at the press, and keeps it there in every frame', async () => {
    const page = await open({ speed: 4 });
    await page.evaluate(() => probe.wait(100));
    const start = await at(page, 'area', 40, 120);
    let hand!: Awaited<ReturnType<typeof grab>>;
    // The app binds the color of the first picker. The second one holds its own, and moves its thumb sooner.
    const own = await at(page, 'wide', 120, 120);
    const alone = await watch(page, place, async () => (hand = await grab(page, own)), WIDE);
    expect(alone.length).toBeLessThanOrEqual(2);
    near(alone.at(-1)!, [120, 120]);
    await hand.release();
    const pressed = await watch(page, place, async () => (hand = await grab(page, start)), AREA);
    expect(pressed.length).toBeLessThanOrEqual(2);
    near(pressed.at(-1)!, [40, 120]);
    const dragged = await watch(page, place, () => hand.move(100, -60), AREA);
    // Six moves, so no place but theirs, each on the line the pointer draws.
    expect(dragged.length).toBeLessThanOrEqual(8);
    for (const [x, y] of dragged) near([y], [120 - (x - 40) * 0.6], 2);
    near(dragged.at(-1)!, [140, 60]);
    await hand.release();
  });

  it('is larger while it is dragged, and only then', async () => {
    const page = await open({ speed: 2 });
    const hand = await grab(page, await at(page, 'hue', 60, 5));
    const larger = await page.evaluate((read) => probe.rest(() => Number(getComputedStyle(probe.at(read)).scale.replace('none', '1'))), 'hue-thumb');
    expect(larger.at(-1)).toBeCloseTo(1.2, 2);
    expect(await page.evaluate(scaleOf, 'area-thumb')).toBe(1);
    const back = await watch(page, scaleOf, () => hand.release(), 'hue-thumb');
    expect(back.at(-1)).toBe(1);
    expect(back.some((scale) => scale > 1.02 && scale < 1.18)).toBe(true);
  });

  it.each(['ltr', 'rtl'] as const)('glides to the color of a preset, a key and the app: %s', async (dir) => {
    const page = await open({ speed: 4, dir });
    await page.evaluate(() => probe.wait(100));
    const x = (share: number, width = 240) => width * (dir === 'ltr' ? share : 1 - share);
    // Half a thumb of 16px is left free at each end of a slider.
    const hue = (share: number) => x(share, 224);
    // #1a66cc is hue 214, saturation 87% and brightness 80%.
    const preset = await watch(page, place, () => page.click('#preset'), AREA);
    expect([glides(preset.map(([x]) => x)), glides(preset.map(([, y]) => y))]).toEqual([true, true]);
    near(preset.at(-1)!, [x(0.873), 32]);
    near([(await page.evaluate(place, HUE))[0]], [hue(214.4 / 360)]);
    await page.focus('#hue-thumb');
    const key = await watch(page, place, () => page.keyboard.press('Home'), HUE);
    expect(glides(key.map(([x]) => x))).toBe(true);
    near([key.at(-1)![0]], [hue(0)]);
    const set = await watch(page, place, () => page.evaluate(() => app.color.set('#804040')), AREA);
    expect(glides(set.map(([x]) => x))).toBe(true);
    near(set.at(-1)!, [120, 80]);
  });

  it('follows the pointer from the right end to the left in RTL, and up on an upright slider', async () => {
    const page = await open({ dir: 'rtl' });
    const hand = await grab(page, await at(page, 'hue', 172, 5));
    await hand.move(-60, 0);
    await hand.release();
    near([(await page.evaluate(() => probe.rest(() => probe.box('hue-thumb').x + probe.box('hue-thumb').width / 2 - probe.box('hue').x))).at(-1)!], [112]);
    expect(await page.evaluate(() => probe.at('hue-thumb').getAttribute('aria-valuenow'))).toBe('180');
    const up = await grab(page, await at(page, 'upright', 5, 120));
    await up.move(0, -40);
    near(await page.evaluate(place, UPRIGHT), [5, 80]);
    await up.release();
  });

  // "#f97316" in a field that reads from the right is drawn as "f97316#": the sign has no direction, the letter after it has.
  it('writes a color from left to right in RTL, at the side where the page starts', async () => {
    const page = await open({ dir: 'rtl' });
    expect(await page.evaluate(() => [getComputedStyle(probe.at('text')).direction, getComputedStyle(probe.at('text')).textAlign])).toEqual(['ltr', 'right']);
    const ltr = await open();
    expect(await ltr.evaluate(() => [getComputedStyle(probe.at('text')).direction, getComputedStyle(probe.at('text')).textAlign])).toEqual(['ltr', 'start']);
  });

  it('glides to the nearest color that a screen can show when a drag ends past it', async () => {
    const page = await open({ speed: 4 });
    const hand = await grab(page, await at(page, 'wide', 120, 60));
    await hand.move(110, 0);
    near(await page.evaluate(place, WIDE), [230, 60], 2);
    const back = await watch(page, place, () => hand.release(), WIDE);
    expect(glides(back.map(([x]) => x))).toBe(true);
    expect(back.at(-1)![0]).toBeLessThan(220);
  });

  it.each(['ltr', 'rtl'] as const)('draws a track as long as its column, with a whole thumb at each end: %s', async (dir) => {
    const page = await open({ motion: 'none', dir });
    const read = () =>
      page.evaluate(() => {
        const box = (id: string) => probe.at(id).getBoundingClientRect();
        const drawn = (id: string) => {
          const [{ left, right, top, bottom }, style] = [box(id), getComputedStyle(probe.at(id), '::after')];
          return { left: left + parseFloat(style.left), right: right - parseFloat(style.right), top: top + parseFloat(style.top), bottom: bottom - parseFloat(style.bottom) };
        };
        const [area, hue, hueThumb, upright, uprightThumb] = [box('area'), drawn('hue'), box('hue-thumb'), drawn('upright'), box('upright-thumb')];
        return {
          column: [hue.left - area.left, hue.right - area.right],
          across: [hueThumb.left - hue.left, hue.right - hueThumb.right],
          // Its box is lower than the least height of an upright track.
          height: upright.bottom - upright.top,
          up: [uprightThumb.top - upright.top, upright.bottom - uprightThumb.bottom],
        };
      });
    for (const key of ['Home', 'End']) {
      for (const id of ['hue-thumb', 'upright-thumb']) {
        await page.focus(`#${id}`);
        await page.keyboard.press(key);
        await page.evaluate(() => probe.drawn());
      }
      const { column, across, up, height } = await read();
      near([...column, height], [0, 0, 160], 0.1);
      expect(Math.min(...across), key).toBeCloseTo(0, 0);
      expect(Math.min(...up), key).toBeCloseTo(0, 0);
    }
  });

  it('keeps the hues of OKLCH as they are while a drag goes past the colors of the screen', async () => {
    const page = await open();
    // The color of the second picker has the chroma it is drawn with. ui-sdk holds a larger one until the drag ends.
    const chroma = () =>
      page.evaluate(() => [...getComputedStyle(probe.at('oklch-hue'), '::after').backgroundImage.matchAll(/oklch\([\d.]+ ([\d.]+)/g)].map((match) => Number(match[1])));
    const hand = await grab(page, await at(page, 'wide', 120, 60));
    await hand.move(110, 0);
    const during = Math.max(...(await chroma()));
    await hand.release();
    await page.evaluate(() => probe.drawn());
    const after = Math.max(...(await chroma()));
    expect(after).toBeGreaterThan(0.05);
    expect(during).toBeCloseTo(after, 2);
  });

  it('shows which preset has focus, the chosen one too', async () => {
    const page = await open({ motion: 'none' });
    const look = () =>
      page.evaluate(() => {
        const { boxShadow, outlineStyle } = getComputedStyle(probe.at('preset'));
        const [, color, width] = /(?:^|, )((?:oklch|lab|rgb)a?\([^)]*\)) 0px 0px 0px ([1-9][\d.]*)px(?! inset)/.exec(boxShadow) ?? [];
        return { color, width: Number(width ?? 0), outlineStyle };
      });
    await page.focus('#channel');
    await page.keyboard.press('Tab');
    if ((await page.evaluate(() => document.activeElement!.id)) !== 'preset') await page.focus('#preset');
    const focused = await look();
    expect([focused.width, focused.outlineStyle]).toEqual([3, 'none']);
    expect(focused.color).not.toMatch(/\/|rgba/);
    await page.keyboard.press('Enter');
    // The line around it ends at 4px.
    const chosen = await look();
    expect([chosen.width, chosen.outlineStyle]).toEqual([6, 'solid']);
  });

  it('does not glide when a popover draws its thumb for the first time', async () => {
    const page = await open({ speed: 4 });
    const places = await watch(
      page,
      () => {
        const thumb = document.getElementById('popup-thumb');
        return thumb?.isConnected ? getComputedStyle(thumb).insetInlineStart : undefined;
      },
      () => page.click('#open'),
    );
    expect(new Set(places.filter((place) => place !== undefined)).size).toBeLessThanOrEqual(1);
  });

  it('shows every hue on the hue slider, whatever the color is', async () => {
    const page = await open();
    const image = () => page.evaluate(() => getComputedStyle(probe.at('hue'), '::after').backgroundImage);
    expect(await image()).toMatch(/linear-gradient\(to right in hsl longer hue/);
    await page.evaluate(() => app.color.set('#000000'));
    expect(await image()).toMatch(/linear-gradient\(to right in hsl longer hue/);
  });

  it('paints the colors of OKLCH on the canvas, and nothing past the edge of the screen', async () => {
    const page = await open();
    const alpha = await page.evaluate(async () => {
      await probe.wait(100);
      const canvas = probe.at('canvas') as HTMLCanvasElement;
      const read = (x: number, y: number) => canvas.getContext('2d')!.getImageData(Math.round(canvas.width * x), Math.round(canvas.height * y), 1, 1).data[3];
      return [read(0.1, 0.4), read(0.95, 0.05)];
    });
    expect(alpha).toEqual([255, 0]);
  });

  it('reads a number typed into a channel on Enter', async () => {
    const page = await open();
    await page.fill('#channel', '120');
    await page.keyboard.press('Enter');
    await expect.poll(() => page.evaluate(() => app.color())).toBe('#408040');
    expect(await page.inputValue('#text')).toBe('#408040');
  });

  it('shows the eye dropper only where the browser has one, and picks with it', async () => {
    const without = await open({ before: () => Reflect.deleteProperty(window, 'EyeDropper') });
    expect(await without.isVisible('#dropper')).toBe(false);
    const page = await open({
      before: () => Object.assign(window, { EyeDropper: class { open = () => Promise.resolve({ sRGBHex: '#123456' }); } }),
    });
    await page.click('#dropper');
    await expect.poll(() => page.evaluate(() => app.color())).toBe('#123456');
  });

  it('shrinks a preset under the press', async () => {
    const page = await open({ speed: 2 });
    const hand = await grab(page, 'preset');
    const scales = await page.evaluate(() => probe.rest(() => probe.box('preset').width));
    expect(scales.at(-1)).toBeLessThan(24);
    await hand.release();
    expect((await page.evaluate(() => probe.rest(() => probe.box('preset').width))).at(-1)).toBe(24);
  });

  it.each(['reduced', 'none', 'system'] as const)('puts the thumb on its color at once and keeps its size: %s', async (motion) => {
    const page = await open(motion === 'system' ? { system: 'reduce' } : { motion });
    await page.evaluate(() => probe.wait(100));
    const preset = await watch(page, place, () => page.click('#preset'), AREA);
    expect(preset).toHaveLength(2);
    const hand = await grab(page, await at(page, 'area', 40, 120));
    expect(await page.evaluate(() => probe.rest(() => getComputedStyle(probe.at('area-thumb')).scale))).toHaveLength(1);
    expect(await page.evaluate(scaleOf, 'area-thumb')).toBe(1);
    await hand.release();
  });
});
