// A press on a button that a part moves or cuts while the mouse is down: the tag input, which makes
// a tag of its text when the focus leaves, and the contents of a stepper, whose height follows a
// content that grows. jsdom has no layout, so only a browser can lose such a click.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';
import type { App } from './pages/fields-press';

declare const app: App;

const TREE = 'projects/registry/styles/ui-sdk-nova/ui';
const source = () => buildPage('fields-press', ['tag-input', 'stepper', 'button'].map((name) => `${TREE}/${name}/${name}.ts`));

/** Puts the caret after the last tag. */
const caret = (page: Page) =>
  page.evaluate(async () => {
    await probe.drawn();
    const editor = probe.at('editor');
    editor.focus();
    getSelection()!.selectAllChildren(editor);
    getSelection()!.collapseToEnd();
  });

describeMotion('fields-press', source, ({ open }) => {
  it('makes the tag of a tag input after the press that took the focus, so the button under it gets its click', async () => {
    const page = await open();
    await caret(page);
    // Text that fills the first line beside the two tags. A tag is wider than its text, so it wraps.
    const line = await page.evaluate(() => probe.box('field').height);
    while ((await page.evaluate(() => probe.box('field').height)) === line) await page.keyboard.type('i');
    await page.keyboard.press('Backspace');
    const before = await page.evaluate(() => ({ field: probe.box('field').height, save: probe.box('save'), top: probe.at('save').offsetTop }));
    await page.mouse.move(before.save.x + before.save.width / 2, before.save.y + 4);
    await page.mouse.down();
    await page.evaluate(async () => {
      await probe.drawn();
      await probe.drawn();
    });
    // The focus has left, and nothing has moved yet.
    expect(await page.evaluate(() => [document.activeElement?.id === 'editor', probe.box('field').height, probe.at('save').offsetTop])).toEqual([false, before.field, before.top]);
    await page.mouse.up();
    await page.waitForFunction(() => app.saved() !== undefined);
    // The click found the tag, and the field has grown by now.
    expect((await page.evaluate(() => app.saved()))!.join()).toMatch(/^Angular,Signals,i+$/);
    expect(await page.evaluate(() => probe.rest(() => probe.box('field').height).then((heights) => heights.at(-1)))).toBeGreaterThan(before.field + 10);
  });

  it('makes the tag at once when a key takes the focus', async () => {
    const page = await open();
    await caret(page);
    await page.keyboard.type('Motion');
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => app.labels())).toEqual(['Angular', 'Signals', 'Motion']);
  });

  // The button moves down into the part that the height has yet to reach. What is under the pointer
  // was inside the old height, so it is drawn and takes the release.
  it('keeps a pressed button of a stepper pressable while its contents grow by a line', async () => {
    const page = await open({ speed: 6 });
    const { x, y, width, height } = await page.evaluate(() => probe.box('next'));
    await page.mouse.move(x + width / 2, y + height - 6);
    await page.mouse.down();
    await page.waitForFunction(() => !!document.getElementById('more'));
    const seen = await page.evaluate(async () => {
      await probe.drawn();
      const [edge, next] = [probe.box('contents'), probe.box('next')];
      return { cut: next.y + next.height - (edge.y + edge.height), moved: probe.at('next').offsetTop };
    });
    // Part of the button is below the edge that is on its way down.
    expect(seen.cut).toBeGreaterThan(4);
    await page.mouse.up();
    await page.waitForFunction(() => app.pressed() === 1);
  });
});
