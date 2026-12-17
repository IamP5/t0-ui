// A chevron that a state turns: the one of a trace trigger, and the one in the highlight demo of a
// sidebar. `transition-transform` gives `rotate` a time that no motion level changes, so the
// chevron still turned under reduced motion. `motion-morph` is the driver for it.
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';

const source = () =>
  buildPage('chevron-turn', [
    'projects/registry/styles/ui-sdk-nova/ui/trace/trace.ts',
    'projects/docs/src/app/examples/sidebar/highlight-demo.ts',
  ]);

/** The chevron of each, and it is inside the button that turns it. */
const CHEVRONS = {
  trace: '#trace button > [data-slot="trace-icon"]',
  sidebar: '#sidebar button > svg.lucide-chevron-right',
} as const;
const AT_REST = ['none', '90deg', '180deg'];

describeMotion('a chevron that a state turns', source, ({ open }) => {
  /** Presses the button of each chevron and gives every `rotate` that a frame drew. */
  const turn = async (options: Parameters<typeof open>[0]) => {
    const page = await open(options);
    return page.evaluate(async (chevrons) => {
      const seen: Record<string, string[]> = {};
      for (const [name, selector] of Object.entries(chevrons)) {
        const chevron = document.querySelector(selector);
        if (!chevron) throw new Error(`No chevron: ${selector}`);
        const values = [getComputedStyle(chevron).rotate];
        chevron.closest('button')!.click();
        // By the clock: a screen of 165 Hz draws 40 frames before the turn is over.
        for (const end = performance.now() + 700; performance.now() < end; ) {
          await new Promise(requestAnimationFrame);
          const value = getComputedStyle(chevron).rotate;
          if (value !== values.at(-1)) values.push(value);
        }
        seen[name] = values;
      }
      return seen;
    }, CHEVRONS);
  };

  it('turns over time at the default level', async () => {
    const seen = await turn({});
    for (const [name, values] of Object.entries(seen)) {
      expect(AT_REST, name).toContain(values[0]);
      expect(AT_REST, name).toContain(values.at(-1));
      expect(values.at(-1), name).not.toBe(values[0]);
      expect(values.filter((value) => !AT_REST.includes(value)).length, name).toBeGreaterThan(1);
    }
  });

  it.each([{ motion: 'reduced' }, { system: 'reduce' }, { motion: 'none' }] as const)(
    'is turned at once: %o',
    async (options) => {
      const seen = await turn(options);
      for (const [name, values] of Object.entries(seen)) {
        expect(values.length, `${name}: ${values.join(' ')}`).toBe(2);
        expect(AT_REST, name).toContain(values[1]);
      }
    },
  );
});
