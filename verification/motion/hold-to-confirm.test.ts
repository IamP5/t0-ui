// The hold-to-confirm button with the real stylesheet and real input: the fill and the ring follow
// the hold, a press that is too short asks in place, a double click and a key that is still down
// confirm nothing, focus goes where the buttons go, and only the change of state moves the width.
// jsdom has no layout, no transition and no key that repeats.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { watch } from './hand';
import { buildPage, describeMotion } from './harness';
import type { App } from './pages/hold-to-confirm';

declare const app: App;

const source = () => buildPage('hold-to-confirm', ['hold-to-confirm', 'button'].map((name) => `projects/registry/styles/ui-sdk-nova/ui/${name}/${name}.ts`));
const sorted = (values: readonly number[]) => [...values].sort((a, b) => a - b);
const held = (id: string) => `#${id} [t0Hold]`;
const choice = (id: string, at: number) => `#${id} fieldset button:nth-child(${at})`;
const log = (page: Page) => page.evaluate(() => app.log);
const focuses = (page: Page, selector: string) => page.waitForFunction((selector) => document.activeElement?.matches(selector), selector);
const rests = (page: Page, id: string) =>
  page.evaluate((id) => probe.rest(() => [probe.box(id).width, getComputedStyle(document.querySelector(`#${id} fieldset`)!).opacity]), id);
/** Puts the pointer down on the middle of the button and leaves it there. */
const pressDown = async (page: Page, id: string) => {
  const { x, y, width, height } = (await page.locator(held(id)).boundingBox())!;
  await page.mouse.move(x + width / 2, y + height / 2);
  await page.mouse.down();
};

