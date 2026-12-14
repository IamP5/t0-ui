// The shortcut recorder in a real browser: keys that stay down show as pressed, Tab leaves, Space
// does not press the button it was recorded on, and a window behind another keeps no key down. jsdom
// repeats no key, presses no button on keyup and has no second window.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';
import { watch } from './hand';
import type { App } from './pages/shortcut-recorder';

declare const app: App;

const source = () =>
  buildPage(
    'shortcut-recorder',
    ['shortcut-recorder', 'kbd', 'button', 'dialog'].map(
      (name) => `projects/registry/styles/ui-sdk-nova/ui/${name}/${name}.ts`,
    ),
  );
/** The page draws what a key changed in the next frame. */
const drawn = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<void>((done) => requestAnimationFrame(() => requestAnimationFrame(() => done()))),
  );
/** The keys of a recorder, with `*` after each that shows as held. */
const keys = async (page: Page, id = 'first') => {
  await drawn(page);
  return page.evaluate(
    (id) =>
      [...probe.at(id).querySelectorAll('[data-slot=kbd]')]
        .map((key) => key.textContent!.trim() + (key.hasAttribute('data-pressed') ? '*' : ''))
        .join(' '),
    id,
  );
};
const recording = async (page: Page, id = 'first') => {
  await drawn(page);
  return page.evaluate((id) => probe.at(id).hasAttribute('data-recording'), id);
};
const focused = (page: Page) => page.evaluate(() => document.activeElement?.id);
const seen = (page: Page) => page.evaluate(() => [app.value(), app.runs] as const);
/** Records keys, and says how far down the first key was and how wide its ring, from each change to the next. */
const records = async (page: Page) => {
  await page.click('#first');
  const seen = await watch(
    page,
    () => {
      const key = document.querySelector('#first [data-slot=kbd]');
      const ring =
        key && Number(/([\d.]+)px inset/.exec(getComputedStyle(key).boxShadow)?.[1] ?? 0);
      return key ? { y: key.getBoundingClientRect().y, ring: ring! } : null;
    },
    () => page.keyboard.press('Control+Alt+j', { delay: 50 }),
  );
  return seen.filter((key) => key !== null);
};

describeMotion('shortcut recorder', source, ({ open }) => {
  it('shows each key as it goes down, keeps the keys pressed until they go up, and runs nothing', async () => {
    const page = await open();
    await page.click('#first');
    expect([await recording(page), await focused(page)]).toEqual([true, 'first']);
    await page.keyboard.down('Alt');
    expect(await keys(page)).toMatch(/^\S+\*$/);
    await page.keyboard.down('Shift');
    expect(await keys(page)).toMatch(/^\S+\* \S+\*$/);
    await page.keyboard.down('k');
    expect(await keys(page)).toMatch(/^\S+\* \S+\* K\*$/);
    // Held keys repeat.
    await page.keyboard.down('k');
    await page.keyboard.down('k');
    expect([await recording(page), await seen(page)]).toEqual([false, ['alt+shift+k', 0]]);
    await page.keyboard.up('k');
    await page.keyboard.up('Shift');
    await page.keyboard.up('Alt');
    expect(await keys(page)).toMatch(/^\S+ \S+ K$/);
    await page.keyboard.press('Alt+Shift+k');
    expect(await seen(page)).toEqual(['alt+shift+k', 1]);
  });

  it('draws a held key pressed in, and lets it out in steps', async () => {
    const seen = await records(await open({ speed: 6 }));
    expect(seen[0]!.y - seen.at(-1)!.y).toBe(1);
    expect([seen[0]!.ring, seen.at(-1)!.ring]).toEqual([1, 0]);
    expect(seen.filter(({ ring }) => ring > 0.05 && ring < 0.95).length).toBeGreaterThan(1);
  });

  it('does not move a key with reduced motion', async () => {
    const seen = await records(await open({ system: 'reduce' }));
    expect(new Set(seen.map(({ y }) => y)).size).toBe(1);
    expect(seen[0]!.ring).toBe(1);
  });

  it('keeps its size and its place in every state', async () => {
    const page = await open();
    const boxes = await watch(
      page,
      () =>
        [probe.box('first'), probe.box('after')]
          .map(({ x, y, width, height }) => [x, y, width, height].join())
          .join(),
      async () => {
        await page.click('#first');
        await page.keyboard.press('k');
        await page.keyboard.press('Control+Alt+Shift+k');
        await page.keyboard.press('Backspace');
      },
    );
    expect(boxes).toHaveLength(1);
  });

  it('records Space without a press of the button', async () => {
    const page = await open();
    await page.click('#first');
    await page.keyboard.press('Control+Space');
    expect([await recording(page), (await seen(page))[0]]).toEqual([
      false,
      expect.stringMatching(/^(ctrl|mod)\+space$/),
    ]);
    expect(await page.evaluate(() => app.recordings)).toEqual([true, false]);
  });

  it('starts once with a held Enter or Space', async () => {
    const page = await open();
    for (const key of ['Enter', 'Space']) {
      await page.evaluate(() => (app.recordings.length = 0));
      await page.focus('#first');
      await page.keyboard.down(key);
      await page.keyboard.down(key);
      await page.keyboard.down(key);
      await page.keyboard.up(key);
      expect([key, await recording(page), await page.evaluate(() => app.recordings)]).toEqual([
        key,
        true,
        [true],
      ]);
      await page.keyboard.press('Escape');
    }
  });

  it('is no focus trap', async () => {
    const page = await open();
    const tab = page.context().browser()!.browserType().name() === 'webkit' ? 'Alt+Tab' : 'Tab';
    await page.click('#first');
    await page.keyboard.press(tab);
    expect([await recording(page), await focused(page)]).toEqual([false, 'after']);
    await page.click('#first');
    await page.keyboard.press(tab.replace('Tab', 'Shift+Tab'));
    expect([await recording(page), await focused(page), (await seen(page))[0]]).toEqual([
      false,
      'before',
      '',
    ]);
  });

  it('takes focus when the app starts it', async () => {
    const page = await open();
    await page.click('#start');
    expect([await recording(page, 'second'), await focused(page)]).toEqual([true, 'second']);
    await page.keyboard.press('Control+j');
    expect(await keys(page, 'second')).toMatch(/J$/);
  });

  it('cancels with a second press, also where a press takes focus away from a button', async () => {
    const page = await open();
    await page.click('#first');
    await page.click('#first');
    expect([await recording(page), await page.evaluate(() => app.recordings)]).toEqual([
      false,
      [true, false],
    ]);
  });

  it('keeps Escape from the dialog around it while it records', async () => {
    const page = await open();
    await page.click('#dialog-open');
    await page.waitForFunction(() => probe.at('inside').checkVisibility());
    await page.click('#inside');
    expect(await recording(page, 'inside')).toBe(true);
    await page.keyboard.press('Escape');
    expect([
      await recording(page, 'inside'),
      await page.evaluate(() => probe.at('inside').checkVisibility()),
    ]).toEqual([false, true]);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.getElementById('inside')?.checkVisibility());
  });

  it('holds no key after the window went behind another', async () => {
    const page = await open();
    await page.click('#first');
    await page.keyboard.down('Shift');
    expect(await keys(page)).toMatch(/\*$/);
    // A headless page keeps its focus, so the test says what a browser says when its window goes back.
    await page.evaluate(() => {
      document.hasFocus = () => false;
      probe.at('first').dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    });
    expect([await keys(page), await recording(page)]).toEqual(['', true]);
    await page.keyboard.up('Shift');
  });
});
