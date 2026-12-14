// The line of the gauge: that it is as long as the value, follows a new one, and sweeps from zero when
// the gauge scrolls into view. jsdom has no transition and no IntersectionObserver.
import type { Page } from '@playwright/test';
import { PNG } from 'pngjs';
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';
import type { App } from './pages/gauge';

declare const app: App;

const source = () =>
  buildPage('gauge', ['projects/registry/styles/ui-sdk-nova/ui/gauge/gauge.ts', 'projects/registry/styles/ui-sdk-nova/ui/usage-meter/usage-meter.ts']);
/** Puts `drawn(id)` on the window: how much of the line of that gauge is drawn now, from 0 to 1. */
function readers() {
  const drawn = (id: string) => {
    const line = document.querySelector(`#${id} [data-slot="gauge-indicator"] path`)!;
    return Math.round((1 - parseFloat(getComputedStyle(line).strokeDashoffset)) * 1000) / 1000;
  };
  Object.assign(globalThis, { drawn });
}
declare const drawn: (id: string) => number;

/** How many dark pixels a gauge has. The track is light gray, and the indicator near black. */
async function dark(page: Page, id: string): Promise<number> {
  const { data } = PNG.sync.read(await page.locator(`#${id}`).screenshot());
  let count = 0;
  for (let at = 0; at < data.length; at += 4) if (data[at]! < 100) count++;
  return count;
}

