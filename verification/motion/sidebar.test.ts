// The highlight of a sidebar menu against the button it is behind, in pixels, and the fade of a panel
// with a sub menu that moves its height. jsdom has no layout, so the specs of the component see neither.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';
import type { App } from './pages/sidebar';

declare const app: App;

/** How far the edges of two elements are apart, at most. */
const apart = (page: Page, one: string, other: string) =>
  page.evaluate(
    ([one, other]) => {
      const [a, b] = [probe.at(one!).getBoundingClientRect(), probe.at(other!).getBoundingClientRect()];
      return Math.max(...(['left', 'top', 'width', 'height'] as const).map((edge) => Math.abs(a[edge] - b[edge])));
    },
    [one, other],
  );
const settled = (page: Page, id: string) => page.evaluate((id) => probe.rest(() => Object.values(probe.box(id))), id);
/** A computed style once it no longer changes. */
const style = (page: Page, id: string, property: 'backgroundColor' | 'color' | 'opacity' | 'borderRadius' | 'visibility') =>
  page.evaluate(async ([id, property]) => (await probe.rest(() => getComputedStyle(probe.at(id!))[property as 'color'])).at(-1)!, [id, property]);

/** Safari moves the focus to a button with Option+Tab, and with Tab alone only to fields. */
const tab = (page: Page, keys = 'Tab') =>
  page.keyboard.press(page.context().browser()?.browserType().name() === 'webkit' ? `Alt+${keys}` : keys);

const CLEAR = 'rgba(0, 0, 0, 0)';
const MOVES = ['transform', 'width', 'height'];
const TREE = 'projects/registry/styles/ui-sdk-nova/ui';
const source = () =>
  buildPage('sidebar', ['sidebar', 'button', 'input', 'sheet', 'skeleton', 'collapsible'].map((name) => `${TREE}/${name}/${name}.ts`));

