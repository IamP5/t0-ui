// The account button of the user-menu-01 block in a browser: the avatar covers it, so what shows hover,
// the open menu and focus has to lie around the avatar. The spec of the block covers the rest.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';

const BLOCK = 'projects/registry/src/blocks/user-menu-01';
const UI = 'projects/registry/styles/ui-sdk-nova/ui';
const source = () =>
  buildPage('user-menu-01', [`${BLOCK}/index.ts`, `${BLOCK}/components`, ...['avatar', 'badge', 'button', 'dropdown-menu'].map((name) => `${UI}/${name}/${name}.ts`)]);

/** The rings around the button, once they have settled: how far each reaches and its color. */
const rings = (page: Page) =>
  page.evaluate(async () => {
    const button = document.querySelector('[data-slot=avatar]')!.parentElement!;
    const shadow = (await probe.rest(() => getComputedStyle(button).boxShadow)).at(-1)!;
    return [...shadow.matchAll(/([a-z]+\([^)]*\)) 0px 0px 0px (\d+)px(?! inset)/g)].map(([, color, reach]) => ({ color, reach: Number(reach) })).filter(({ reach }) => reach > 0);
  });
/** What a token of the theme computes to. */
const token = (page: Page, name: string) =>
  page.evaluate((name) => {
    const probe = document.body.appendChild(document.createElement('i'));
    probe.style.color = `var(${name})`;
    const { color } = getComputedStyle(probe);
    probe.remove();
    return color;
  }, name);

describeMotion('user-menu-01', source, ({ engine, open }) => {
  it('shows hover and the open menu around the avatar, which covers the whole button', async () => {
    const page = await open();
    const button = page.getByRole('button', { name: 'Account of Olivia Martin, Available' });
    const [outer, avatar] = await Promise.all([button.boundingBox(), page.locator('[data-slot=avatar]').boundingBox()]);
    expect(avatar).toEqual(outer);
    expect(await rings(page)).toEqual([]);
    const halo = [{ color: await token(page, '--muted'), reach: 4 }];
    await button.hover();
    expect(await rings(page)).toEqual(halo);
    await button.click();
    await page.getByRole('menuitem', { name: 'Log out' }).waitFor();
    await page.mouse.move(5, 400);
    expect(await rings(page)).toEqual(halo);
  });

  it('draws the whole focus color around the avatar, with a gap', async () => {
    const page = await open();
    await page.getByRole('button', { name: 'Dark mode' }).focus();
    // WebKit on a Mac skips buttons with Tab, and takes Alt and Tab.
    await page.keyboard.press(engine === 'webkit' ? 'Alt+Tab' : 'Tab');
    expect(await page.evaluate(() => document.activeElement!.getAttribute('aria-label'))).toBe('Account of Olivia Martin, Available');
    expect(await rings(page)).toEqual([
      { color: await token(page, '--background'), reach: 2 },
      { color: await token(page, '--ring'), reach: 4 },
    ]);
  });
});
