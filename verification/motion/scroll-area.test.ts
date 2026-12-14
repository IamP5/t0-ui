// The edges that `fade` of the scroll area fades, read from the mask the browser computes.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';

const source = () => buildPage('scroll-area', ['projects/registry/styles/ui-sdk-nova/ui/scroll-area/scroll-area.ts']);
const VIEWPORT = '[data-slot="scroll-area-viewport"]';

/** The axis of the mask of a viewport, and whether it fades at the start and at the end. */
const fade = (page: Page, id: string, to?: { top?: number; left?: number }) =>
  page.evaluate(
    async ([selector, to]) => {
      const viewport = document.querySelector<HTMLElement>(selector)!;
      if (to) viewport.scrollTo(to);
      await probe.wait(150);
      const { maskImage } = getComputedStyle(viewport);
      if (maskImage === 'none') return 'none';
      // An end that is sharp has a fade of `0 * min(12%, 40px)`.
      const [, start, end] = maskImage.split('rgb(0, 0, 0)').map((stop) => !stop.includes('(0 * '));
      return { side: /^linear-gradient\((to right|90deg)/.test(maskImage) ? 'right' : 'bottom', start, end };
    },
    [`#${id} ${VIEWPORT}`, to] as const,
  );

describeMotion('scroll area', source, ({ open }) => {
  it('fades only the ends with content beyond them, along the axis that scrolls', async () => {
    const page = await open();
    expect(await fade(page, 'down')).toEqual({ side: 'bottom', start: false, end: true });
    expect(await fade(page, 'down', { top: 200 })).toEqual({ side: 'bottom', start: true, end: true });
    expect(await fade(page, 'down', { top: 600 })).toEqual({ side: 'bottom', start: true, end: false });
    expect(await fade(page, 'across')).toEqual({ side: 'right', start: false, end: true });
    expect(await fade(page, 'across', { left: 200 })).toEqual({ side: 'right', start: true, end: true });
    expect((await fade(page, 'both')) as object).toMatchObject({ side: 'bottom' });
  });

  it('has no mask where the content fits, and none without `fade`', async () => {
    const page = await open();
    expect([await fade(page, 'fits'), await fade(page, 'plain')]).toEqual(['none', 'none']);
  });

  it('takes its depth from `--scroll-fade-size` on the area, as the docs page says', async () => {
    const page = await open();
    const mask = await page.evaluate((selector) => getComputedStyle(document.querySelector(selector)!).maskImage, `#shallow ${VIEWPORT}`);
    expect(mask).toContain('24px');
    expect(mask).not.toContain('12%');
  });

  it('drops the mask while the viewport shows its focus ring, which the mask would hide', async () => {
    const page = await open();
    await page.focus('#before');
    await page.keyboard.press(browserTab(page));
    expect(await page.evaluate(() => document.activeElement?.getAttribute('aria-label'))).toBe('Down');
    expect(await fade(page, 'down')).toBe('none');
    const ring = await page.evaluate(async (selector) => (await probe.rest(() => getComputedStyle(document.querySelector(selector)!).boxShadow)).at(-1), `#down ${VIEWPORT}`);
    expect(ring).toContain('0px 0px 0px 3px');
  });
});

/** Safari's Tab skips what is not a form field unless Option is held. */
const browserTab = (page: Page) => (page.context().browser()?.browserType().name() === 'webkit' ? 'Alt+Tab' : 'Tab');
