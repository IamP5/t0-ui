// The bar of the usage meter in pixels and in color. jsdom has no layout and no transition, so the
// specs of the component see the width in its style alone.
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';
import type { App } from './pages/usage-meter';

declare const app: App;

const source = () => buildPage('usage-meter', ['projects/registry/styles/ui-sdk-nova/ui/usage-meter/usage-meter.ts']);
/** Puts what a test reads of the first meter on the window. `share` is how much of the track the bar covers, from its start edge. */
function readers() {
  const part = (slot: string) => document.querySelector<HTMLElement>(`#storage [data-slot="meter-${slot}"]`)!;
  Object.assign(globalThis, {
    share: () => Math.round((part('indicator').getBoundingClientRect().width / part('track').getBoundingClientRect().width) * 1000) / 1000,
    color: () => getComputedStyle(part('indicator')).backgroundColor,
    starts: () => {
      const [bar, track] = [part('indicator').getBoundingClientRect(), part('track').getBoundingClientRect()];
      return [Math.abs(bar.left - track.left) < 0.5, Math.abs(bar.right - track.right) < 0.5];
    },
  });
}
declare const share: () => number;
declare const color: () => string;
declare const starts: () => boolean[];

describeMotion('usage meter', source, ({ open }) => {
  it.each(['default', 'expressive'] as const)('moves to a new value and never past it: %s', async (motion) => {
    const page = await open({ motion, speed: 3, before: readers });
    const shares = await page.evaluate(() => {
      const seen = probe.rest(share);
      app.used.set(80);
      return seen;
    });
    expect([shares[0], shares.at(-1)]).toEqual([0.2, 0.8]);
    expect(shares.filter((at) => at > 0.22 && at < 0.78).length).toBeGreaterThan(2);
    expect(Math.max(...shares)).toBeLessThanOrEqual(0.8);
  });

  it.each(['reduced', 'none', 'system'] as const)('jumps to a new value: %s', async (motion) => {
    const page = await open({ before: readers, ...(motion === 'system' ? { system: 'reduce' } : { motion }) });
    const shares = await page.evaluate(() => {
      const seen = probe.rest(share);
      app.used.set(80);
      return seen;
    });
    expect(shares).toEqual([0.2, 0.8]);
  });

  it('draws a warning in a color of its own, and fades to it', async () => {
    const page = await open({ speed: 3, before: readers });
    const { colors, critical } = await page.evaluate(async () => {
      const seen = probe.rest(color);
      app.used.set(80);
      const critical = getComputedStyle(document.querySelector('#critical [data-slot="meter-indicator"]')!).backgroundColor;
      return { colors: await seen, critical };
    });
    expect(colors.length).toBeGreaterThan(2);
    expect(colors.at(-1)).toMatch(/^oklch\(0\.67\d* 0\.17\d* 60\)$/);
    expect([colors[0], colors.at(-1)]).not.toContain(critical);
  });

  it('fills from the right in right to left', async () => {
    const left = await open({ before: readers });
    expect(await left.evaluate(() => starts())).toEqual([true, false]);
    const right = await open({ dir: 'rtl', before: readers });
    expect(await right.evaluate(() => starts())).toEqual([false, true]);
  });
});
