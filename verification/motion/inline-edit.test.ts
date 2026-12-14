// The inline edit in a real browser: the text and the field are one box, so nothing moves when one
// takes the place of the other, and focus goes with the part on show. jsdom has no layout, no
// transition and no `inert`.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';
import type { App } from './pages/inline-edit';

declare const app: App;

const source = () =>
  buildPage('inline-edit', ['inline-edit', 'input', 'button', 'field', 'dialog'].map((name) => `projects/registry/styles/ui-sdk-nova/ui/${name}/${name}.ts`));
const focuses = (page: Page, id: string) => page.waitForFunction((id) => document.activeElement?.id === id, id);
const focused = (page: Page) => page.evaluate(() => document.activeElement?.id);
const state = (page: Page) => page.evaluate(() => [app.name(), app.editing()]);

describeMotion('inline edit', source, ({ open }) => {
  it.each(['name', 'title', 'long'])('gives the text and the field one box: %s', async (id) => {
    const page = await open();
    const [text, field] = await page.evaluate((id) => [probe.box(`${id}-text`), probe.box(`${id}-field`)], id);
    expect(text).toEqual(field);
    const type = await page.evaluate(
      (id) =>
        ['text', 'field'].map((part) => {
          const { fontSize, fontWeight, paddingInlineStart, borderInlineStartWidth, borderRadius, letterSpacing } = getComputedStyle(probe.at(`${id}-${part}`));
          return { fontSize, fontWeight, paddingInlineStart, borderInlineStartWidth, borderRadius, letterSpacing };
        }),
      id,
    );
    expect(type[0]).toEqual(type[1]);
  });

  it('keeps its size and its place when editing starts', async () => {
    const page = await open({ speed: 3 });
    const seen = await page.evaluate(async () => {
      const boxes = probe.rest(() => [probe.box('name'), probe.box('after'), getComputedStyle(probe.at('name-field').parentElement!).opacity]);
      probe.at('name-text').click();
      return boxes;
    });
    expect(seen.length).toBeGreaterThan(3);
    expect(new Set(seen.map(([name, after]) => JSON.stringify([name, after]))).size).toBe(1);
    expect([seen[0]![2], seen.at(-1)![2]]).toEqual(['0', '1']);
  });

  it('moves focus to the field with its text selected, and Enter saves and gives it back', async () => {
    const page = await open({ speed: 3 });
    await page.focus('#name-text');
    await page.keyboard.press('Enter');
    await focuses(page, 'name-field');
    await page.evaluate(() => probe.wait(200));
    expect(await focused(page)).toBe('name-field');
    await page.keyboard.type('Grace');
    await page.keyboard.press('Enter');
    await focuses(page, 'name-text');
    await page.evaluate(() => probe.wait(200));
    expect([await focused(page), await state(page)]).toEqual(['name-text', ['Grace', false]]);
  });

  it('Escape puts the old text back', async () => {
    const page = await open();
    await page.click('#name-text');
    await focuses(page, 'name-field');
    await page.keyboard.type('Grace');
    await page.keyboard.press('Escape');
    await focuses(page, 'name-text');
    expect([await state(page), await page.inputValue('#name-field')]).toEqual([['Ada', false], 'Ada']);
  });

  it('saves when focus leaves, and leaves focus where it went', async () => {
    const page = await open();
    await page.click('#name-text');
    await focuses(page, 'name-field');
    await page.keyboard.type('Grace');
    await page.focus('#after');
    await page.waitForFunction(() => !app.editing());
    await page.evaluate(() => probe.wait(200));
    expect([await focused(page), await state(page)]).toEqual(['after', ['Grace', false]]);
  });

  it('saves and cancels with a press on its buttons, which are out of reach before', async () => {
    const page = await open();
    expect(await page.evaluate(() => (probe.at('name-save').focus(), document.activeElement?.id))).toBe('');
    for (const [button, name] of [['name-cancel', 'Ada'], ['name-save', 'Grace']] as const) {
      await page.click('#name-text');
      await focuses(page, 'name-field');
      await page.keyboard.type('Grace');
      await page.click(`#${button}`);
      await focuses(page, 'name-text');
      expect(await state(page)).toEqual([name, false]);
    }
  });

  it('starts editing for a press on the label of its field', async () => {
    const page = await open();
    // `page.click` on a label waits until its field is visible.
    const { x, y } = await page.evaluate(() => probe.box('city-label'));
    await page.mouse.click(x + 5, y + 5);
    await page.waitForFunction(() => document.activeElement?.matches('input'));
    expect(await page.evaluate(() => (document.activeElement as HTMLInputElement).value)).toBe('Lisbon');
  });

  it('opens for a form that is sent while it is empty, so the browser has where to show its message', async () => {
    const page = await open();
    await page.click('#send');
    await focuses(page, 'email-field');
    expect(await page.evaluate(() => [app.sent, probe.at('email-field').matches(':invalid')])).toEqual([0, true]);
    await page.keyboard.type('ada@example.com');
    await page.keyboard.press('Enter');
    await focuses(page, 'email-text');
    await page.click('#send');
    await page.waitForFunction(() => app.sent === 1);
  });

  it('keeps the color of its buttons in an invalid field, and of a variant that has one', async () => {
    const page = await open();
    const colors = () => page.evaluate(() => ['city-label', 'city-save', 'city-cancel'].map((id) => getComputedStyle(probe.at(id)).color));
    const before = await colors();
    await page.evaluate(() => app.invalid.set(true));
    await page.waitForFunction((color) => getComputedStyle(probe.at('city-label')).color !== color, before[0]);
    expect((await colors()).slice(1)).toEqual(before.slice(1));
    expect(before[1]).not.toBe(before[2]);
  });

  it('takes no focus when the page loads in the field', async () => {
    const page = await open();
    await page.evaluate(() => probe.wait(200));
    expect([await focused(page), await page.isVisible('#open-field')]).toEqual(['', true]);
  });

  it('Escape in the field leaves the dialog around it open', async () => {
    const page = await open();
    await page.click('#dialog-open');
    await page.click('#inside-text');
    await focuses(page, 'inside-field');
    await page.keyboard.press('Escape');
    await focuses(page, 'inside-text');
    expect(await page.isVisible('#inside-text')).toBe(true);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.getElementById('inside-text')?.checkVisibility());
  });

  it('cuts text that is too long with an ellipsis', async () => {
    const page = await open();
    const seen = await page.evaluate(() => {
      const text = probe.at('long-text').firstElementChild!;
      return [text.scrollWidth > text.clientWidth, getComputedStyle(text).textOverflow, probe.box('long-text').width];
    });
    expect(seen).toEqual([true, 'ellipsis', 160]);
  });

  it.each(['reduced', 'none', 'system'] as const)('changes with no zoom, and still moves focus: %s', async (motion) => {
    const page = await open(motion === 'system' ? { system: 'reduce' } : { motion });
    const scales = await page.evaluate(async () => {
      const scales = probe.rest(() => getComputedStyle(probe.at('name-field').parentElement!).scale);
      probe.at('name-text').click();
      return scales;
    });
    expect(scales.every((scale) => ['1', 'none'].includes(scale))).toBe(true);
    await focuses(page, 'name-field');
  });
});