describeMotion('hold to confirm', source, ({ open }) => {
  it.each(['ltr', 'rtl'] as const)('fills from the start edge as far as the hold is: %s', async (dir) => {
    const page = await open({ dir, speed: 4 });
    await pressDown(page, 'remove');
    const seen = await page.evaluate(async () => {
      const button = document.querySelector<HTMLElement>('#remove [t0Hold]')!;
      const read = () => {
        const [fill, around] = [probe.at('fill').getBoundingClientRect(), button.getBoundingClientRect()];
        return {
          progress: Number(button.style.getPropertyValue('--motion-progress')),
          share: fill.width / (around.width - 2),
          left: fill.left - around.left,
          right: around.right - fill.right,
          color: getComputedStyle(probe.at('fill')).backgroundColor,
        };
      };
      const seen = [];
      while (seen.length < 12 || seen.at(-1)!.progress < 0.4) {
        await probe.drawn();
        seen.push(read());
      }
      return seen;
    });
    await page.mouse.up();
    for (const { progress, share, left, right } of seen) {
      expect(Math.abs(share - progress)).toBeLessThan(0.02);
      expect(dir === 'ltr' ? left : right).toBeCloseTo(1, 0);
    }
    expect(seen.map(({ progress }) => progress)).toEqual(sorted(seen.map(({ progress }) => progress)));
    expect(seen.at(-1)!.color).not.toMatch(/^rgba\(0, 0, 0, 0\)$|\/ 0\)$/);
  });

  it('a press on a button beside the question reaches the button, and then the question goes away', async () => {
    const page = await open();
    await page.click(held('row'));
    await focuses(page, choice('row', 1));
    await rests(page, 'row');
    const { x, y } = await page.evaluate(() => probe.box('beside'));
    await page.mouse.move(x + 10, y + 10);
    await page.mouse.down();
    await page.evaluate(() => probe.wait(400));
    expect(Math.abs((await page.evaluate(() => probe.box('beside').x)) - x)).toBeLessThan(2);
    await page.mouse.up();
    await page.waitForFunction(() => document.querySelector('#row fieldset')!.hasAttribute('inert'));
    expect(await log(page)).toEqual(['beside', 'cancel']);
  });

  it('draws the ring as far as the hold is', async () => {
    const page = await open({ speed: 4 });
    await pressDown(page, 'sign-out');
    const seen = await page.evaluate(async () => {
      const button = document.querySelector<HTMLElement>('#sign-out [t0Hold]')!;
      const arc = button.querySelector('circle:last-child')!;
      const read = () => [Number(button.style.getPropertyValue('--motion-progress')), 1 - parseFloat(getComputedStyle(arc).strokeDashoffset)] as const;
      const seen = [];
      while (seen.length < 12 || seen.at(-1)![0] < 0.4) {
        await probe.drawn();
        seen.push(read());
      }
      return { seen, size: getComputedStyle(button.querySelector('svg')!).width };
    });
    await page.mouse.up();
    for (const [progress, drawn] of seen.seen) expect(Math.abs(drawn - progress)).toBeLessThan(0.02);
    expect(seen.size).toBe('16px');
  });

  it('confirms once when it is held to the end, and stays as it is', async () => {
    const page = await open();
    await pressDown(page, 'remove');
    await page.waitForFunction(() => app.log.length > 0);
    await page.mouse.up();
    await rests(page, 'remove');
    expect(await log(page)).toEqual(['confirm']);
    expect(await page.locator('#remove').getAttribute('data-armed')).toBeNull();
  });

  it('takes 400ms at least, at level none and with a shorter duration', async () => {
    const page = await open({ motion: 'none' });
    await page.evaluate(async () => {
      app.duration.set(50);
      document.querySelector('#remove [t0Hold]')!.addEventListener('pointerdown', () => (app.times[0] = performance.now()), true);
      await probe.drawn();
    });
    await pressDown(page, 'remove');
    await page.waitForFunction(() => app.log.length > 0);
    await page.mouse.up();
    expect(await page.evaluate(() => app.times[1]! - app.times[0]!)).toBeGreaterThanOrEqual(395);
  });

  it('asks in place after a click: the width moves to the two buttons, and focus is on the safe one', async () => {
    const page = await open({ speed: 6 });
    const seen = await page.evaluate(async () => {
      await probe.wait(100);
      const widths = probe.rest(() => probe.box('remove').width);
      document.querySelector<HTMLElement>('#remove [t0Hold]')!.click();
      return widths;
    });
    expect(seen.length).toBeGreaterThan(4);
    expect(seen).toEqual(sorted(seen).reverse());
    await focuses(page, choice('remove', 1));
    const end = await page.evaluate(() => {
      const group = document.querySelector('#remove fieldset')!;
      const box = (element: Element) => element.getBoundingClientRect();
      const clip = document.querySelector('#remove [t0AutoSize]')!;
      return {
        group: Math.round(box(group).width * 10) / 10,
        host: probe.box('remove').width,
        // How much room the wrapper leaves around the buttons, for their focus ring.
        room: [box(group).left - box(clip).left, box(clip).right - box(group).right, box(group).top - box(clip).top, box(clip).bottom - box(group).bottom],
        hidden: getComputedStyle(document.querySelector('#remove [t0Hold]')!).visibility,
      };
    });
    expect(end.host).toBeCloseTo(end.group, 0);
    for (const side of end.room) expect(side).toBeCloseTo(4, 0);
    expect(end.hidden).toBe('hidden');
    expect(await log(page)).toEqual([]);
  });

  it('does not confirm a double click', async () => {
    const page = await open();
    const { width, height } = (await page.locator(held('remove')).boundingBox())!;
    await page.locator(held('remove')).dblclick({ position: { x: width / 3, y: height / 2 } });
    await page.waitForFunction(() => probe.at('remove').hasAttribute('data-armed'));
    await rests(page, 'remove');
    expect(await log(page)).toEqual([]);
    expect(await page.locator('#remove').getAttribute('data-armed')).toBe('');
  });

  it('confirms with Enter, Tab and Enter, and gives focus back to the button', async () => {
    const page = await open();
    await page.locator(held('remove')).focus();
    await page.keyboard.press('Enter');
    await focuses(page, choice('remove', 1));
    await page.locator(choice('remove', 2)).focus();
    await page.keyboard.press('Enter');
    await focuses(page, held('remove'));
    await rests(page, 'remove');
    expect(await log(page)).toEqual(['confirm']);
  });

  it('confirms nothing more while the key that confirmed is still down', async () => {
    const page = await open();
    await page.locator(held('remove')).focus();
    await page.keyboard.press('Enter');
    await focuses(page, choice('remove', 1));
    await page.locator(choice('remove', 2)).focus();
    await page.keyboard.down('Enter');
    await focuses(page, held('remove'));
    // A second `down` is a key that repeats. It comes to the button that now has focus.
    const start = Date.now();
    while (Date.now() - start < 1200) await page.keyboard.down('Enter');
    await page.keyboard.up('Enter');
    await rests(page, 'remove');
    expect(await log(page)).toEqual(['confirm']);
    expect(await page.locator('#remove').getAttribute('data-armed')).toBeNull();
  });

  it('presses nothing in a dialog that opens while the key is still down, and hears the next press', async () => {
    const page = await open();
    await page.locator(held('asks')).focus();
    const start = Date.now();
    while (Date.now() - start < 2000) await page.keyboard.down('Enter');
    expect(await page.evaluate(() => [app.log, app.asking(), document.activeElement?.id])).toEqual([['asks'], true, 'close']);
    await page.keyboard.up('Enter');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => !app.asking());
  });

  it('shows the start of a text that is too long, and keeps the sides of the two buttons free', async () => {
    const page = await open();
    const [button, text] = await page.evaluate(() => [document.querySelector('#long [t0Hold]')!, probe.at('long-text')].map((element) => element.getBoundingClientRect().x));
    expect(text! - button!).toBeGreaterThan(4);
    await page.locator(held('long')).click();
    await rests(page, 'long');
    const sides = await page.evaluate(() =>
      [...document.querySelectorAll('#long fieldset button')].flatMap((button) => {
        const [box, text] = [button, button.firstElementChild!].map((element) => element.getBoundingClientRect());
        return [text!.left - box!.left, box!.right - text!.right];
      }),
    );
    const cut = await page.evaluate(() => [...document.querySelectorAll('#long fieldset span')].map((text) => [getComputedStyle(text).textOverflow, text.scrollWidth > text.clientWidth]));
    expect(cut).toEqual([['ellipsis', true], ['ellipsis', true]]);
    expect(sides).toHaveLength(4);
    expect(Math.min(...sides)).toBeGreaterThan(4);
  });

  it('puts the two buttons under each other at once when their texts do not fit beside each other', async () => {
    const page = await open({ speed: 3 });
    const read = () => {
      const [cancel, confirm] = [...document.querySelectorAll<HTMLElement>('#two fieldset button')].map((button) => button.offsetTop);
      const cut = [...document.querySelectorAll('#two fieldset span')].some((text) => text.scrollWidth > text.clientWidth);
      return `${confirm! - cancel!} ${cut}`;
    };
    expect(await watch(page, read, () => page.locator(held('two')).click())).toEqual(['0 true', '40 false']);
    // One that has room for both keeps them in a row.
    await page.locator(held('wide')).click();
    expect(await page.locator('#wide fieldset').getAttribute('data-stacked')).toBeNull();
  });

  // Safari takes focus off a button that is pressed with the pointer, which would end the hold.
  it('can be held with the pointer while it has focus', async () => {
    const page = await open();
    await page.locator(held('remove')).focus();
    await pressDown(page, 'remove');
    await page.waitForFunction(() => app.log.length > 0);
    await page.mouse.up();
    expect(await log(page)).toEqual(['confirm']);
  });

  it('goes back with Escape and with a press elsewhere', async () => {
    const page = await open();
    await page.locator(held('remove')).click();
    await focuses(page, choice('remove', 1));
    await page.keyboard.press('Escape');
    await focuses(page, held('remove'));
    await page.locator(held('remove')).click();
    await focuses(page, choice('remove', 1));
    await page.mouse.click(700, 500);
    await page.waitForFunction(() => !probe.at('remove').hasAttribute('data-armed'));
    expect(await log(page)).toEqual(['cancel', 'cancel']);
  });

  it('follows the width of what it is in at once, and shares it between the two buttons', async () => {
    const page = await open({ speed: 4 });
    const seen = await page.evaluate(async () => {
      const button = document.querySelector('#wide [t0Hold]')!;
      await probe.wait(100);
      const widths = probe.rest(() => button.getBoundingClientRect().width);
      app.width.set(200);
      return widths;
    });
    expect(seen).toEqual([300, 200]);
    await page.locator(held('wide')).click();
    await rests(page, 'wide');
    const boxes = await page.evaluate(() => [...document.querySelectorAll('#wide fieldset button')].map((button) => button.getBoundingClientRect()));
    expect(boxes[1]!.right - boxes[0]!.left).toBeCloseTo(200, 0);
  });

  it('changes at once at level none', async () => {
    const page = await open({ motion: 'none' });
    const seen = await page.evaluate(async () => {
      await probe.wait(100);
      const read = () => [probe.box('remove').width, Number(getComputedStyle(document.querySelector('#remove fieldset')!).opacity)];
      const seen = probe.rest(read);
      document.querySelector<HTMLElement>('#remove [t0Hold]')!.click();
      return seen;
    });
    expect(seen).toHaveLength(2);
    expect(seen.at(-1)![1]).toBe(1);
  });
});