describeMotion('sidebar', source, ({ open }) => {
  it('is behind the active button at load, did not glide there, and draws its background and its corners', async () => {
    const page = await open();
    await page.evaluate(() => probe.wait(300));
    expect(await apart(page, 'fill', 'inbox')).toBeLessThan(0.1);
    const moved = (await page.evaluate(() => probe.transitions('fill'))).filter((property) => MOVES.includes(property));
    expect(moved).toEqual([]);
    const plain = await style(page, 'plain', 'backgroundColor');
    expect(plain).not.toBe(CLEAR);
    expect([await style(page, 'inbox', 'backgroundColor'), await style(page, 'fill', 'backgroundColor')]).toEqual([CLEAR, plain]);
    expect(await style(page, 'inbox', 'color')).toBe(await style(page, 'plain', 'color'));
    expect(await style(page, 'fill', 'borderRadius')).toBe(await style(page, 'plain', 'borderRadius'));
  });

  it.each(['default', 'expressive'] as const)('glides to the button that Enter presses, through the places between, and stays in the menu: %s', async (motion) => {
    const page = await open({ motion, speed: 3 });
    await page.focus('#trash');
    const ends = await page.evaluate(() => ({ from: probe.box('fill').y, to: probe.box('trash').y }));
    const seen = page.evaluate(
      () =>
        new Promise<{ top: number; bottom: number }[]>((done) =>
          probe.at('trash').addEventListener('click', () => void probe.rest(() => ({ top: probe.box('fill').y, bottom: probe.at('fill').getBoundingClientRect().bottom - probe.at('trash').getBoundingClientRect().bottom })).then(done), { once: true }),
        ),
    );
    await page.keyboard.press('Enter');
    const places = await seen;
    expect(places.filter(({ top }) => top > ends.from + 2 && top < ends.to - 2).length).toBeGreaterThan(2);
    expect(Math.max(...places.map(({ bottom }) => bottom))).toBeLessThan(0.1);
    // The button it lands on is a large one.
    expect(await apart(page, 'fill', 'trash')).toBeLessThan(0.1);
  });

  it('keeps the fill of the button under the mouse through a press, and drops it when the mouse leaves', async () => {
    const page = await open({ speed: 3 });
    await page.hover('#sent');
    const filled = await style(page, 'sent', 'backgroundColor');
    const seen = page.evaluate(
      () =>
        new Promise<string[]>((done) =>
          probe.at('sent').addEventListener('click', () => void probe.rest(() => [probe.box('fill').y, getComputedStyle(probe.at('sent')).backgroundColor] as const).then((all) => done(all.map(([, color]) => color))), { once: true }),
        ),
    );
    await page.click('#sent');
    const colors = await seen;
    expect(filled).not.toBe(CLEAR);
    expect(colors.length).toBeGreaterThan(3);
    expect(new Set(colors)).toEqual(new Set([filled]));
    await page.mouse.move(700, 10);
    expect(await style(page, 'sent', 'backgroundColor')).toBe(CLEAR);
    expect(await apart(page, 'fill', 'sent')).toBeLessThan(0.1);
  });

  it('goes from the menu to a button of the sub menu by a fade, in the highlight of the sub menu', async () => {
    const page = await open();
    await page.evaluate(() => app.active.set('travel'));
    expect([await style(page, 'fill', 'opacity'), await style(page, 'sub-fill', 'opacity')]).toEqual(['0', '1']);
    expect(await apart(page, 'sub-fill', 'travel')).toBeLessThan(0.1);
    expect(await style(page, 'travel', 'backgroundColor')).toBe(CLEAR);
    await page.evaluate(() => app.active.set('bills'));
    await settled(page, 'sub-fill');
    expect(await page.evaluate(() => probe.transitions('sub-fill'))).toContain('transform');
    expect(await apart(page, 'sub-fill', 'bills')).toBeLessThan(0.1);
  });

  it.each([false, true])('follows its button through a collapse to icons and back, with no glide: the sub menu is active %s', async (inSub) => {
    const page = await open({ speed: 2 });
    if (inSub) await page.evaluate(() => app.active.set('travel'));
    const [fill, button] = inSub ? ['sub-fill', 'travel'] : ['fill', 'inbox'];
    await settled(page, fill);
    const wide = await page.evaluate((id) => probe.box(id).width, button);
    for (const expanded of [false, true]) {
      const result = await page.evaluate(
        async ([fill, button, expanded]) => {
          const gap = () => (probe.at(button).checkVisibility() ? Math.abs(probe.box(fill).width - probe.box(button).width) : 0);
          app.expanded.set(expanded);
          const gaps = await probe.rest(() => [probe.box(button).width, probe.box('inset').x, gap()]);
          return { most: Math.max(...gaps.map(([, , gap]) => gap!)), steps: gaps.length };
        },
        [fill, button, expanded] as const,
      );
      expect(result.steps).toBeGreaterThan(3);
      // A change of less than a pixel may glide.
      expect(result.most).toBeLessThan(2);
      if (!inSub || expanded) expect(await apart(page, fill, button)).toBeLessThan(0.1);
    }
    expect(await page.evaluate((id) => probe.box(id).width, button)).toBe(wide);
  });

  it('fades the sub menu with its highlight while the panel around it moves its height', async () => {
    const page = await open({ speed: 3 });
    await page.evaluate(() => app.active.set('travel'));
    await settled(page, 'sub-fill');
    for (const shown of [false, true]) {
      const seen = await page.evaluate(async (shown) => {
        app.folders.set(shown);
        return probe.rest(() => ({
          height: probe.box('panel').height,
          opacity: Number(getComputedStyle(probe.at('panel')).opacity),
          // The panel fades the sub menu. A fade of its own would make it faint twice.
          own: Number(getComputedStyle(probe.at('sub')).opacity),
          gap: probe.at('travel').checkVisibility() ? Math.abs(probe.box('sub-fill').y - probe.box('travel').y) : 0,
        }));
      }, shown);
      expect(seen.filter(({ opacity, height }) => opacity > 0 && opacity < 1 && height > 0).length).toBeGreaterThan(1);
      expect(new Set(seen.map(({ own }) => own))).toEqual(new Set([1]));
      expect(seen.at(-1)!.height > 0).toBe(shown);
      if (shown) expect(seen.at(-1)).toMatchObject({ opacity: 1, gap: 0 });
    }
  });

  it('does not fade the sub menu of a panel that does not move', async () => {
    const page = await open({ speed: 3 });
    const seen = await page.evaluate(async () => {
      app.moves.set(false);
      await probe.drawn();
      const opacities = [];
      for (const shown of [false, true]) {
        app.folders.set(shown);
        opacities.push(...(await probe.rest(() => getComputedStyle(probe.at('panel')).opacity)));
      }
      return opacities;
    });
    expect(new Set(seen)).toEqual(new Set(['1']));
  });

  it('glides from button to button under the mouse, and the buttons it is behind have no fill of their own', async () => {
    const page = await open({ speed: 3 });
    const plain = await style(page, 'plain', 'backgroundColor');
    expect(await style(page, 'glow', 'opacity')).toBe('0');
    await page.hover('#news');
    expect([await style(page, 'glow', 'opacity'), await style(page, 'glow', 'backgroundColor')]).toEqual(['1', plain]);
    expect(await apart(page, 'glow', 'news')).toBeLessThan(0.1);
    expect((await page.evaluate(() => probe.transitions('glow'))).filter((property) => MOVES.includes(property))).toEqual([]);
    await page.hover('#jobs');
    await settled(page, 'glow');
    expect(await page.evaluate(() => probe.transitions('glow'))).toContain('transform');
    expect(await apart(page, 'glow', 'jobs')).toBeLessThan(0.1);
    expect([await style(page, 'news', 'backgroundColor'), await style(page, 'jobs', 'backgroundColor')]).toEqual([CLEAR, CLEAR]);
    await page.mouse.move(700, 10);
    expect(await style(page, 'glow', 'opacity')).toBe('0');
  });

  it('leaves the active button its fill in a menu that follows the mouse', async () => {
    const page = await open();
    const plain = await style(page, 'plain', 'backgroundColor');
    await page.hover('#news');
    expect(await style(page, 'current', 'backgroundColor')).toBe(plain);
    await page.hover('#current');
    expect(await style(page, 'current', 'backgroundColor')).toBe(plain);
  });

  it('follows the focus of the keyboard in a menu that follows the mouse', async () => {
    const page = await open({ speed: 3 });
    await page.focus('#news');
    expect(await apart(page, 'glow', 'news')).toBeLessThan(0.1);
    await tab(page);
    await settled(page, 'glow');
    expect(await apart(page, 'glow', 'jobs')).toBeLessThan(0.1);
    expect(await page.evaluate(() => probe.transitions('glow'))).toContain('transform');
  });

  // The buttons of a sub menu are not items of the menu around it, which would keep the last one lit.
  it('hides in a menu that follows the mouse while the mouse or the focus is in the sub menu', async () => {
    const page = await open();
    const shown = async () => [await style(page, 'glow', 'opacity'), await style(page, 'sub-glow', 'opacity')];
    await page.hover('#news');
    await page.hover('#deploy');
    expect(await shown()).toEqual(['0', '1']);
    await page.hover('#news');
    expect(await shown()).toEqual(['1', '0']);
    await page.mouse.move(700, 10);
    await page.focus('#current');
    await tab(page, 'Shift+Tab');
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('deploy');
    expect(await shown()).toEqual(['0', '1']);
    // The focus stays in the sub menu, and the mouse goes to a button of the menu.
    await page.hover('#news');
    expect((await shown())[0]).toBe('1');
    expect(await style(page, 'news', 'backgroundColor')).toBe(CLEAR);
  });

  it('takes another color as the docs page says: the fill on the highlight, the text on the button', async () => {
    const page = await open();
    const [fill, ink] = [await style(page, 'primary', 'backgroundColor'), await style(page, 'primary', 'color')];
    const look = async (button: string) => [await style(page, 'ink', 'backgroundColor'), await style(page, button, 'color'), await style(page, button, 'backgroundColor')];
    expect(await look('home')).toEqual([fill, ink, CLEAR]);
    // Under the mouse it has the same fill itself, so the one that is pressed has it at once.
    await page.hover('#home');
    expect(await look('home')).toEqual([fill, ink, fill]);
    await page.hover('#away');
    await page.mouse.down();
    await page.mouse.up();
    // The first frame in which it is the active one.
    const pressed = await page.evaluate(async () => {
      const button = probe.at('away');
      while (!button.hasAttribute('data-active')) await new Promise(requestAnimationFrame);
      const { color, backgroundColor } = getComputedStyle(button);
      return [color, backgroundColor];
    });
    expect(pressed).toEqual([ink, fill]);
    await page.mouse.move(800, 600);
    expect(await look('away')).toEqual([fill, ink, CLEAR]);
  });

  // The text of an active button is the color of the sidebar here, or close to it.
  it('keeps the text in another color readable until the highlight is there, also for a key', async () => {
    const page = await open({ speed: 3 });
    await page.evaluate(() => {
      const root = document.documentElement.style;
      for (const [name, level] of [['', 255], ['-foreground', 0], ['-accent', 240], ['-accent-foreground', 0], ['-primary', 0], ['-primary-foreground', 255]])
        root.setProperty(`--sidebar${name}`, `rgb(${level} ${level} ${level})`);
    });
    await style(page, 'home', 'color');
    await page.focus('#away');
    const seen = await page.evaluate(async () => {
      const row = probe.box('away');
      const frames = probe.rest(() => ({
        ink: Number(/\d+(\.\d+)?/.exec(getComputedStyle(probe.at('away')).color)![0]),
        covered: probe.box('ink').y + row.height / 2 > row.y,
      }));
      probe.at('away').click();
      return frames;
    });
    const before = seen.filter(({ covered }) => !covered).map(({ ink }) => ink);
    expect(before.length).toBeGreaterThan(1);
    expect(Math.max(...before)).toBeLessThan(140);
    expect(seen.at(-1)).toEqual({ ink: 255, covered: true });
  });

  it('gives a button it is behind the text color of an active one', async () => {
    const page = await open();
    const color = await page.evaluate(async () => {
      document.documentElement.style.setProperty('--sidebar-accent-foreground', 'rgb(1, 2, 3)');
      probe.at('news').focus();
      return (await probe.rest(() => getComputedStyle(probe.at('news')).color)).at(-1);
    });
    expect(color).toBe('rgb(1, 2, 3)');
  });

  it('is behind the active button each time the sheet of a narrow viewport opens', async () => {
    const page = await open({ viewport: { width: 390, height: 800 } });
    for (const name of ['inbox', 'sent']) {
      await page.evaluate(async (name) => {
        app.active.set(name);
        await probe.drawn();
        app.provider().setOpenMobile(true);
        await probe.drawn();
        await probe.rest(() => probe.box('fill'));
      }, name);
      expect(await style(page, 'fill', 'visibility')).toBe('visible');
      expect(await apart(page, 'fill', name)).toBeLessThan(0.1);
      await page.evaluate(async () => {
        app.provider().setOpenMobile(false);
        await probe.wait(600);
      });
    }
  });

  it('is on the pixel in a page that reads right to left, in the menu and the sub menu', async () => {
    const page = await open({ dir: 'rtl' });
    expect(await apart(page, 'fill', 'inbox')).toBeLessThan(0.1);
    await page.evaluate(() => app.active.set('travel'));
    await settled(page, 'sub-fill');
    expect(await apart(page, 'sub-fill', 'travel')).toBeLessThan(0.1);
  });

  it('is as faint as a disabled active button', async () => {
    const page = await open();
    expect([await style(page, 'faint', 'opacity'), await style(page, 'locked', 'opacity')]).toEqual(['0.5', '0.5']);
  });

  it.each(['reduced', 'none', 'system'] as const)('jumps to the next active button: %s', async (motion) => {
    const page = await open(motion === 'system' ? { system: 'reduce' } : { motion });
    const seen = await page.evaluate(async () => {
      await probe.wait(100);
      const ends = [probe.box('inbox').y, probe.box('sent').y];
      app.active.set('sent');
      return { tops: await probe.rest(() => probe.box('fill').y), ends };
    });
    expect(seen.tops.every((top) => seen.ends.some((end) => Math.abs(end - top) < 0.2))).toBe(true);
    expect(await apart(page, 'fill', 'sent')).toBeLessThan(0.1);
  });
});
