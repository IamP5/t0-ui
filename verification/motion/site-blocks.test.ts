// What the contact form, the newsletter field and the site header do in a browser: the shake, the
// label of the button while a request runs, the line that says it arrived, and the header's sheet.
// The field of footer-01 is the one of newsletter-01. No text typed while a request runs is lost, and
// the button of the newsletter takes no room from the address. jsdom draws nothing, so the specs of the blocks
// see the attributes.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { watch } from './hand';
import { buildPage, describeMotion } from './harness';
import type { App } from './pages/site-blocks';

declare const app: App;

const TREE = 'projects/registry/styles/ui-sdk-nova/ui';
const PARTS = ['action-swap', 'button', 'card', 'field', 'input', 'input-group', 'label', 'navigation-menu', 'separator', 'sheet', 'spinner', 'textarea', 'theme-switch'];
const source = () =>
  buildPage('site-blocks', [
    'projects/registry/src/blocks/contact-01',
    'projects/registry/src/blocks/newsletter-01',
    'projects/registry/src/blocks/header-01',
    ...PARTS.map((name) => `${TREE}/${name}/${name}.ts`),
    'projects/registry/src/lib',
  ]);

const submit = (page: Page, block: string) => page.locator(`#${block} button[type="submit"]`);
/** How far each control is from where it rests, on the x axis. */
const shifts = (block: string) =>
  [...probe.at(block).querySelectorAll('input, textarea')].map((control) => {
    // The field shakes its direct children, and an input group is one.
    let box = control;
    while (box.parentElement!.dataset['slot'] !== 'field') box = box.parentElement!;
    const style = getComputedStyle(box);
    return Math.round((new DOMMatrix(style.transform).m41 + (parseFloat(style.translate) || 0)) * 10) / 10;
  });
/** How visible each label of the button is, how high the button is, and what has focus. */
const button = (block: string) => {
  const element = probe.at(block).querySelector<HTMLElement>('button[type="submit"]')!;
  const shown = (state: string) => Number(getComputedStyle(element.querySelector(`[data-value="${state}"][data-slot="action-swap-item"]`)!).opacity);
  return { height: element.offsetHeight, focus: element === document.activeElement, idle: shown('idle'), sending: shown('sending'), sent: shown('sent') };
};
/** The text of the polite line that a person can see. */
const line = (block: string) => {
  const region = probe.at(block).querySelector<HTMLElement>('[data-slot="field-description"][aria-live="polite"]')!;
  const items = [...region.querySelectorAll<HTMLElement>('[data-slot="action-swap-item"]')];
  return (items.length ? items.filter((item) => getComputedStyle(item).opacity === '1') : [region]).map((item) => item.textContent!.trim()).join(' ');
};
const fill = async (page: Page, block: string) => {
  for (const [name, value] of block === 'contact' ? [['name', 'Ada'], ['email', 'ada@example.com'], ['message', 'Hello']] : [['email', 'ada@example.com']]) {
    await page.fill(`#${block} [name="${name}"]`, value!);
  }
};

const sheet = (page: Page) => page.getByRole('dialog', { name: 'Menu' });

