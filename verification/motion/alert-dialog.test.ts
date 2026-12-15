// A question over another layer, and a question answered by a button that is held. jsdom has no layout,
// no transition and no key that repeats, so the specs of the component see none of it.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';

const UI = 'projects/registry/styles/ui-sdk-nova/ui';
const source = () =>
  buildPage('alert-dialog', [
    ...['alert-dialog', 'button', 'dialog', 'hold-to-confirm', 'sheet'].map((name) => `${UI}/${name}/${name}.ts`),
    'projects/docs/src/app/examples/alert-dialog/hold-demo.ts',
  ]);

const opened = async (page: Page, id: string) => {
  await page.click(`#open-${id}`);
  await page.evaluate((id) => probe.rest(() => [getComputedStyle(probe.at(id)).opacity, probe.box(id)]), id);
};
/** Asks the question inside the layer `id` and gives its scale and the two shades, frame by frame. */
const asked = (page: Page, id: string) =>
  page.evaluate((id) => {
    const shown = (shade: string) => (probe.at(shade).checkVisibility() ? Number(getComputedStyle(probe.at(shade)).opacity) : 0);
    const seen = probe.rest(() => {
      const { scale } = getComputedStyle(probe.at(id));
      return { scale: scale === 'none' ? 1 : Number(scale), shades: [shown(`shade-${id}`), shown(`shade-ask-${id}`)] };
    });
    probe.at(`ask-${id}`).click();
    return seen;
  }, id);

describeMotion('alert dialog', source, ({ open }) => {
  it('steps back under another question, and comes forward when that one closes', async () => {
    const page = await open({ speed: 6 });
    await opened(page, 'alert');
    const whole = await page.evaluate(() => probe.box('alert'));
    const back = await asked(page, 'alert');
    expect(back[0]!.scale).toBe(1);
    expect(back.some(({ scale }) => scale < 1 && scale > 0.965)).toBe(true);
    expect(back.at(-1)!.scale).toBeCloseTo(0.96, 3);
    const small = await page.evaluate(() => probe.box('alert'));
    expect(small.x + small.width / 2).toBeCloseTo(whole.x + whole.width / 2, 0);
    expect(small.y + small.height / 2).toBeCloseTo(whole.y + whole.height / 2, 0);
    await page.keyboard.press('Escape');
    expect((await page.evaluate(() => probe.rest(() => getComputedStyle(probe.at('alert')).scale))).at(-1)).toMatch(/^(none|1)$/);
    expect(await page.evaluate(() => probe.box('alert'))).toEqual(whole);
  });

  it.each(['dialog', 'sheet', 'alert'])('dims the page once over a layer that is open: %s', async (id) => {
    const page = await open({ speed: 3 });
    await opened(page, id);
    for (const { shades } of await asked(page, id)) expect(shades).toEqual([1, 0]);
    expect(await page.evaluate((id) => probe.at(`question-${id}`).checkVisibility(), id)).toBe(true);
  });

  it.each([{ motion: 'none' }, { motion: 'reduced' }, { system: 'reduce' }] as const)('keeps its size with %o', async (options) => {
    const page = await open(options);
    await opened(page, 'alert');
    expect(new Set((await asked(page, 'alert')).map(({ scale }) => scale))).toEqual(new Set([1]));
  });
});

