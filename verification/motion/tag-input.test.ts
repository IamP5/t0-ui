// The tag input in a real browser: a new tag fades and grows in, the tags the page opens with do
// not move, and a removed one leaves as a copy while the text has closed the gap. A paste and the
// room a tag takes are here too, because jsdom has neither.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';
import type { App } from './pages/tag-input';

declare const app: App;

const TREE = 'projects/registry/styles/ui-sdk-nova/ui';
const page = () => buildPage('tag-input', [`${TREE}/tag-input/tag-input.ts`, `${TREE}/button/button.ts`]);

describeMotion('tag-input', page, ({ open }) => {
  const read = (tab: Page) => tab.evaluate(() => app.read());
  /** Opens the page with the caret after the last tag. */
  const start = async (options: Parameters<typeof open>[0]) => {
    const tab = await open(options);
    await tab.waitForSelector('#tag-forms');
    // The tags that come after this count as new: they come two frames after the field is drawn.
    await tab.evaluate(async () => {
      await probe.drawn();
      await probe.drawn();
      const editor = probe.at('editor');
      editor.focus();
      const selection = getSelection()!;
      selection.selectAllChildren(editor);
      selection.collapseToEnd();
    });
    return tab;
  };

  it('opens with its tags in place, at the height of one row', async () => {
    const tab = await open({ speed: 4 });
    await tab.waitForSelector('#tag-forms');
    const seen = await tab.evaluate(() => ({
      opacity: getComputedStyle(probe.at('tag-forms')).opacity,
      running: probe.at('tag-forms').getAnimations().length,
      heights: [probe.box('field').height, probe.box('empty').height],
    }));
    expect(seen).toMatchObject({ opacity: '1', running: 0 });
    expect(seen.heights[0]).toBe(32);
  });

  it('fades and grows a new tag in, and moves no other', async () => {
    const tab = await start({ speed: 4 });
    await tab.keyboard.type('New');
    await tab.evaluate(() => {
      const seen: object[] = [];
      Object.assign(globalThis, { seen });
      const look = () => {
        const token = document.getElementById('tag-new');
        if (token) seen.push({ opacity: Number(getComputedStyle(token).opacity), width: token.getBoundingClientRect().width, others: probe.at('tag-forms').getAnimations().length });
        requestAnimationFrame(look);
      };
      look();
    });
    await tab.keyboard.press('Enter');
    await tab.waitForFunction(() => document.getElementById('tag-new') && getComputedStyle(probe.at('tag-new')).opacity === '1');
    const seen = (await tab.evaluate(() => (globalThis as unknown as { seen: object[] }).seen)) as { opacity: number; width: number; others: number }[];
    expect(seen[0]!.opacity).toBeLessThan(0.3);
    expect(seen.some(({ opacity }) => opacity > 0 && opacity < 1)).toBe(true);
    expect(seen[0]!.width).toBeLessThan(seen.at(-1)!.width);
    expect(seen.every(({ others }) => others === 0)).toBe(true);
    expect(await read(tab)).toEqual(['Angular', 'Signals', 'Forms', 'New']);
  });

  it('takes a removed tag out of the text at once, and plays its exit on a copy no one can reach', async () => {
    const tab = await start({ speed: 4 });
    const before = await tab.evaluate(() => ({ forms: probe.box('tag-forms').x, signals: probe.box('tag-signals').x }));
    await tab.click('#remove-signals');
    expect(await read(tab)).toEqual(['Angular', 'Forms']);
    const seen = await tab.evaluate(() => {
      const copy = document.querySelector<HTMLElement>('#field > [inert]')!;
      return { hidden: copy.getAttribute('aria-hidden'), x: copy.offsetLeft + probe.box('field').x, forms: probe.box('tag-forms').x, focus: document.activeElement!.id, ids: document.querySelectorAll('#tag-signals').length };
    });
    expect(seen).toMatchObject({ hidden: 'true', focus: 'editor', ids: 0 });
    expect(Math.abs(seen.x - before.signals)).toBeLessThan(2);
    expect(seen.forms).toBeLessThan(before.forms);
    await tab.waitForFunction(() => !document.querySelector('#field > [inert]'));
  });

  it('removes as many tags as Backspace is pressed, with no wait for an exit', async () => {
    const tab = await start({ speed: 8 });
    await tab.keyboard.press('Backspace');
    await tab.keyboard.press('Backspace');
    expect(await read(tab)).toEqual(['Angular']);
    expect(await tab.evaluate(() => document.querySelectorAll('#field > [inert]').length)).toBe(2);
  });

  it('brings a removed tag back with undo', async () => {
    const tab = await start({ speed: 1 });
    await tab.keyboard.press('Backspace');
    expect(await read(tab)).toEqual(['Angular', 'Signals']);
    await tab.keyboard.press('ControlOrMeta+z');
    expect(await read(tab)).toEqual(['Angular', 'Signals', 'Forms']);
  });

  it('marks the tag that typed text repeats, and lets go of the mark', async () => {
    const tab = await start({ speed: 4 });
    await tab.keyboard.type('angular,');
    expect(await read(tab)).toEqual(['Angular', 'Signals', 'Forms']);
    await tab.waitForFunction(() => probe.at('tag-angular').hasAttribute('data-repeated'));
    await tab.waitForFunction(() => !probe.at('tag-angular').hasAttribute('data-repeated'));
  });

  it('makes tags of a pasted list, and leaves the caret after them', async () => {
    const tab = await start({ motion: 'none' });
    await tab.evaluate(() => {
      const clipboardData = new DataTransfer();
      clipboardData.setData('text/plain', 'one, two\nthree');
      probe.at('editor').dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }));
    });
    await tab.waitForFunction(() => app.read().length === 6);
    await tab.keyboard.type('z');
    expect(await read(tab)).toEqual(['Angular', 'Signals', 'Forms', 'one', 'two', 'three', '"z"']);
  });

  it('submits the form on Enter only once it holds no loose text', async () => {
    const tab = await start({ motion: 'none' });
    await tab.keyboard.type('New');
    await tab.keyboard.press('Enter');
    expect(await tab.evaluate(() => app.sent)).toBe(0);
    await tab.keyboard.press('Enter');
    expect(await tab.evaluate(() => app.sent)).toBe(1);
  });

  it('wraps onto a second row, and cuts a tag that is wider than the field', async () => {
    const tab = await start({ motion: 'none' });
    await tab.keyboard.type('Accessibility,');
    expect((await tab.evaluate(() => probe.box('field'))).height).toBe(56);
    await tab.evaluate((label) => app.value.set([{ type: 'tag', value: 'long', label }]), 'a long label '.repeat(12));
    await tab.waitForSelector('#tag-long');
    const long = await tab.evaluate(() => ({ field: probe.box('field'), tag: probe.box('tag-long') }));
    expect(long.field.height).toBe(32);
    expect(long.tag.x + long.tag.width).toBeLessThan(long.field.x + long.field.width);
  });

  it('adds and removes at once at level none', async () => {
    const tab = await start({ motion: 'none' });
    await tab.keyboard.type('New,');
    await tab.waitForSelector('#tag-new');
    expect(await tab.evaluate(() => [getComputedStyle(probe.at('tag-new')).opacity, probe.at('tag-new').getAnimations().length])).toEqual(['1', 0]);
    await tab.keyboard.press('Backspace');
    expect(await tab.evaluate(() => [document.getElementById('tag-new'), document.querySelector('#field > [inert]')])).toEqual([null, null]);
  });

  it('fades a tag with no change of size under reduced motion', async () => {
    const tab = await start({ motion: 'reduced', speed: 4 });
    await tab.keyboard.type('New,');
    await tab.waitForSelector('#tag-new');
    const seen = await tab.evaluate(() => probe.rest(() => [Number(getComputedStyle(probe.at('tag-new')).opacity), probe.box('tag-new').width] as const));
    expect(new Set(seen.map(([, width]) => width)).size).toBe(1);
    expect(seen[0]![0]).toBeLessThan(1);
    expect(seen.at(-1)![0]).toBe(1);
  });
});
