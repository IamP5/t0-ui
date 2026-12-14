// The message scroller in a browser: the button that scrolls to the end, which must stay away while the
// scroller itself takes a sent message up and follows an answer, and the fade of the two edges of the
// view. jsdom has no layout, no scrolling and no mask.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { watch } from './hand';
import { buildPage, describeMotion } from './harness';
import type { App } from './pages/message-scroller';

declare const app: App;

const source = () => buildPage('message-scroller', ['button', 'message-scroller'].map((name) => `projects/registry/styles/ui-sdk-nova/ui/${name}/${name}.ts`));

const opened = (page: Page) => page.waitForFunction(() => !probe.at('viewport').hasAttribute('data-pending-scroll') && probe.at('viewport').scrollTop > 0);
/** The opacity of the button in percent, and how far the view is scrolled. */
const button = () => ({ button: Math.round(Number(getComputedStyle(probe.at('end')).opacity) * 100), scrolled: Math.round(probe.at('viewport').scrollTop) });
/** How much of each edge of the view fades, in px. The browser gives each as an expression of the height of the view, which a box of that height resolves. */
const fades = () => {
  const view = probe.at('viewport');
  const style = getComputedStyle(view);
  const box = document.createElement('div');
  box.style.cssText = `position: fixed; width: 0; height: ${view.offsetHeight}px`;
  const size = box.appendChild(document.createElement('div'));
  document.body.append(box);
  const px = (name: string) => {
    size.style.height = style.getPropertyValue(name);
    return Math.round(size.getBoundingClientRect().height);
  };
  const seen = { top: px('--_motion-scroll-fade-t'), bottom: px('--_motion-scroll-fade-b'), mask: style.maskImage.includes('linear-gradient') };
  box.remove();
  return seen;
};

describeMotion('message-scroller', source, ({ open }) => {
  it('keeps the button away while the view takes a sent message up', async () => {
    const page = await open({ speed: 3 });
    await opened(page);
    const seen = await watch(page, button, () => page.evaluate(() => app.send()));
    // The view went a long way, in many frames, and the button showed in none of them.
    expect(seen.at(-1)!.scrolled - seen[0]!.scrolled).toBeGreaterThan(100);
    expect(seen.length).toBeGreaterThan(4);
    expect(seen.filter(({ button }) => button > 0)).toEqual([]);
    expect(await page.evaluate(() => [probe.at('end').dataset['active'], probe.at('end').inert])).toEqual(['false', true]);
  });

  it('keeps the button away while the view follows an answer that grows past its end', async () => {
    const page = await open({ speed: 3 });
    await opened(page);
    await page.evaluate(() => app.send());
    await page.evaluate(() => probe.rest(() => Math.round(probe.at('viewport').scrollTop)));
    const seen = await watch(page, button, async () => {
      for (let line = 0; line < 12; line++) {
        await page.evaluate(() => app.say('It has three changes, and two bug fixes in checkout came with it.\n\n'));
        await page.evaluate(() => probe.frame());
      }
    });
    expect(seen.at(-1)!.scrolled).toBeGreaterThan(seen[0]!.scrolled);
    expect(seen.filter(({ button }) => button > 0)).toEqual([]);
    // The view is at the end of the answer.
    expect(await page.evaluate(() => Math.round(probe.at('viewport').scrollHeight - probe.at('viewport').clientHeight - probe.at('viewport').scrollTop))).toBeLessThan(8);
  });

  it('shows the button to a reader who scrolled away from the end, and takes it away on the way back', async () => {
    const page = await open({ speed: 3 });
    await opened(page);
    expect((await page.evaluate(button)).button).toBe(0);
    const shown = await watch(page, button, async () => {
      await page.hover('#viewport');
      await page.mouse.wheel(0, -400);
      await page.waitForFunction(() => probe.at('end').dataset['active'] === 'true');
    });
    expect(shown.at(-1)!.button).toBe(100);
    expect(shown.filter(({ button }) => button > 0 && button < 100).length).toBeGreaterThan(1);
    // Pressed, it brings the view to its end and leaves.
    const back = await watch(page, button, () => page.click('#end'));
    expect(back.at(-1)!.button).toBe(0);
    expect(await page.evaluate(() => Math.round(probe.at('viewport').scrollHeight - probe.at('viewport').clientHeight - probe.at('viewport').scrollTop))).toBeLessThan(8);
  });

  it('shows the button after a sent message once the reader scrolls away', async () => {
    const page = await open({ speed: 3 });
    await opened(page);
    await page.evaluate(() => app.send());
    await page.evaluate(() => probe.rest(() => Math.round(probe.at('viewport').scrollTop)));
    await page.hover('#viewport');
    await page.mouse.wheel(0, -400);
    await page.waitForFunction(() => getComputedStyle(probe.at('end')).opacity === '1');
  });

  it('fades the edge that the messages scroll under, and only while some are under it', async () => {
    const page = await open();
    await opened(page);
    // As a hand scrolls. A jump over the whole transcript makes WebKit report a loop of its resize observers.
    const scroll = (to: number, edges: string) =>
      page.evaluate(
        async ([to, edges]) => {
          const view = probe.at('viewport');
          while (Math.abs(view.scrollTop - to) > 1) {
            view.scrollTop += Math.max(-60, Math.min(60, to - view.scrollTop));
            await probe.frame();
          }
          while (view.getAttribute('data-scrollable') !== edges) await probe.frame();
          await probe.drawn();
        },
        [to, edges] as const,
      );
    // It opens at its end: the messages before are under the top edge, and nothing is under the bottom one.
    await page.waitForFunction(() => probe.at('viewport').getAttribute('data-scrollable') === 'start');
    const size = await page.evaluate(() => Math.round(Math.min(probe.at('viewport').offsetHeight * 0.12, 40)));
    expect(await page.evaluate(fades)).toEqual({ top: size, bottom: 0, mask: true });
    // In between both fade.
    await scroll(200, 'start end');
    expect(await page.evaluate(fades)).toEqual({ top: size, bottom: size, mask: true });
    // Near the start the top one is smaller, by how little is under it.
    await scroll(48, 'start end');
    const near = (await page.evaluate(fades)).top;
    await scroll(24, 'start end');
    const nearer = (await page.evaluate(fades)).top;
    expect(near).toBeLessThan(size);
    expect(nearer).toBeLessThan(near);
    expect(nearer).toBeGreaterThan(0);
    // At the start nothing is above, and the top edge is as it is with no fade.
    await scroll(0, 'end');
    expect(await page.evaluate(fades)).toEqual({ top: 0, bottom: size, mask: true });
  });

  it('fades no edge of a transcript that fits the view', async () => {
    const page = await open();
    await opened(page);
    await page.evaluate(() => app.rows.set(app.rows().slice(0, 1)));
    await page.waitForFunction(() => !probe.at('viewport').hasAttribute('data-scrollable'));
    await page.evaluate(() => probe.drawn());
    expect(await page.evaluate(fades)).toEqual({ top: 0, bottom: 0, mask: false });
  });
});
