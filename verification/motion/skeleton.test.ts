// The pulse and the band of a skeleton as a browser runs them. Each animation is paused at a part of
// its time, so a busy machine changes nothing.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';

/**
 * How far the band is from the block: from its front edge to the start of the block as it sets out, from its
 * middle to the middle of the block halfway, and from its back edge to the end of the block as it arrives.
 */
const band = (page: Page, id = 'shimmer') =>
  page.evaluate((id) => {
    const block = probe.at(id);
    const [animation] = block.getAnimations();
    const { duration } = animation!.effect!.getComputedTiming();
    animation!.pause();
    const width = block.clientWidth;
    // The image is twice as wide as the block and the band together, with the band in its middle.
    const half = parseFloat(/([\d.]+)px/.exec(getComputedStyle(block).backgroundSize)![1]!) / 2;
    const image = 2 * width + 2 * half;
    const middle = [0, 0.5, 0.9999].map((part) => {
      animation!.currentTime = Number(duration) * part;
      return (parseFloat(getComputedStyle(block).backgroundPositionX) / 100) * (width - image) + image / 2;
    });
    return { half, duration, width, middle };
  }, id);
const opacity = (page: Page, id: string) =>
  page.evaluate((id) => {
    const [animation] = probe.at(id).getAnimations();
    if (!animation) return 'no animation';
    animation.pause();
    animation.currentTime = Number(animation.effect!.getComputedTiming().duration) / 2;
    return Number(getComputedStyle(probe.at(id)).opacity);
  }, id);

describeMotion('skeleton', () => buildPage('skeleton', ['projects/registry/styles/ui-sdk-nova/ui/skeleton/skeleton.ts']), ({ open }) => {
  it.each(['ltr', 'rtl'] as const)('moves the band from before the start edge to behind the end edge: %s', async (dir) => {
    const page = await open({ dir });
    const { half, width, middle, duration } = await band(page);
    expect(half).toBeGreaterThan(40);
    const way = [-half, width / 2, width + half];
    for (const [index, place] of (dir === 'ltr' ? way : way.reverse()).entries()) expect(Math.abs(middle[index]! - place)).toBeLessThan(1);
    expect(duration).toBe(2000);
  });

  it('fills the block and its corners, and leaves its size, its color and its corners as they are', async () => {
    const page = await open();
    const look = await page.evaluate(() =>
      ['shimmer', 'pulse'].map((id) => {
        const { backgroundClip, borderRadius, backgroundColor, backgroundImage } = getComputedStyle(probe.at(id));
        return { clip: backgroundClip, image: backgroundImage !== 'none', borderRadius, backgroundColor, width: probe.box(id).width, height: probe.box(id).height };
      }),
    );
    expect(look[0]).toEqual({ ...look[1], clip: 'border-box', image: true });
    expect(look[0]!.borderRadius).not.toBe('0px');
  });

  it.each(['light', 'dark'] as const)('draws a band the eye can tell from the block: %s', async (scheme) => {
    const page = await open();
    await page.evaluate((dark) => document.documentElement.classList.toggle('dark', dark), scheme === 'dark');
    await band(page);
    await page.evaluate(() => (probe.at('shimmer').getAnimations()[0]!.currentTime = 1000));
    const box = await page.evaluate(() => probe.box('shimmer'));
    const shot = (await page.screenshot({ clip: { ...box, height: 1, y: box.y + 20 } })).toString('base64');
    const [edge, middle] = await page.evaluate(async (shot) => {
      const image = new Image();
      image.src = `data:image/png;base64,${shot}`;
      await image.decode();
      const context = Object.assign(document.createElement('canvas'), { width: image.width, height: 1 }).getContext('2d')!;
      context.drawImage(image, 0, 0);
      return [0, image.width / 2].map((x) => context.getImageData(x, 0, 1, 1).data[0]!);
    }, shot);
    expect(middle! - edge!).toBeGreaterThan(5);
  });

  it('takes another color and another time for the band, as the docs page says', async () => {
    const page = await open();
    const images = await page.evaluate(() => ['shimmer', 'own'].map((id) => getComputedStyle(probe.at(id)).backgroundImage));
    expect(images[0]).not.toBe(images[1]);
    expect((await band(page, 'own')).duration).toBe(1000);
  });

  it('pulses, and `animate-none` stops it', async () => {
    const page = await open();
    expect(await opacity(page, 'pulse')).toBeCloseTo(0.5, 2);
    expect(await opacity(page, 'still')).toBe('no animation');
  });

  it.each(['reduced', 'none', 'system'] as const)('stands still, with no band on the block: %s', async (motion) => {
    const page = await open(motion === 'system' ? { system: 'reduce' } : { motion });
    const seen = await page.evaluate(() =>
      probe.record(() => [getComputedStyle(probe.at('pulse')).opacity, getComputedStyle(probe.at('shimmer')).backgroundPositionX].join(' '), 200),
    );
    // At 0 the band is behind the end of the block.
    expect([...new Set(seen)]).toEqual([expect.stringMatching(/^1 0(px|%)$/)]);
  });
});