describeMotion('gauge', source, ({ engine, open }) => {
  it('shows a gauge on the screen at its value when the page loads', async () => {
    const page = await open({ before: readers });
    expect(await page.evaluate(() => [probe.at('top').getAttribute('data-reveal'), drawn('top')])).toEqual([null, 0.2]);
  });

  it.each(['default', 'expressive'] as const)('moves to a new value and never past it: %s', async (motion) => {
    const page = await open({ motion, speed: 6, before: readers });
    const seen = await page.evaluate(() => {
      const values = probe.rest(() => drawn('top'));
      app.load.set(80);
      return values;
    });
    expect([seen[0], seen.at(-1)]).toEqual([0.2, 0.8]);
    expect(seen.filter((at) => at > 0.22 && at < 0.78).length).toBeGreaterThan(2);
    expect(Math.max(...seen)).toBeLessThanOrEqual(0.8);
  });

  it('is empty below the screen, and sweeps from zero with its count when it comes into view', async () => {
    const page = await open({ speed: 6, before: readers });
    const before = await page.evaluate(async () => {
      await probe.rest(() => drawn('below'));
      return [probe.at('below').getAttribute('data-reveal'), drawn('below'), getComputedStyle(probe.at('value')).opacity];
    });
    expect(before).toEqual(['pending', 0, '0']);
    const seen = await page.evaluate(async () => {
      const read = () => [drawn('below'), Number(probe.at('count').lastElementChild!.textContent)] as const;
      const values = probe.rest(read);
      probe.at('below').scrollIntoView({ block: 'center' });
      return values;
    });
    const lengths = seen.map(([length]) => length);
    expect(lengths[0]).toBe(0);
    expect(lengths).toEqual([...lengths].sort((a, b) => a - b));
    expect(lengths.filter((at) => at > 0.02 && at < 0.78).length).toBeGreaterThan(2);
    expect(Math.min(...seen.map(([, count]) => count))).toBeLessThan(40);
    expect(seen.at(-1)).toEqual([0.8, 80]);
    expect(await page.evaluate(() => getComputedStyle(probe.at('value')).opacity)).toBe('1');
  });

  it('starts the count with the line when the first frame comes late', async () => {
    const page = await open({ speed: 6, before: readers });
    const seen = await page.evaluate(async () => {
      await probe.rest(() => drawn('below'));
      const read = () => [probe.at('below').getAttribute('data-reveal'), drawn('below') * 100, Number(probe.at('count').lastElementChild!.textContent)] as const;
      const values = probe.rest(read);
      // The page does something else for 300ms right after the count was told to begin.
      new MutationObserver((_, observer) => {
        if (read()[2] !== 0) return;
        observer.disconnect();
        for (const end = performance.now() + 300; performance.now() < end; );
      }).observe(probe.at('count'), { subtree: true, childList: true, characterData: true });
      probe.at('below').scrollIntoView({ block: 'center' });
      return values;
    });
    // While it waits, the number is hidden and not at zero.
    const shown = seen.filter(([reveal]) => reveal === 'shown');
    if (engine === 'webkit') {
      // The probe may skip the first frame here. And WebKit starts a transition with the change and
      // not with its first frame, so the line is ahead of the count, and never behind it.
      expect(shown[0]![2]).toBeLessThan(20);
    } else {
      expect(shown[0]![1]).toBeLessThan(8);
      expect(shown[0]![2]).toBe(0);
    }
    expect(shown.filter(([, , count]) => count > 0 && count < 80).length).toBeGreaterThan(2);
  });

  // Chromium tells two observers of one element in an order of its own, so the count may not depend on it.
  it('counts in whatever order the observers of the page are told', async () => {
    const lastFirst = () => {
      const told: (() => void)[] = [];
      globalThis.IntersectionObserver = class extends IntersectionObserver {
        constructor(tell: IntersectionObserverCallback, options?: IntersectionObserverInit) {
          super((entries, observer) => {
            told.unshift(() => tell(entries, observer));
            setTimeout(() => told.splice(0).forEach((run) => run()));
          }, options);
        }
      };
      const drawn = () => Number(document.querySelector('#count')!.lastElementChild!.textContent);
      Object.assign(globalThis, { drawn });
    };
    const page = await open({ speed: 3, before: lastFirst });
    const seen = await page.evaluate(async () => {
      await probe.rest(() => probe.at('below').getAttribute('data-reveal'));
      const values = probe.rest(() => drawn(''));
      probe.at('below').scrollIntoView({ block: 'center' });
      return values;
    });
    expect(Math.min(...seen)).toBeLessThan(40);
    expect(seen.at(-1)).toBe(80);
  });

  it('counts from the old value to the new one in a gauge that was on the screen at load', async () => {
    const page = await open({ speed: 6, before: readers });
    const seen = await page.evaluate(() => {
      const values = probe.rest(() => Number(probe.at('count-seen').lastElementChild!.textContent));
      app.load.set(80);
      return values;
    });
    expect([Math.min(...seen), seen.at(-1)]).toEqual([20, 80]);
    expect(seen.filter((at) => at > 20 && at < 80).length).toBeGreaterThan(2);
  });

  it.each(['panel', 'late'] as const)('never drops its count to zero beside a line that stands still: %s', async (id) => {
    const page = await open({ speed: 3, before: readers });
    const seen = await page.evaluate(async (id) => {
      const read = () => [drawn(id), Number(probe.at(`count-${id}`).lastElementChild!.textContent)].join();
      if (id === 'late') {
        // As a page that loads scrolled to its end: the gauge is above the screen from the start.
        scrollTo(0, document.documentElement.scrollHeight);
        await probe.wait(100);
        app.late.set(true);
        await probe.wait(200);
        const seen = probe.record(read, 700);
        probe.at(id).scrollIntoView({ block: 'center' });
        return seen;
      }
      probe.at('top').scrollIntoView();
      app.shown.set(true);
      await probe.drawn();
      const seen = probe.record(read, 700);
      probe.at(id).scrollIntoView({ block: 'center' });
      return seen;
    }, id);
    expect(new Set(seen)).toEqual(new Set(['0.8,80']));
  });

  it('keeps a label of a few words inside the dial', async () => {
    const page = await open({ before: readers });
    const far = await page.evaluate(() => {
      const dial = probe.at('words').getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(probe.at('label'));
      const [x, y] = [dial.left + dial.width / 2, dial.top + dial.width / 2];
      // How far the corners of each line of text are from the middle, in halves of the width.
      return Math.max(...[...range.getClientRects()].flatMap((line) => [line.left, line.right].map((side) => Math.hypot(side - x, (line.top + line.bottom) / 2 - y) / (dial.width / 2))));
    });
    expect(far).toBeLessThan(0.85);
  });

  it.each(['reduced', 'none', 'system'] as const)('holds nothing back and jumps to a new value: %s', async (motion) => {
    const page = await open({ before: readers, ...(motion === 'system' ? { system: 'reduce' } : { motion }) });
    const { seen, below } = await page.evaluate(async () => {
      const values = probe.rest(() => drawn('top'));
      app.load.set(80);
      return { seen: await values, below: [drawn('below'), getComputedStyle(probe.at('value')).opacity] };
    });
    expect(seen).toEqual([0.2, 0.8]);
    expect(below).toEqual([0.8, '1']);
  });

  it('prints a gauge that has not been in view', async () => {
    const page = await open({ before: readers });
    await page.evaluate(() => probe.rest(() => drawn('below')));
    await page.emulateMedia({ media: 'print' });
    const printed = await page.evaluate(async () => [(await probe.rest(() => drawn('below'))).at(-1), (await probe.rest(() => getComputedStyle(probe.at('value')).opacity)).at(-1)]);
    expect(printed).toEqual([0.8, '1']);
  });

  it('draws nothing at zero, not even the round end of the line, and the whole line at the maximum', async () => {
    const page = await open({ before: readers });
    for (const shape of ['arc', 'half', 'ring']) {
      const [none, half, all] = [await dark(page, `${shape}0`), await dark(page, `${shape}50`), await dark(page, `${shape}100`)];
      expect(none, shape).toBe(0);
      // The two round ends of the half line are half of a line end each, so it is a little over half.
      expect(half / all, shape).toBeGreaterThan(0.48);
      expect(half / all, shape).toBeLessThan(0.56);
    }
  });

  it('takes a color the app writes on the gauge over the color of its level', async () => {
    const page = await open({ before: readers });
    const [own, chart] = await page.evaluate(() => {
      const probeColor = document.createElement('div');
      probeColor.style.color = 'var(--chart-2)';
      document.body.append(probeColor);
      return [getComputedStyle(document.querySelector('#own [data-slot="gauge-indicator"] path')!).stroke, getComputedStyle(probeColor).color];
    });
    expect(own).toBe(chart);
  });
});
