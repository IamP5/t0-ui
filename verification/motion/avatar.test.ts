// The initials that fade out over an image that has loaded, and the group of the spread demo. jsdom loads no image
// and has no transition and no layout.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';
import type { App } from './pages/avatar';

declare const app: App;

const PICTURE = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='40' height='40'%3E%3Crect width='40' height='40' fill='red'/%3E%3C/svg%3E";
const source = () =>
  buildPage('avatar', ['projects/registry/styles/ui-sdk-nova/ui/avatar/avatar.ts', 'projects/docs/src/app/examples/avatar/group-spread-demo.ts']);

describeMotion('avatar', source, ({ open }) => {
  // The demo draws its people from GitHub. The test draws the picture in place of each.
  const openPage = async (options: Parameters<typeof open>[0] = {}) => {
    const page = await open({
      ...options,
      before: () => {
        const own = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'src')!;
        Object.defineProperty(HTMLImageElement.prototype, 'src', {
          ...own,
          set(this: HTMLImageElement, value: string) {
            if (!value.startsWith('https:')) own.set!.call(this, value);
          },
        });
      },
    });
    return page;
  };
  /** How opaque the image and the initials are drawn on each frame, 0 for a part that is not drawn. */
  const load = (page: Page) =>
    page.evaluate(async (src) => {
      const drawn = (id: string) => {
        const style = getComputedStyle(probe.at(id));
        return style.display === 'none' ? 0 : Number(style.opacity);
      };
      const frames = probe.rest(() => [drawn('image'), drawn('initials')] as const);
      app.src.set(src);
      return frames;
    }, PICTURE);

  it.each([
    ['the default level', {}],
    ['reduced motion', { motion: 'reduced' }],
  ] as const)('fades the initials out over the image that has loaded, and never leaves the circle empty, under %s', async (_name, options) => {
    const page = await openPage({ ...options, speed: 4 });
    const frames = await load(page);
    expect(frames[0]).toEqual([0, 1]);
    expect(frames.at(-1)).toEqual([1, 0]);
    expect(frames.some(([image, initials]) => image === 1 && initials > 0 && initials < 1)).toBe(true);
    // One of the two covers the circle on every frame.
    expect(frames.filter(([image, initials]) => image < 1 && initials < 1)).toEqual([]);
    const [image, avatar] = await page.evaluate(() => [probe.box('image'), probe.at('image').parentElement!.getBoundingClientRect()].map(({ width, x, y }) => [width, x, y]));
    expect(image).toEqual(avatar);
  });

  it('shows an image the browser already has at once, with no initials over it', async () => {
    const page = await openPage({ speed: 4 });
    await load(page);
    const seen = await page.evaluate(async () => {
      app.again.set(true);
      return probe.rest(() => {
        const [image, initials] = ['cached', 'cached-initials'].map((id) => document.getElementById(id));
        return image ? [Number(getComputedStyle(image).opacity), getComputedStyle(initials!).display] : null;
      });
    });
    expect(seen.filter((frame) => frame !== null)).toEqual([[1, 'none']]);
  });

  it('shows the image at once at level none', async () => {
    const page = await openPage({ motion: 'none' });
    expect(await load(page)).toEqual([[0, 1], [1, 0]]);
  });

  it('marks the avatar that is pressed', async () => {
    const page = await openPage({ motion: 'none' });
    const rings = () => page.evaluate(() => [...document.querySelectorAll('#spread button')].map((avatar) => [avatar.getAttribute('aria-pressed'), getComputedStyle(avatar).boxShadow] as const));
    for (const at of [0, 2]) {
      await page.evaluate((at) => document.querySelectorAll<HTMLElement>('#spread button')[at]!.click(), at);
      await page.evaluate(() => probe.drawn());
      const seen = await rings();
      expect(seen.map(([pressed]) => pressed)).toEqual([0, 1, 2, 3].map((index) => String(index === at)));
      expect(seen.filter(([, ring]) => ring === seen[at]![1])).toHaveLength(1);
    }
  });

  /** Moves the focus into the group with the keyboard. WebKit on macOS goes to a button with Option and Tab. */
  const tabIn = async (page: Page) => {
    await page.focus('#before');
    await page.keyboard.press(page.context().browser()!.browserType().name() === 'webkit' ? 'Alt+Tab' : 'Tab');
    expect(await page.evaluate(() => document.activeElement!.getAttribute('aria-label'))).toBe('shadcn');
  };

  /** The left edge of each avatar of the group. */
  const edges = (page: Page) =>
    page.evaluate(async () => {
      const read = () => [...document.querySelectorAll('#spread [data-slot=avatar]')].map((avatar) => Math.round(avatar.getBoundingClientRect().x));
      return (await probe.rest(read)).at(-1)!;
    });
  const steps = (places: readonly number[]) => places.slice(1).map((place, index) => Math.abs(place - places[index]!));

  it.each(['ltr', 'rtl'] as const)('spreads the group under the pointer and stays open over every point of it: %s', async (dir) => {
    const page = await openPage({ dir });
    expect(steps(await edges(page))).toEqual([32, 32, 32]);
    const box = (await page.locator('#spread [data-slot=avatar-group]').boundingBox())!;
    const y = box.y + 3;
    await page.mouse.move(box.x + box.width / 2, y);
    const open = await edges(page);
    expect(steps(open)).toEqual([42, 42, 42]);
    expect(Math.min(...open)).toBeGreaterThanOrEqual(Math.floor(box.x));
    expect(Math.max(...open) + 40).toBeLessThanOrEqual(Math.ceil(box.x + box.width));
    // Between two circles near their top there is no avatar under the pointer, only the group.
    for (const x of open.slice(1)) {
      await page.mouse.move(x - 1, y);
      expect(await edges(page)).toEqual(open);
    }
    await page.mouse.move(box.x + box.width / 2, box.y + 300);
    expect(steps(await edges(page))).toEqual([32, 32, 32]);
  });

  it('spreads the group while the keyboard is in it', async () => {
    const page = await openPage();
    await tabIn(page);
    expect(steps(await edges(page))).toEqual([42, 42, 42]);
  });

  it.each(['none', 'reduced'] as const)('puts the avatars in their places at once at level %s', async (motion) => {
    const page = await openPage({ motion });
    await tabIn(page);
    expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    expect(steps(await edges(page))).toEqual([42, 42, 42]);
  });
});
