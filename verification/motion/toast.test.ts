// A toast as it enters, makes place for another one, follows a swipe and leaves, and the icon of a
// toast that was loading. jsdom has no layout and no transition, so the specs of the component see
// none of it.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { buildPage, describeMotion, type OpenOptions } from './harness';
import type { App } from './pages/toast';

declare const app: App;

const TREE = 'projects/registry/styles/ui-sdk-nova/ui';
const source = () => buildPage('toast', [`${TREE}/toast/toast.ts`, `${TREE}/button/button.ts`]);

type Look = NonNullable<ReturnType<App['look']>>;
const STILL = [
  ['reduced', { motion: 'reduced' }],
  ['system', { system: 'reduce' }],
] as const satisfies readonly (readonly [string, OpenOptions])[];

/** What the toast looks like from the first frame it is on the page until it rests. */
const enter = (page: Page, title: string) =>
  page.evaluate(async (title) => {
    const seen = probe.rest(() => app.look(title));
    app.show(title);
    return (await seen).filter((look) => look !== undefined);
  }, title);
/** The same, from before it is dismissed until it is gone. */
const leave = (page: Page, title: string) =>
  page.evaluate(async (title) => {
    const seen = probe.rest(() => app.look(title) ?? null);
    app.queue.dismiss(title);
    return seen;
  }, title);
const between = (values: readonly number[], from: number, to: number) =>
  values.filter((value) => value > Math.min(from, to) + 2 && value < Math.max(from, to) - 2);
const shown = (seen: readonly (Look | null)[]) => seen.filter((look) => look !== null);

