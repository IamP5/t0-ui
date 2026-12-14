// The changing path of the breadcrumb page: a new step slides in from its start side, a step that
// goes fades out, the steps that stay do not move, and the focus of a pressed step is kept.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';

const source = () =>
  buildPage('breadcrumb', [
    'projects/docs/src/app/examples/breadcrumb/path-demo.ts',
    ...['breadcrumb', 'button'].map((name) => `projects/registry/styles/ui-sdk-nova/ui/${name}/${name}.ts`),
  ]);

interface Step {
  readonly name: string;
  readonly x: number;
  readonly opacity: number;
}

/** Presses the folder or the step with this name, and gives the steps on each frame until they rest. */
const press = (page: Page, name: string): Promise<Step[][]> =>
  page.evaluate((name) => {
    const frames = probe.rest(() =>
      [...document.querySelectorAll('[data-slot="breadcrumb-item"]')].map((item) => ({
        name: item.textContent!.trim(),
        x: Math.round(item.getBoundingClientRect().x * 10) / 10,
        opacity: Number(getComputedStyle(item).opacity),
      })),
    );
    const controls = [...document.querySelectorAll<HTMLElement>('a[href], button')];
    controls.find((control) => control.textContent!.trim() === name)!.click();
    return frames;
  }, name);

const of = (frames: readonly Step[][], name: string) => frames.flatMap((steps) => steps.filter((step) => step.name === name));
const names = (steps: readonly Step[]) => steps.map((step) => step.name);

describeMotion('breadcrumb', source, ({ open }) => {
  it('does not move the steps the page opens with', async () => {
    const page = await open({ speed: 4 });
    const seen = await page.evaluate(() => ({
      running: document.getAnimations().length,
      opacities: [...document.querySelectorAll('ol > li')].map((item) => getComputedStyle(item).opacity),
    }));
    expect(seen).toEqual({ running: 0, opacities: ['1', '1', '1'] });
  });

  it.each(['ltr', 'rtl'] as const)('slides a new step in from its start side and leaves the others in place: %s', async (dir) => {
    const page = await open({ speed: 6, dir });
    const frames = await press(page, 'Website');
    const entering = of(frames, 'Website');
    const end = entering.at(-1)!;
    const way = dir === 'ltr' ? 1 : -1;
    expect(entering[0]!.opacity).toBeLessThan(0.5);
    expect((end.x - entering[0]!.x) * way).toBeGreaterThan(2);
    expect(entering.filter((step) => step.opacity > 0 && step.opacity < 1).length).toBeGreaterThan(2);
    expect(end.opacity).toBe(1);
    for (const name of ['Home', 'Projects']) expect(new Set(of(frames, name).map((step) => step.x)).size, name).toBe(1);
  });

  it('fades out the steps behind the one that is pressed, and then takes them away', async () => {
    const page = await open({ speed: 3 });
    await press(page, 'Website');
    const frames = await press(page, 'Home');
    for (const name of ['Projects', 'Website']) {
      const leaving = of(frames, name).map((step) => step.opacity);
      expect(leaving.some((opacity) => opacity > 0 && opacity < 1), name).toBe(true);
      expect(leaving, name).toEqual([...leaving].sort((a, b) => b - a));
    }
    expect(names(frames.at(-1)!)).toEqual(['Home']);
    expect(new Set(of(frames, 'Home').map((step) => step.x)).size).toBe(1);
    // The separators went with their steps.
    expect(await page.evaluate(() => document.querySelectorAll('ol > li').length)).toBe(1);
  });

  it('does not draw a new step behind the hole of one that is leaving', async () => {
    const page = await open({ speed: 4 });
    await press(page, 'Website');
    const gaps = await page.evaluate(async () => {
      const press = (name: string) => [...document.querySelectorAll<HTMLElement>('a[href], button')].find((control) => control.textContent!.trim() === name)!.click();
      press('Home');
      await probe.wait(100);
      press('Invoices');
      const frames = await probe.rest(() => [...document.querySelectorAll('[data-slot="breadcrumb-item"]')].map((item) => item.textContent!.trim()));
      return frames.slice(1);
    });
    // The first reading is the one before the press has been drawn.
    expect(new Set(gaps.map(String))).toEqual(new Set(['Home,Invoices']));
  });

  it('keeps a separator clear of the step before it while it slides in', async () => {
    const page = await open({ speed: 3 });
    const gaps = await page.evaluate(async () => {
      const frames = probe.rest(() => {
        const items = [...document.querySelectorAll('ol > li')];
        return items.length < 5 ? null : Math.round(items[3]!.getBoundingClientRect().left - items[2]!.getBoundingClientRect().right);
      });
      [...document.querySelectorAll('button')].find((button) => button.textContent!.trim() === 'Website')!.click();
      return (await frames).filter((gap) => gap !== null);
    });
    expect(Math.min(...gaps)).toBeGreaterThan(0);
    expect(gaps.at(-1)).toBeGreaterThan(gaps[0]!);
  });

  it('focuses the new path, not the old text', async () => {
    const page = await open();
    const texts = await page.evaluate(async () => {
      const texts: string[] = [];
      document.addEventListener('focusin', (event) => texts.push((event.target as HTMLElement).textContent!.trim()));
      [...document.querySelectorAll('button')].find((button) => button.textContent!.trim() === 'Website')!.click();
      await probe.wait(100);
      return texts;
    });
    expect(texts).toEqual(['2 folders in Website']);
  });

  it('keeps the focus of a keyboard press, and says where it is', async () => {
    const page = await open();
    await page.getByRole('button', { name: 'Website' }).press('Enter');
    await page.waitForFunction(() => document.activeElement?.textContent === '2 folders in Website');
    await page.getByRole('link', { name: 'Home' }).press('Enter');
    await page.waitForFunction(() => document.activeElement?.textContent === '2 folders in Home');
    expect(page.url()).not.toContain('#');
  });

  it('changes at once at level none', async () => {
    const page = await open({ motion: 'none' });
    const frames = await press(page, 'Website');
    expect(of(frames, 'Website').map((step) => step.opacity)).toEqual([1]);
    expect(names((await press(page, 'Home')).at(-1)!)).toEqual(['Home']);
  });

  it('fades in its place under reduced motion', async () => {
    const page = await open({ motion: 'reduced', speed: 6 });
    const entering = of(await press(page, 'Website'), 'Website');
    expect(new Set(entering.map((step) => step.x)).size).toBe(1);
    expect(entering.some((step) => step.opacity > 0 && step.opacity < 1)).toBe(true);
  });
});
