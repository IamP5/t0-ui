// The copy button of a code block with the real `motion-swap`: the check comes in where the copy icon
// goes out, and the button keeps its size. jsdom has no layout and no transition.
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';

const source = () => buildPage('code-block', ['code-block', 'button'].map((name) => `projects/registry/styles/ui-sdk-nova/ui/${name}/${name}.ts`));

// The page has no secure address, so the browser gives it no clipboard.
const before = () => {
  Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.resolve() } });
};

/** What the button draws from the press until it rests on the check. */
const press = () => {
  const button = probe.at('copy');
  const [copy, check] = [...button.querySelectorAll('svg')] as [SVGElement, SVGElement];
  const read = (icon: SVGElement) => {
    const { opacity, visibility, scale } = getComputedStyle(icon);
    return { opacity: Number(opacity), visibility, scale: scale === 'none' ? 1 : Number(scale) };
  };
  const frames = probe.rest(() => [read(copy), read(check)] as const);
  button.click();
  return frames;
};

describeMotion('code block', source, ({ open }) => {
  it('fades the copy icon out as the check fades in, and hides it', async () => {
    const page = await open({ before, speed: 3 });
    const frames = await page.evaluate(press);
    const [first, last] = [frames[0]!, frames.at(-1)!];
    expect([first[0].opacity, first[1].opacity]).toEqual([1, 0]);
    expect([last[0].opacity, last[1].opacity]).toEqual([0, 1]);
    expect([first[1].visibility, last[0].visibility]).toEqual(['hidden', 'hidden']);
    expect(frames.some(([copy, check]) => copy.opacity > 0 && copy.opacity < 1 && check.opacity > 0 && check.opacity < 1)).toBe(true);
    expect(first[1].scale).toBeLessThan(1);
    expect(last[1].scale).toBe(1);
  });

  it('shows the copy icon again after two seconds', async () => {
    const page = await open({ before });
    await page.evaluate(press);
    await page.waitForFunction(() => {
      const [copy, check] = [...document.querySelectorAll('#copy svg')].map((icon) => getComputedStyle(icon));
      return copy!.opacity === '1' && check!.visibility === 'hidden';
    });
  });

  it('draws both icons in the middle of the button, at the size of its icon, and keeps its size', async () => {
    const page = await open({ before, motion: 'none' });
    const seen = await page.evaluate(async () => {
      const measure = (id: string) => {
        const button = probe.at(id).getBoundingClientRect();
        const icons = [...probe.at(id).querySelectorAll('svg')].map((icon) => {
          const box = icon.getBoundingClientRect();
          return [box.width, box.x + box.width / 2 - button.x - button.width / 2, box.y + box.height / 2 - button.y - button.height / 2];
        });
        return { button: [button.width, button.height], icons };
      };
      const before = [measure('copy'), measure('large')];
      probe.at('copy').click();
      probe.at('large').click();
      await probe.drawn();
      return { before, after: [measure('copy'), measure('large')] };
    });
    expect(seen.after).toEqual(seen.before);
    expect(seen.before[0]!.button).toEqual([24, 24]);
    expect(seen.before[0]!.icons).toEqual([[12, 0, 0], [12, 0, 0]]);
    expect(seen.before[1]!.icons).toEqual([[16, 0, 0], [16, 0, 0]]);
  });

  it.each(['reduced', 'system'] as const)('still fades, with no zoom: %s', async (motion) => {
    const page = await open({ before, ...(motion === 'system' ? { system: 'reduce' } : { motion }), speed: 3 });
    const frames = await page.evaluate(press);
    expect(frames.length).toBeGreaterThan(3);
    expect(frames.flat().every(({ scale }) => scale === 1)).toBe(true);
  });

  it('changes at once at level none', async () => {
    const page = await open({ before, motion: 'none' });
    const frames = await page.evaluate(press);
    expect(frames.map((icons) => icons.map(({ opacity }) => opacity))).toEqual([[1, 0], [0, 1]]);
  });
});
