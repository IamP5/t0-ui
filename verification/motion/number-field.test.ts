// The number field under a real pointer: a drag on its label, the arrow that stands in for the mouse
// cursor, and a button at its bound. jsdom has no layout and no pointer capture.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';
import type { App } from './pages/number-field';

declare const app: App;

const source = () =>
  buildPage('number-field', ['number-field', 'button', 'input', 'input-group', 'field'].map((name) => `projects/registry/styles/ui-sdk-nova/ui/${name}/${name}.ts`));

/** Presses on an element and moves the pointer, and leaves the button down. */
async function drag(page: Page, id: string, by: number) {
  const { x, y } = await page.evaluate((id) => probe.box(id), id);
  await page.mouse.move(x + 5, y + 5);
  await page.mouse.down();
  await page.mouse.move(x + 5 + by / 2, y + 5);
  await page.mouse.move(x + 5 + by, y + 5);
  await page.evaluate(() => probe.drawn());
}
const value = (page: Page) => page.evaluate(() => app.value());

describeMotion('number field', source, ({ engine, open }) => {
  it('steps with a drag on the label, one step for each 4px, and commits once', async () => {
    const page = await open();
    await drag(page, 'label', 40);
    expect(await value(page)).toBe(20);
    expect(await page.evaluate(() => app.commits)).toEqual([]);
    await page.mouse.up();
    await drag(page, 'label', -20);
    await page.mouse.up();
    expect(await page.evaluate(() => [app.value(), app.commits])).toEqual([15, [20, 15]]);
  });

  it('steps once for each 2px when pixelsPerStep is not set', async () => {
    const page = await open();
    await drag(page, 'plain', 40);
    await page.mouse.up();
    expect(await page.evaluate(() => app.plain())).toBe(20);
  });

  // Chromium gives the press of a finger to the nearest element that takes a click, which is the control
  // 1px beside the letter. Playwright sends the touches of a finger to Chromium alone.
  it.skipIf(engine !== 'chromium')('steps with the drag of a finger on a letter beside the control', async () => {
    const page = await open();
    const session = await page.context().newCDPSession(page);
    await session.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', x = 0, y = 0) =>
      session.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
    const { x, y } = await page.evaluate(() => {
      const { x, y, width, height } = probe.at('letter').getBoundingClientRect();
      return { x: x + width / 2, y: y + height / 2 };
    });
    await page.evaluate(() => addEventListener('pointerdown', (event) => Object.assign(globalThis, { pressed: (event.target as Element).id }), true));

    await touch('touchStart', x, y);
    for (let step = 1; step <= 10; step++) await touch('touchMove', x + step * 4, y);
    await page.evaluate(() => probe.drawn());
    expect(await page.evaluate(() => [(globalThis as { pressed?: string }).pressed, app.letter()])).toEqual(['letter', 20]);
    await touch('touchEnd');

    // A tap on the letter still gives the control focus, as it did when the press went to the control.
    await touch('touchStart', x, y);
    await touch('touchEnd');
    await page.waitForFunction(() => document.activeElement?.id === 'lettered');
  });

  it('stops a drag at the bound, and comes back from there', async () => {
    const page = await open();
    await drag(page, 'label', -80);
    expect(await value(page)).toBe(0);
    await page.mouse.up();
    await drag(page, 'label', 8);
    await page.mouse.up();
    expect(await value(page)).toBe(2);
  });

  it('puts the stand-in for the cursor in the body during a drag, where it takes no press', async () => {
    const page = await open();
    const cursor = () =>
      page.evaluate(() => {
        const { position, pointerEvents, marginLeft, width } = getComputedStyle(probe.at('cursor'));
        return [probe.at('cursor').hidden, probe.at('cursor').parentElement!.tagName, position, pointerEvents, marginLeft, width];
      });
    expect((await cursor()).slice(0, 2)).toEqual([true, 'SPAN']);
    await drag(page, 'label', 40);
    expect(await cursor()).toEqual([false, 'BODY', 'fixed', 'none', '-8px', '16px']);
    await page.mouse.up();
    await page.waitForFunction(() => probe.at('cursor').hidden);
  });

  it('gives the control focus after a click on the label and after a press on a button', async () => {
    const page = await open();
    await page.click('#label');
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('control');
    await page.evaluate(() => (document.activeElement as HTMLElement).blur());
    await page.click('#more');
    expect(await page.evaluate(() => [app.value(), document.activeElement?.id])).toEqual([11, 'control']);
  });

  it('keeps stepping while a button is held', async () => {
    const page = await open();
    await page.hover('#more');
    await page.mouse.down();
    await page.waitForFunction(() => app.value()! > 13);
    expect(await page.evaluate(() => app.commits)).toEqual([]);
    await page.mouse.up();
    expect(await page.evaluate(() => app.commits.length)).toBe(1);
  });

  // In the style nova an input group fades when anything in it is disabled.
  it('fades the button at its bound and not the box', async () => {
    const page = await open({ motion: 'none' });
    await page.focus('#control');
    await page.keyboard.press('Home');
    await page.evaluate(() => probe.drawn());
    const opacity = () => page.evaluate(() => ['group', 'less', 'control', 'more'].map((id) => Number(getComputedStyle(probe.at(id)).opacity)));
    expect(await opacity()).toEqual([1, 0.5, 1, 1]);
  });

  it.each(['ltr', 'rtl'] as const)('centers the number between the buttons, which sit 4px inside the box: %s', async (dir) => {
    const page = await open({ dir });
    const seen = await page.evaluate(() => {
      const [group, less, control, more] = ['group', 'less', 'control', 'more'].map((id) => probe.at(id).getBoundingClientRect());
      const [start, end] = document.dir === 'rtl' ? [more!, less!] : [less!, more!];
      return [start.left - group!.left - 1, group!.right - 1 - end.right, getComputedStyle(probe.at('control')).textAlign, control!.height];
    });
    expect(seen).toEqual([4, 4, 'center', 32]);
  });

  it.each([
    ['default', 'no-preference', true],
    ['none', 'no-preference', false],
    ['default', 'reduce', false],
  ] as const)('shrinks a button under a press: %s, %s', async (motion, system, shrinks) => {
    const page = await open({ motion, system });
    await page.hover('#more');
    await page.mouse.down();
    const scales = await page.evaluate(() => probe.rest(() => getComputedStyle(probe.at('more')).scale));
    await page.mouse.up();
    const last = Number(scales.at(-1) === 'none' ? 1 : scales.at(-1));
    if (shrinks) expect(last).toBeLessThan(1);
    else expect(last).toBe(1);
  });
});
