// The reveal demo: the parts of the empty state come in one after the other when they scroll into view.
// jsdom has no scrolling and no transition.
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';

const source = () =>
  buildPage('empty', ['projects/registry/styles/ui-sdk-nova/ui/empty/empty.ts', 'projects/docs/src/app/examples/empty/reveal-demo.ts']);
const PARTS = '[data-slot=empty] .motion-reveal';

describeMotion('empty', source, ({ open }) => {
  const reveal = async (options: Parameters<typeof open>[0]) => {
    const page = await open(options);
    return page.evaluate(async (selector) => {
      const parts = [...document.querySelectorAll(selector)];
      const read = () => parts.map((part) => Number(getComputedStyle(part).opacity));
      const before = read();
      const frames = probe.rest(read);
      probe.at('demo').scrollIntoView({ block: 'center' });
      return { before, frames: await frames };
    }, PARTS);
  };

  it('reveals the parts of the empty state one after the other', async () => {
    const { before, frames } = await reveal({ speed: 6 });
    expect(before).toEqual([0, 0, 0, 0]);
    expect(frames.at(-1)).toEqual([1, 1, 1, 1]);
    // On each frame a part is at least as far as the one after it, and on some it is further.
    expect(frames.every((frame) => frame.every((opacity, index) => index === 0 || opacity <= frame[index - 1]!))).toBe(true);
    for (const index of [1, 2, 3]) expect(frames.some((frame) => frame[index]! < frame[index - 1]!)).toBe(true);
  });

  it.each(['none', 'reduced'] as const)('hides nothing at level %s', async (motion) => {
    const { before, frames } = await reveal({ motion });
    expect([before, ...frames].flat().every((opacity) => opacity === 1)).toBe(true);
  });
});
