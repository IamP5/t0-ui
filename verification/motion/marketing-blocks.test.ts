// The marketing blocks on one landing page: what is on the screen at load is never hidden, what is
// below it enters on scroll, the prices roll, and the logos move until a person pauses them. Each
// block fits a narrow window. jsdom has no layout and no transition.
import { expect, it } from 'vitest';

import { watch } from './hand';
import { buildPage, describeMotion } from './harness';

/** Keeps on every frame, from before the app starts, whether an element of the hero that is on the screen is hidden or moved. */
function watchFirstPaint() {
  const hidden = new Set<string>();
  Object.assign(globalThis, { hidden });
  const look = () => {
    for (const el of document.querySelectorAll('#hero *')) {
      const { opacity, translate } = getComputedStyle(el);
      const { top } = el.getBoundingClientRect();
      // One of the two icons of a button may be hidden, and a style may move an icon a little for good.
      const away = !el.closest('button') && (Number(opacity) < 1 || (el.matches('.motion-reveal') && translate !== 'none'));
      if (top < innerHeight && away) hidden.add(el.outerHTML.slice(0, 80));
    }
    requestAnimationFrame(look);
  };
  requestAnimationFrame(look);
}
declare const hidden: Set<string>;

const source = () =>
  buildPage('marketing-blocks', [
    'projects/registry/src/blocks',
    ...['announcement-bar', 'animated-counter', 'badge', 'button', 'card', 'item', 'marquee', 'segmented-control', 'text-reveal'].map(
      (name) => `projects/registry/styles/ui-sdk-nova/ui/${name}/${name}.ts`,
    ),
  ]);

describeMotion('marketing blocks', source, ({ open }) => {
  it('never hides what is on the screen of the hero when the page loads', async () => {
    const page = await open({ before: watchFirstPaint, viewport: { width: 1280, height: 800 } });
    const seen = await page.evaluate(async () => {
      await probe.wait(400);
      return { hidden: [...hidden], pending: document.querySelectorAll('#hero [data-reveal]').length };
    });
    expect(seen).toEqual({ hidden: [], pending: 0 });
  });

  it('brings the rows of the product preview in on a phone, where they start below the screen', async () => {
    const page = await open({ speed: 6, viewport: { width: 390, height: 500 } });
    await page.waitForFunction(() => document.querySelectorAll('#hero [data-reveal=pending]').length === 3);
    const frames = await page.evaluate(() => {
      const rows = [...document.querySelectorAll('#hero .motion-reveal')];
      const read = () => rows.map((row) => Number(getComputedStyle(row).opacity));
      const result = probe.rest(read);
      document.querySelector('#hero t0-inbox-preview')!.scrollIntoView({ block: 'center' });
      return result;
    });
    expect(frames[0]).toEqual([0, 0, 0]);
    expect(frames.some((frame) => frame.some((opacity) => opacity > 0 && opacity < 1))).toBe(true);
    expect(frames.at(-1)).toEqual([1, 1, 1]);
  });

  it('brings the text and then the buttons of the band in after the last word of its headline', async () => {
    const page = await open({ speed: 6 });
    await page.waitForFunction(() => document.querySelectorAll('#cta [data-reveal=pending]').length === 3);
    const frames = await page.evaluate(() => {
      const words = [...document.querySelectorAll('#cta h2 [aria-hidden] [style]')];
      const parts = [words.at(-1)!, ...document.querySelectorAll('#cta .motion-reveal')];
      const read = () => parts.map((part) => Number(getComputedStyle(part).opacity));
      const result = probe.rest(read);
      probe.at('cta').scrollIntoView({ block: 'center' });
      return result;
    });
    expect(frames[0]).toEqual([0, 0, 0]);
    expect(frames.filter(([, text]) => text! > 0 && text! < 1).length).toBeGreaterThan(1);
    // What is read first is there first, in every frame.
    expect(frames.filter(([word, text, buttons]) => word! < text! - 0.03 || text! < buttons! - 0.03)).toEqual([]);
    expect(frames.at(-1)).toEqual([1, 1, 1]);
  });

  it.each(['none', 'reduced'] as const)('hides nothing at the level %s', async (motion) => {
    const page = await open({ motion });
    const pending = await page.evaluate(async () => {
      await probe.wait(300);
      return document.querySelectorAll('[data-reveal]').length;
    });
    expect(pending).toBe(0);
  });

  it('rolls the prices to those of a year, and the cards stay where they are', async () => {
    const page = await open({ speed: 3, viewport: { width: 1280, height: 900 } });
    await page.evaluate(async () => {
      probe.at('pricing').scrollIntoView();
      await probe.rest(() => [...document.querySelectorAll('#pricing [data-slot=card]')].map((card) => getComputedStyle(card).opacity));
    });
    const frames = await watch(
      page,
      () => {
        const cards = [...document.querySelectorAll('#pricing [data-slot=card]')];
        const wheels = cards[1]!.querySelectorAll('.motion-roll');
        return {
          roll: Math.round(wheels[wheels.length - 1]!.getBoundingClientRect().top),
          heights: cards.map((card) => Math.round(card.getBoundingClientRect().height)).join(),
          // From the lowest place a digit is drawn at to the line below it.
          room: Math.round(
            cards[1]!.querySelector('[data-slot=animated-counter]')!.parentElement!.nextElementSibling!.getBoundingClientRect().top -
              wheels[0]!.parentElement!.getBoundingClientRect().bottom,
          ),
        };
      },
      () => page.getByRole('radio', { name: 'Yearly' }).click(),
    );
    expect(new Set(frames.map(({ roll }) => roll)).size).toBeGreaterThan(3);
    expect(new Set(frames.map(({ heights }) => heights)).size).toBe(1);
    expect(Math.min(...frames.map(({ room }) => room))).toBeGreaterThanOrEqual(0);
  });

  it('moves the logos until a person presses the button', async () => {
    const page = await open();
    await page.evaluate(() => probe.at('logos').scrollIntoView({ block: 'center' }));
    const places = () =>
      page.evaluate(async () => {
        const read = () => document.querySelector('#logos [data-slot=marquee-track]')!.getBoundingClientRect().x;
        // The strip stops on the frame after the one that has the attribute.
        await probe.drawn();
        return new Set(await probe.record(read, 300)).size;
      });
    expect(await places()).toBeGreaterThan(1);
    const button = page.getByRole('button', { name: 'Pause the logos' });
    await button.focus();
    await page.keyboard.press('Space');
    await page.waitForFunction(() => document.querySelector('#logos [data-slot=marquee-track]')!.hasAttribute('data-paused'));
    expect(await places()).toBe(1);
  });

  it.each([320, 390, 768, 1280])('fits a window of %i px', async (width) => {
    const page = await open({ motion: 'none', viewport: { width, height: 800 } });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
  });
});