describeMotion('alert dialog with a button that is held', source, ({ open }) => {
  const trigger = (page: Page) => page.getByRole('button', { name: 'Delete Workspace' });
  const dialog = (page: Page) => page.getByRole('alertdialog', { name: 'Delete this workspace?' });
  const said = (page: Page, text: string) => page.getByText(text, { exact: true }).waitFor();
  const focused = (page: Page, text: string) => page.waitForFunction((text) => document.activeElement?.textContent?.trim() === text, text);

  it('deletes and closes when the button is held to the end', async () => {
    const page = await open();
    await trigger(page).click();
    await focused(page, 'Keep it');
    const { x, y, width, height } = (await page.getByRole('button', { name: 'Hold to delete' }).boundingBox())!;
    await page.mouse.move(x + width / 2, y + height / 2);
    await page.mouse.down();
    await said(page, 'The workspace is deleted.');
    await page.mouse.up();
    await dialog(page).waitFor({ state: 'hidden' });
    await focused(page, 'Delete Workspace');
  });

  // The focus goes back to the trigger while the key is still down, and a key that repeats presses it.
  it('does not open again while the key that held the button is still down', async () => {
    const page = await open();
    await trigger(page).click();
    await page.getByRole('button', { name: 'Hold to delete' }).focus();
    const start = Date.now();
    while (Date.now() - start < 2000) await page.keyboard.down('Enter');
    await said(page, 'The workspace is deleted.');
    await focused(page, 'Delete Workspace');
    expect(await dialog(page).count()).toBe(0);
    await page.keyboard.up('Enter');
  });

  it('asks in place after a short press, and Escape goes back before it closes the dialog', async () => {
    const page = await open();
    await trigger(page).click();
    await page.getByRole('button', { name: 'Hold to delete' }).focus();
    await page.keyboard.press('Enter');
    await focused(page, 'Hold');
    await page.keyboard.press('Escape');
    await focused(page, 'Hold to delete');
    expect(await dialog(page).isVisible()).toBe(true);
    await page.keyboard.press('Enter');
    await focused(page, 'Hold');
    // Both answers stay inside the dialog, beside Keep it.
    const [box, last] = [(await dialog(page).boundingBox())!, (await page.getByRole('button', { name: 'Delete now' }).boundingBox())!];
    expect(last.x + last.width).toBeLessThan(box.x + box.width);
    await page.getByRole('button', { name: 'Delete now' }).focus();
    await page.keyboard.press('Enter');
    await said(page, 'The workspace is deleted.');
    await dialog(page).waitFor({ state: 'hidden' });
  });

  // `t0AutoSize` moves the width of the button to that of the two answers, and the answers are as wide
  // as the button on the way. A press that is taken back in the first half pixel gives that motion up,
  // which once wrote a size the browser could not report any more: a "ResizeObserver loop" error. The
  // page takes it back itself, in the frame that first shows another width.
  it('takes a short press back in the first half pixel, and writes no size the browser cannot report', async () => {
    const before = () => addEventListener('error', ({ message }) => message.includes('ResizeObserver loop') && document.documentElement.setAttribute('data-loop', ''));
    const page = await open({ speed: 100, before });
    await trigger(page).click();
    await focused(page, 'Keep it');
    const { rest, reached, end } = await page.evaluate(async () => {
      const button = (text: string) => [...document.querySelectorAll('button')].find((button) => button.textContent?.trim() === text)!;
      const wrapper = document.querySelector('[data-slot="hold-to-confirm"] > span')!;
      // The used width, because the dialog still comes in at this speed and its box is scaled.
      const width = () => parseFloat(getComputedStyle(wrapper).width);
      const moving = () => wrapper.getAnimations().some(({ id }) => id === 't0-auto-size');
      const frame = () => new Promise(requestAnimationFrame);
      // The wrapper knows its size from the first frame it is in.
      await frame();
      await frame();
      const rest = width();
      button('Hold to delete').click();
      // Before the motion starts a script reads the whole new width, which is never drawn.
      while (!moving() || width() === rest) await frame();
      const reached = width();
      button('Hold').click();
      while (moving()) await frame();
      return { rest, reached, end: width() };
    });
    await page.waitForTimeout(100);
    expect(Math.abs(reached - rest)).toBeLessThan(0.5);
    expect(end).toBe(rest);
    expect(await page.evaluate(() => document.documentElement.hasAttribute('data-loop'))).toBe(false);
  });

  // On its way back to the one button the wrapper is narrower than the two answers, and their texts
  // are cut. A question that is asked again then once took that for texts that do not fit, and put the
  // answers under each other for good.
  it('keeps the two answers beside each other when it is asked again while the width still moves', async () => {
    const page = await open({ speed: 6 });
    await trigger(page).click();
    await focused(page, 'Keep it');
    const { alone, again, narrow } = await page.evaluate(async () => {
      const button = (text: string) => [...document.querySelectorAll('button')].find((button) => button.textContent?.trim() === text)!;
      const wrapper = document.querySelector('[data-slot="hold-to-confirm"] > span')!;
      const answers = document.querySelector<HTMLElement>('[data-slot="hold-to-confirm"] fieldset')!;
      // The used sizes, because the dialog still comes in at this speed and its box is scaled.
      const width = () => parseFloat(getComputedStyle(wrapper).width);
      const read = () => ({ stacked: answers.hasAttribute('data-stacked'), height: answers.offsetHeight, width: width() });
      const moving = () => wrapper.getAnimations().some(({ id }) => id === 't0-auto-size');
      const frame = () => new Promise(requestAnimationFrame);
      const rest = async () => {
        while (!moving()) await frame();
        while (moving()) await frame();
      };
      // The wrapper knows its size from the first frame it is in.
      await frame();
      await frame();
      button('Hold to delete').click();
      await rest();
      const alone = read();
      button('Hold').click();
      while (!moving() || width() > alone.width - 8) await frame();
      const narrow = width();
      button('Hold to delete').click();
      await rest();
      return { alone, again: read(), narrow };
    });
    expect(narrow).toBeLessThan(alone.width - 8);
    expect(alone.stacked).toBe(false);
    expect(again).toEqual(alone);
  });
});
