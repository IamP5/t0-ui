// The expanding search in a real browser: it widens from the size of an icon button and back, focus
// goes to the input and returns, and a press on what is beside it is not lost while it closes. jsdom
// has no layout, no transition and no `inert`.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';
import { watch } from './hand';
import type { App } from './pages/expanding-search';

declare const app: App;

const source = () =>
  buildPage('expanding-search', ['expanding-search', 'input-group', 'input', 'button', 'dialog'].map((name) => `projects/registry/styles/ui-sdk-nova/ui/${name}/${name}.ts`));
const focuses = (page: Page, id: string) => page.waitForFunction((id) => document.activeElement?.id === id, id);
const focused = (page: Page) => page.evaluate(() => document.activeElement?.id);
const closes = (page: Page, id = 'first') => page.waitForFunction((id) => probe.at(id).hasAttribute('data-closed'), id);
const width = (id: string) => probe.box(id).width;
const ICON = 32;
const rises = (values: readonly number[]) => values.every((value, index) => index === 0 || value >= values[index - 1]! - 0.2);

describeMotion('expanding search', source, ({ open }) => {
  it('widens from a square to the whole input and back, in steps and in one direction', async () => {
    const page = await open({ speed: 6 });
    expect(await page.evaluate(() => [probe.box('first').width, probe.box('first').height])).toEqual([ICON, ICON]);
    const there = await watch(page, width, () => page.click('#first-icon'), 'first');
    expect(there[0]).toBe(ICON);
    expect(there.length).toBeGreaterThan(4);
    expect(rises(there)).toBe(true);
    const end = await page.evaluate(() => probe.box('first-field').width + probe.box('first-end').width);
    expect(there.at(-1)).toBeCloseTo(ICON + end, 0);
    expect(await page.evaluate(() => probe.box('first-field').width)).toBe(224);

    const back = await watch(page, width, () => page.keyboard.press('Escape'), 'first');
    expect([back.at(-1), back.length > 4, rises([...back].reverse())]).toEqual([ICON, true, true]);
  });

  it('keeps its height and the place of its icon while it widens', async () => {
    const page = await open({ speed: 6 });
    const seen = await watch(page, () => [probe.box('first').height, probe.box('first-icon').x], () => page.click('#first-icon'));
    expect(new Set(seen.map(String)).size).toBe(1);
  });

  it('keeps the text beside the icon while it widens and closes', async () => {
    const page = await open({ speed: 6 });
    const gap = () => Math.round(probe.box('first-field').x - probe.box('first-icon').x - probe.box('first-icon').width);
    const there = await watch(page, gap, () => page.click('#first-icon'));
    const back = await watch(page, gap, () => page.keyboard.press('Escape'));
    expect([there, back]).toEqual([[-1], [-1]]);
  });

  it('draws the focus of the closed search on the frame, and no ring around the icon in it', async () => {
    const page = await open();
    await page.focus('#first-icon');
    await page.keyboard.press('Enter');
    await focuses(page, 'first-field');
    await page.keyboard.press('Escape');
    await focuses(page, 'first-icon');
    const ring = (id: string) => /0px 0px 0px 3px/.test(getComputedStyle(probe.at(id)).boxShadow);
    expect(await page.evaluate(`[${['first', 'first-icon'].map((id) => `(${ring})('${id}')`)}]`)).toEqual([true, false]);
  });

  it('grows away from the side it rests on', async () => {
    const page = await open({ speed: 6 });
    const seen = await watch(page, () => Math.round(probe.box('end').x + probe.box('end').width), () => page.click('#end-icon'));
    expect(seen).toHaveLength(1);
    expect(await page.evaluate(() => probe.box('end').width)).toBeGreaterThan(200);
  });

  it('is never wider than its room', async () => {
    const page = await open({ speed: 6 });
    const widths = await watch(page, width, () => page.click('#tight-icon'), 'tight');
    expect([widths[0], widths.at(-1), Math.max(...widths)]).toEqual([ICON, 160, 160]);
    expect(await page.evaluate(() => probe.box('tight-field').width)).toBeLessThan(130);
  });

  it('turns back in the middle when it is opened and closed at once', async () => {
    const page = await open({ speed: 6 });
    await page.focus('#first-icon');
    const widths = await watch(
      page,
      width,
      async () => {
        await page.keyboard.press('Enter');
        await focuses(page, 'first-field');
        await page.evaluate(() => probe.wait(100));
        await page.keyboard.press('Escape');
        await focuses(page, 'first-icon');
        await page.evaluate(() => probe.wait(100));
        await page.keyboard.press('Enter');
        await focuses(page, 'first-field');
        await page.evaluate(() => probe.wait(100));
        await page.keyboard.press('Escape');
      },
      'first',
    );
    expect([widths[0], widths.at(-1), await focused(page)]).toEqual([ICON, ICON, 'first-icon']);
    expect(await page.evaluate(() => app.opens)).toEqual([true, false, true, false]);
  });

  it('focuses the input inside the press, so that a phone shows its keyboard', async () => {
    const page = await open();
    expect(await page.evaluate(() => (probe.at('first-icon').click(), document.activeElement?.id))).toBe('first-field');
  });

  it('focuses the input of a search that the app opens, and returns focus when the app closes it', async () => {
    const page = await open();
    await page.evaluate(() => app.owned.set(false));
    await page.click('#first-icon');
    await focuses(page, 'first-field');
    await page.keyboard.type('late');
    await page.evaluate(() => app.owned.set(false));
    await focuses(page, 'first-icon');
    expect(await page.evaluate(() => app.text())).toBe('');
    await page.evaluate(() => app.search().expand());
    await focuses(page, 'first-field');
  });

  it('cannot be reached in the input while it is closed, nor in the icon while it is open', async () => {
    const page = await open();
    expect(await page.evaluate(() => (probe.at('first-field').focus(), document.activeElement?.id))).toBe('');
    await page.click('#first-icon');
    await focuses(page, 'first-field');
    expect(await page.evaluate(() => (probe.at('first-icon').focus(), document.activeElement?.id))).toBe('first-field');
  });

  it('a press on the icon of an open search stays in the input', async () => {
    const page = await open();
    await page.click('#first-icon');
    await page.evaluate(() => probe.rest(() => probe.box('first').width));
    const { x, y } = await page.evaluate(() => probe.box('first-icon'));
    await page.mouse.click(x + 8, y + 8);
    await page.evaluate(() => probe.wait(200));
    expect([await focused(page), await page.evaluate(() => app.opens)]).toEqual(['first-field', [true]]);
    await page.focus('#after');
    await closes(page);
  });

  it('a press on a button beside it reaches the button, and then the search closes', async () => {
    const page = await open();
    await page.click('#first-icon');
    await page.evaluate(() => probe.rest(() => probe.box('first').width));
    const { x, y } = await page.evaluate(() => probe.box('after'));
    await page.mouse.move(x + 10, y + 10);
    await page.mouse.down();
    await page.evaluate(() => probe.wait(400));
    expect(await page.evaluate(() => [probe.box('after').x, probe.at('first').hasAttribute('data-open')])).toEqual([x, true]);
    await page.mouse.up();
    await closes(page);
    expect(await page.evaluate(() => app.pressed)).toBe(1);
    expect(await page.evaluate(() => probe.rest(() => probe.box('first').width)).then((widths) => widths.at(-1))).toBe(ICON);
  });

  it('stays open with text in it when focus leaves', async () => {
    const page = await open();
    await page.click('#first-icon');
    await page.keyboard.type('ada');
    await page.focus('#after');
    await page.evaluate(() => probe.wait(200));
    expect(await page.evaluate(() => [app.opens, app.text()])).toEqual([[true], 'ada']);
    await page.fill('#first-field', '');
    await page.focus('#after');
    await closes(page);
    expect(await focused(page)).toBe('after');
  });

  it('a held Enter opens it and does not send the form, and the next press does', async () => {
    const page = await open();
    await page.focus('#first-icon');
    await page.keyboard.down('Enter');
    await focuses(page, 'first-field');
    for (let repeat = 0; repeat < 3; repeat++) await page.keyboard.down('Enter');
    await page.keyboard.up('Enter');
    expect(await page.evaluate(() => app.sent)).toBe(0);
    await page.keyboard.press('Enter');
    expect(await page.evaluate(() => [app.sent, app.opens])).toEqual([1, [true]]);
  });

  it('a held Escape closes it and leaves the dialog around it open', async () => {
    const page = await open();
    await page.click('#dialog-open');
    await page.click('#inside-icon');
    await focuses(page, 'inside-field');
    await page.keyboard.down('Escape');
    await focuses(page, 'inside-icon');
    for (let repeat = 0; repeat < 3; repeat++) await page.keyboard.down('Escape');
    await page.keyboard.up('Escape');
    await page.evaluate(() => probe.wait(200));
    expect(await page.isVisible('#inside-icon')).toBe(true);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.getElementById('inside-icon')?.checkVisibility());
  });

  it('takes no focus when the page loads open', async () => {
    const page = await open();
    await page.evaluate(() => probe.wait(200));
    expect([await focused(page), await page.evaluate(() => probe.box('ready').width > 200)]).toEqual(['', true]);
  });

  it.each(['reduced', 'none', 'system'] as const)('opens in one step: %s', async (motion) => {
    const page = await open(motion === 'system' ? { system: 'reduce' } : { motion });
    const widths = await watch(page, width, () => page.click('#first-icon'), 'first');
    expect([widths.length, widths[0]]).toEqual([2, ICON]);
    expect(await focused(page)).toBe('first-field');
  });
});