describeMotion('toast', source, ({ open }) => {
  it('slides in from below the window to the bottom, at its full height', async () => {
    const page = await open({ speed: 3 });
    const seen = await enter(page, 'One');
    const { y } = seen.at(-1)!;
    expect(seen[0]!.y).toBeGreaterThan(y + 50);
    expect(between(seen.map((look) => look.y), seen[0]!.y, y).length).toBeGreaterThan(3);
    expect(new Set(seen.map((look) => look.height)).size).toBe(1);
    expect(seen.at(-1)!.opacity).toBe(1);
    const gap = await page.evaluate(() => innerHeight - app.find('One')!.getBoundingClientRect().bottom);
    expect(Math.round(gap)).toBe(16);
  });

  it('slides out again when it is dismissed, and is gone', async () => {
    const page = await open({ speed: 6 });
    const { y } = (await enter(page, 'One')).at(-1)!;
    const seen = await leave(page, 'One');
    expect(seen.at(-1)).toBeNull();
    expect(Math.max(...shown(seen).map((look) => look.y))).toBeGreaterThan(y + 20);
  });

  it('stays above the toast that takes its place while it leaves', async () => {
    const page = await open({ speed: 6 });
    await enter(page, 'One');
    await enter(page, 'Two');
    const order = await page.evaluate(async () => {
      const depth = (title: string) => Number(getComputedStyle(app.find(title)!).zIndex);
      const before = depth('Two') - depth('One');
      app.queue.dismiss('Two');
      const seen = await probe.record(() => (app.find('Two') ? depth('Two') - depth('One') : 1), 600);
      return [before, Math.min(...seen)];
    });
    expect(Math.min(...order)).toBeGreaterThan(0);
  });

  it.each(STILL)('fades in and out in its place under reduced motion: %s', async (_name, options) => {
    const page = await open({ ...options, speed: 6 });
    const into = await enter(page, 'One');
    const out = shown(await leave(page, 'One'));
    for (const seen of [into, out]) {
      expect(new Set(seen.map((look) => look.y)).size).toBe(1);
      expect(seen.filter((look) => look.opacity > 0.02 && look.opacity < 0.98).length).toBeGreaterThan(2);
    }
    expect(into.at(-1)!.opacity).toBe(1);
    expect(await page.evaluate(() => app.find('One') === undefined)).toBe(true);
  });

  it('is there, and gone, at once at level none', async () => {
    const page = await open({ motion: 'none' });
    const into = await enter(page, 'One');
    // The first frame may still have `data-starting-style`.
    expect(into.length).toBeLessThanOrEqual(2);
    expect(into.at(-1)!.opacity).toBe(1);
    const out = shown(await leave(page, 'One'));
    expect(out.length).toBe(1);
  });

  it('glides up behind the next toast, and jumps there under reduced motion', async () => {
    const moved = async (options: OpenOptions) => {
      const page = await open(options);
      await enter(page, 'One');
      return page.evaluate(async () => {
        const seen = probe.rest(() => app.find('One')!.getBoundingClientRect().top);
        app.show('Two');
        return seen;
      });
    };
    const seen = await moved({ speed: 4 });
    expect(seen.at(-1)).toBeLessThan(seen[0]! - 5);
    expect(seen.length).toBeGreaterThan(4);
    expect(await moved({ motion: 'reduced', speed: 4 })).toHaveLength(2);
    expect(await moved({ motion: 'none' })).toHaveLength(2);
  });

  it('follows a swipe, returns after a short one, and leaves to the side of a long one', async () => {
    const page = await open({ speed: 3 });
    const { x, y } = (await enter(page, 'One')).at(-1)!;
    const look = () => page.evaluate(() => app.look('One') ?? null);
    const drag = async (by: number) => {
      await page.mouse.move(x + 60, y + 15);
      await page.mouse.down();
      for (const part of [0.25, 0.5, 0.75, 1]) await page.mouse.move(x + 60 + by * part, y + 15);
      await page.evaluate(() => probe.wait(150));
    };
    await drag(24);
    const held = (await look())!;
    expect(held.x).toBeGreaterThan(x + 10);
    const back = page.evaluate(() => {
      const gone = new Promise((done) => addEventListener('pointerup', done, { once: true }));
      return gone.then(() => probe.rest(() => app.look('One')!.x));
    });
    await page.evaluate(() => probe.drawn());
    await page.mouse.up();
    const xs = await back;
    expect(between(xs, held.x, x).length).toBeGreaterThan(0);
    expect(xs.at(-1)).toBe(x);

    await drag(200);
    const out = page.evaluate(() => {
      const gone = new Promise((done) => addEventListener('pointerup', done, { once: true }));
      return gone.then(() => probe.rest(() => app.look('One') ?? null));
    });
    await page.evaluate(() => probe.drawn());
    await page.mouse.up();
    const seen = await out;
    expect(seen.at(-1)).toBeNull();
    expect(Math.max(...shown(seen).map((look) => look.x))).toBeGreaterThan(x + 260);
  });

  it.each(STILL)('fades where a long swipe let go of it under reduced motion: %s', async (_name, options) => {
    const page = await open({ ...options, speed: 6 });
    const { x, y } = (await enter(page, 'One')).at(-1)!;
    await page.mouse.move(x + 60, y + 15);
    await page.mouse.down();
    for (const by of [50, 100, 150, 200]) await page.mouse.move(x + 60 + by, y + 15);
    const out = page.evaluate(() => {
      const gone = new Promise((done) => addEventListener('pointerup', done, { once: true }));
      return gone.then(() => probe.rest(() => app.look('One') ?? null));
    });
    await page.evaluate(() => probe.drawn());
    await page.mouse.up();
    const seen = shown(await out);
    expect(new Set(seen.map((look) => look.x))).toEqual(new Set([x + 200]));
    expect(seen.filter((look) => look.opacity > 0.02 && look.opacity < 0.98).length).toBeGreaterThan(2);
  });

  it.each(['default', 'reduced', 'none'] as const)('turns the loader into the icon of the result, in one place: %s', async (motion) => {
    const page = await open({ motion, ...(motion === 'none' ? {} : { speed: 6 }) });
    const seen = await page.evaluate(async () => {
      app.queue.loading('Saving', { id: 'save' });
      await probe.rest(() => app.look('Saving'));
      const icon = () => [...app.find('Sav')!.querySelectorAll('[data-slot="toast-icon"] > svg')];
      const [loader] = icon();
      // Its place in the toast, which may still be on the last half pixel of its way.
      const place = () => {
        const [icon, toast] = [loader!.parentElement!, app.find('Sav')!].map((element) => element.getBoundingClientRect());
        return [icon!.x - toast!.x, icon!.y - toast!.y, icon!.width, icon!.height];
      };
      const before = place();
      const looks = probe.rest(() =>
        icon().map((svg) => {
          const { opacity, scale } = getComputedStyle(svg);
          return { opacity: Number(opacity), scale: scale === 'none' ? 1 : parseFloat(scale) };
        }),
      );
      app.queue.success('Saved', { id: 'save', duration: Infinity });
      const all = await looks;
      const after = place();
      return { all, same: icon()[0] === loader, before, after, hidden: getComputedStyle(loader!).visibility };
    });
    const last = seen.all.at(-1)!;
    expect(seen.same).toBe(true);
    expect(seen.after).toEqual(seen.before);
    expect(seen.hidden).toBe('hidden');
    expect(last.map((look) => look.opacity)).toEqual([0, 1]);
    expect(last[1]!.scale).toBe(1);
    const both = seen.all.filter((icons) => icons.length === 2);
    const halfway = both.filter(([loader, result]) => [loader!, result!].some((look) => look.opacity > 0.02 && look.opacity < 0.98));
    if (motion === 'none') expect(halfway).toEqual([]);
    else expect(halfway.length).toBeGreaterThan(2);
    const smallest = Math.min(...both.map(([, result]) => result!.scale));
    if (motion === 'default') expect(smallest).toBeLessThan(0.95);
    else expect(smallest).toBe(1);
  });
});