describeMotion('site blocks', source, ({ open }) => {
  it.each([
    ['contact', 3],
    ['newsletter', 1],
  ] as const)('shakes each empty field of %s once, says why, and sends nothing', async (block, count) => {
    const page = await open({ speed: 3 });
    const frames = await watch(page, shifts, () => submit(page, block).click(), block);
    for (let at = 0; at < count; at++) {
      const control = frames.map((frame) => frame[at]!);
      expect(Math.min(...control)).toBeLessThan(-1);
      expect(Math.max(...control)).toBeGreaterThan(1);
      expect(control.at(-1)).toBe(0);
    }
    expect(await page.locator(`#${block} [data-slot="field-error"]:visible`).count()).toBe(count);
    expect(await page.evaluate(() => app.requests)).toBe(0);
  });

  it.each([
    ['contact', 'Thank you. We reply to ada@example.com within one business day.'],
    ['newsletter', 'Open the link we sent to ada@example.com to confirm.'],
  ] as const)('swaps the label of the button of %s while it sends and after, and keeps focus on it', async (block, thanks) => {
    const page = await open({ speed: 4 });
    await fill(page, block);
    await submit(page, block).focus();
    const before = await page.evaluate(button, block);
    expect(before).toMatchObject({ focus: true, idle: 1, sending: 0, sent: 0 });

    const waits = await watch(page, button, () => page.keyboard.press('Enter'), block);
    expect(waits.filter(({ sending }) => sending > 0.05 && sending < 0.95).length).toBeGreaterThan(1);
    expect(waits.at(-1)).toEqual({ ...before, idle: 0, sending: 1 });
    await page.keyboard.press('Enter');
    expect(await page.evaluate(() => app.requests)).toBe(1);

    const done = await watch(page, button, () => page.evaluate(() => app.settle('resolve')), block);
    expect(done.at(-1)).toEqual({ ...before, idle: 0, sent: 1 });
    expect(new Set([...waits, ...done].map(({ height }) => height))).toEqual(new Set([before.height]));
    expect(await page.evaluate(line, block)).toBe(thanks);
    expect(await page.locator(`#${block} [data-slot="field-error"]:visible`).count()).toBe(0);

    await page.locator(`#${block} [name="email"]`).press('x');
    await page.waitForFunction(() => document.querySelectorAll('button[type="submit"][aria-disabled="true"]').length === 0);
  });

  it.each(['contact', 'newsletter'] as const)('shakes %s each time the request fails, and keeps what was typed', async (block) => {
    const page = await open({ speed: 3 });
    await fill(page, block);
    for (const count of [1, 2]) {
      await submit(page, block).click();
      await page.waitForFunction((count) => app.requests === count, count);
      const moved = (block: string) => {
        const field = [...probe.at(block).querySelectorAll<HTMLElement>('[data-slot="field"]')].at(-1)!;
        const style = getComputedStyle(field.querySelector(block === 'contact' ? 'button' : '[data-slot="input-group"]')!);
        return new DOMMatrix(style.transform).m41 + (parseFloat(style.translate) || 0);
      };
      const frames = await watch(page, moved, () => page.evaluate(() => app.settle('reject')), block);
      expect(Math.max(...frames)).toBeGreaterThan(1);
      expect(await page.locator(`#${block} [data-slot="field-error"]:visible`).count()).toBe(1);
      expect(await page.inputValue(`#${block} [name="email"]`)).toBe('ada@example.com');
    }
  });

  it.each([
    ['contact', 'message', 'Hello'],
    ['newsletter', 'email', 'ada@example.com'],
  ] as const)('lets nobody change %s while it is sent, so nothing typed is lost', async (block, name, value) => {
    const page = await open({ motion: 'none' });
    await fill(page, block);
    await submit(page, block).click();
    await page.waitForFunction((block) => document.querySelector<HTMLInputElement>(`#${block} [name="email"]`)!.readOnly, block);
    const control = page.locator(`#${block} [name="${name}"]`);
    await control.focus();
    await page.keyboard.type(' and more');
    expect(await control.inputValue()).toBe(value);
    await page.evaluate(() => app.settle('reject'));
    await page.locator(`#${block} [data-slot="field-error"]:visible`).waitFor();
    await control.press('End');
    await page.keyboard.type('x');
    expect(await control.inputValue()).toBe(`${value}x`);
  });

  it('shows a whole address on a phone, before, while and after it is sent', async () => {
    const page = await open({ motion: 'none', viewport: { width: 375, height: 700 } });
    await page.fill('#newsletter [name="email"]', 'olivia.martin@example.com');
    const seen = () =>
      page.evaluate(() => {
        const input = document.querySelector<HTMLInputElement>('#newsletter [name="email"]')!;
        return { cut: input.scrollWidth - input.clientWidth, button: document.querySelector<HTMLElement>('#newsletter button[type="submit"]')!.offsetWidth };
      });
    const idle = await seen();
    expect(idle.cut).toBe(0);
    await submit(page, 'newsletter').click();
    await page.getByRole('button', { name: 'Subscribing' }).waitFor();
    expect(await seen()).toEqual(idle);
    await page.evaluate(() => app.settle('resolve'));
    await page.getByRole('button', { name: 'Subscribed' }).waitFor();
    expect(await seen()).toEqual(idle);
  });

  it('opens the sheet on a phone, and a link in it goes to its address and closes it', async () => {
    const page = await open({ viewport: { width: 390, height: 700 } });
    expect(await page.getByRole('navigation', { name: 'Main' }).isVisible()).toBe(false);
    const menu = page.getByRole('button', { name: 'Open menu' });
    await menu.click();
    await sheet(page).waitFor();
    const link = sheet(page).getByRole('link', { name: 'Guides' });
    await link.evaluate((link: HTMLAnchorElement) => (link.href = '#guides'));
    await link.click();
    await sheet(page).waitFor({ state: 'hidden' });
    expect(new URL(page.url()).hash).toBe('#guides');
  });

  it('opens a link of the sheet in a new tab with the key for that', async () => {
    const page = await open({ viewport: { width: 390, height: 700 } });
    await page.getByRole('button', { name: 'Open menu' }).click();
    await sheet(page).waitFor();
    const link = sheet(page).getByRole('link', { name: 'Guides' });
    const prevented = await link.evaluate((link) => {
      let prevented: boolean | undefined;
      // The last to hear of it, and nothing opens in the test.
      addEventListener('click', (event) => ((prevented = event.defaultPrevented), event.preventDefault()), { once: true });
      link.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, metaKey: true, ctrlKey: true, detail: 1 }));
      return prevented;
    });
    expect(prevented).toBe(false);
  });

  it('closes the sheet when the window grows and the navigation takes its place', async () => {
    const page = await open({ viewport: { width: 390, height: 700 } });
    await page.getByRole('button', { name: 'Open menu' }).click();
    await sheet(page).waitFor();
    await page.setViewportSize({ width: 800, height: 700 });
    expect(await sheet(page).isVisible()).toBe(true);
    await page.setViewportSize({ width: 1100, height: 700 });
    await sheet(page).waitFor({ state: 'hidden' });
    expect(await page.getByRole('navigation', { name: 'Main' }).isVisible()).toBe(true);
  });

  it.each(['none', 'reduced'] as const)('says why and moves nothing: %s', async (motion) => {
    const page = await open({ motion });
    const frames = await watch(page, shifts, () => submit(page, 'contact').click(), 'contact');
    expect(new Set(frames.flat())).toEqual(new Set([0]));
    expect(await page.locator('#contact [data-slot="field-error"]:visible').count()).toBe(3);
  });
});
