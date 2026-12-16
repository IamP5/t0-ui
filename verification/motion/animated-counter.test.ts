// The animated counter with the real `motion-roll`, `motion-morph` and `@starting-style`: each wheel
// ends with its digit in its window, rolls the short way round 9, and keeps its place in the number
// while digits come and go. jsdom has no layout and no transition.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';
import type { App } from './pages/animated-counter';

declare const app: App;
interface Read {
  /** The text on the screen, from left to right. */
  shown(id?: string): string;
  /** How far each wheel is, in rows, from left to right. */
  rows(id?: string): number[];
  width(): number;
}
declare const read: Read;

const source = () => buildPage('animated-counter', ['projects/registry/styles/ui-sdk-nova/ui/animated-counter/animated-counter.ts']);
const sorted = (values: readonly number[]) => [...values].sort((a, b) => a - b);
const steps = (seen: readonly (readonly number[])[], wheel: number) => seen.map((rows) => rows[wheel]!);

/** Puts `read` on the page. */
const install = (page: Page) =>
  page.evaluate(() => {
    const pieces = (id: string) => [...probe.at(id).querySelectorAll<HTMLElement>('[t0Presence], .motion-fade')];
    const wheel = (piece: HTMLElement) => piece.querySelector<HTMLElement>('.motion-roll');
    Object.assign(globalThis, {
      read: {
        shown: (id = 'counter') =>
          pieces(id)
            .map((piece) => {
              const roll = wheel(piece);
              if (!roll) return piece.textContent;
              // The middle of each written row that lies in the middle of the window.
              const window = roll.parentElement!.getBoundingClientRect();
              const middle = window.top + window.height / 2;
              const text = roll.firstElementChild!.firstChild as Text;
              const range = document.createRange();
              return [...text.data]
                .filter((char, index) => {
                  if (char === '\n') return false;
                  range.setStart(text, index);
                  range.setEnd(text, index + 1);
                  const box = range.getBoundingClientRect();
                  return Math.abs((box.top + box.bottom) / 2 - middle) < window.height / 4;
                })
                .join('');
            })
            .join(''),
        rows: (id = 'counter') =>
          pieces(id).flatMap((piece) => {
            const roll = wheel(piece);
            if (!roll) return [];
            const window = roll.parentElement!.getBoundingClientRect();
            return [Math.round(((window.top - roll.getBoundingClientRect().top) / window.height) * 100) / 100];
          }),
        width: () => probe.box('counter').width,
      } satisfies Read,
    });
  });

describeMotion('animated counter', source, ({ open: start }) => {
  const open = async (options?: Parameters<typeof start>[0]) => {
    const page = await start(options);
    await install(page);
    return page;
  };

  it('draws the first value with no roll', async () => {
    const page = await open({ speed: 4 });
    expect(await page.evaluate(() => [read.shown(), ...read.rows()])).toEqual(['1,239', 1, 2, 3, 9]);
  });

  it('rolls up from 9 on to 0, and ends on the row', async () => {
    const page = await open({ speed: 6 });
    const seen = await page.evaluate(async () => {
      const rows = probe.rest(() => read.rows());
      app.value.set(1240);
      return { rows: await rows, shown: read.shown() };
    });
    expect(seen.shown).toBe('1,240');
    expect(seen.rows[0]).toEqual([1, 2, 3, 9]);
    expect(seen.rows.at(-1)).toEqual([1, 2, 4, 10]);
    expect(steps(seen.rows, 3)).toEqual(sorted(steps(seen.rows, 3)));
    expect(seen.rows.length).toBeGreaterThan(4);
  });

  it('rolls down when the number shrinks', async () => {
    const page = await open({ speed: 3 });
    const seen = await page.evaluate(async () => {
      const rows = probe.rest(() => read.rows());
      app.value.set(1190);
      return { rows: await rows, shown: read.shown() };
    });
    expect(seen.shown).toBe('1,190');
    expect(seen.rows.at(-1)).toEqual([1, 1, -1, 0]);
    expect(steps(seen.rows, 3)).toEqual(sorted(steps(seen.rows, 3)).reverse());
  });

  it('never shows an empty window, also when changes come faster than a roll ends', async () => {
    const page = await open();
    const seen = await page.evaluate(async () => {
      const lengths = new Set<number>();
      for (let change = 0; change < 12; change++) {
        app.value.set(1239 + (change + 1) * 777);
        for (const window of await probe.record(() => read.rows().length, 60)) lengths.add(window);
        const lost = [...probe.at('counter').querySelectorAll('.motion-roll')].filter((roll) => {
          const [text, window] = [roll.firstElementChild!.getBoundingClientRect(), roll.parentElement!.getBoundingClientRect()];
          return text.top > window.top + 1 || text.bottom < window.bottom - 1;
        });
        if (lost.length) return `${lost.length} empty after change ${change}`;
      }
      await probe.rest(() => read.rows());
      return read.shown();
    });
    expect(seen).toBe('10,563');
  });

  it('turns back in the middle from where it is', async () => {
    const page = await open({ speed: 4 });
    const seen = await page.evaluate(async () => {
      const last = () => read.rows()[3]!;
      app.value.set(1247);
      while (last() < 11) await probe.drawn();
      const reached = last();
      const back = probe.rest(last);
      app.value.set(1239);
      return { reached, back: await back };
    });
    expect(Math.max(...seen.back)).toBeLessThan(seen.reached + 3);
    expect(seen.back.at(-1)).toBe(9);
  });

  it('opens the room of new digits as they fade in, and keeps the others in place at the end', async () => {
    const page = await open({ speed: 6 });
    const seen = await page.evaluate(async () => {
      app.value.set(999);
      await probe.rest(() => [read.width(), read.shown()]);
      const right = () => probe.box('counter').x + read.width() - [...probe.at('counter').querySelectorAll('.motion-roll')].at(-1)!.previousElementSibling!.getBoundingClientRect().right;
      const before = read.shown();
      const all = probe.rest(() => [read.width(), Math.abs(Math.round(right()))]);
      app.value.set(1000);
      const grow = await all;
      const full = read.width();
      const back = probe.rest(read.width);
      app.value.set(999);
      return { before, grow, shrink: await back, full, pieces: probe.at('counter').querySelectorAll('.motion-fade').length };
    });
    const widths = seen.grow.map(([width]) => width!);
    expect(seen.before).toBe('999');
    expect(widths.length).toBeGreaterThan(4);
    expect(widths).toEqual(sorted(widths));
    expect(seen.grow.every(([, right]) => right === 0)).toBe(true);
    expect(seen.shrink).toEqual(sorted(seen.shrink).reverse());
    expect(seen.shrink.at(-1)).toBeCloseTo(widths[0]!);
    expect(seen.pieces).toBe(3);
  });

  it('does not pass its width or its row at expressive', async () => {
    const page = await open({ motion: 'expressive', speed: 3 });
    const seen = await page.evaluate(async () => {
      const all = probe.rest(() => [read.width(), read.rows().at(-1)!]);
      app.value.set(123_456);
      return all;
    });
    for (const index of [0, 1]) {
      const values = seen.map((entry) => entry[index]!);
      expect(values).toEqual(sorted(values));
    }
  });

  it('cross-fades a sign', async () => {
    const page = await open({ speed: 6 });
    const seen = await page.evaluate(async () => {
      app.format.set({ signDisplay: 'always' });
      await probe.rest(() => read.width());
      const signs = probe.rest(() =>
        [...probe.at('counter').querySelectorAll('.motion-fade')].filter((piece) => /^[+-]$/.test(piece.textContent.trim())).map((piece) => `${piece.textContent.trim()}${getComputedStyle(piece).opacity}`),
      );
      app.value.set(-1239);
      return signs;
    });
    expect([seen[0], seen.at(-1)]).toEqual([['+1'], ['-1']]);
    expect(seen.some((signs) => signs.length === 2 && signs.every((sign) => Number(sign.slice(1)) < 1))).toBe(true);
  });

  it('rolls every digit up from 0 each time start turns on, and settles them in order', async () => {
    const page = await open({ speed: 4 });
    const seen = await page.evaluate(async () => {
      app.value.set(5555);
      await probe.rest(() => read.rows());
      const roll = async () => {
        app.start.set(false);
        await probe.drawn();
        const held = read.shown();
        const rows = probe.rest(() => read.rows());
        app.start.set(true);
        return { held, rows: await rows };
      };
      return [await roll(), await roll()];
    });
    for (const { held, rows } of seen) {
      expect(held).toBe('5,555');
      const rolling = rows.slice(1);
      expect(rolling[0]!.every((row) => row < 2)).toBe(true);
      expect(rolling.at(-1)).toEqual([5, 5, 5, 5]);
      expect(rolling.every((row) => row.every((value, index) => !index || value <= row[index - 1]! + 0.02))).toBe(true);
      expect(rolling.some((row) => row[0]! > row[3]! + 0.5)).toBe(true);
    }
  });

  it('rolls from 0 when it scrolls into view, and shows the value until then', async () => {
    const page = await open({ speed: 4 });
    const seen = await page.evaluate(async () => {
      const before = read.shown('below');
      const rows = probe.rest(() => read.rows('below'));
      probe.at('below').scrollIntoView();
      return { before, rows: await rows, after: read.shown('below') };
    });
    expect([seen.before, seen.after]).toEqual(['3,579', '3,579']);
    expect(seen.rows.some((rows) => rows.every((row) => row < 2))).toBe(true);
    expect(seen.rows.at(-1)).toEqual([3, 5, 7, 9]);
  });

  it.each(['reduced', 'system'] as const)('puts digits and widths in place at once and still fades: %s', async (motion) => {
    const page = await open({ ...(motion === 'system' ? { system: 'reduce' } : { motion }), speed: 6 });
    const seen = await page.evaluate(async () => {
      const opacity = () => Number(getComputedStyle(probe.at('counter').querySelector('.motion-fade')!).opacity);
      const rows = probe.rest(() => read.rows().at(-1)!);
      const widths = probe.rest(read.width);
      const fades = probe.rest(opacity);
      app.value.set(51_244);
      const grown = { rows: await rows, widths: await widths, fades: await fades };
      app.start.set(false);
      await probe.drawn();
      const again = probe.rest(() => read.rows());
      app.start.set(true);
      return { ...grown, again: (await again).length };
    });
    expect([seen.rows, seen.widths.length, seen.again]).toEqual([[9, 14], 2, 2]);
    expect(seen.fades.length).toBeGreaterThan(3);
  });

  it('changes at once at level none', async () => {
    const page = await open({ motion: 'none' });
    const seen = await page.evaluate(async () => {
      const all = probe.rest(() => [read.shown(), read.width(), probe.at('counter').querySelectorAll('.motion-fade').length]);
      app.value.set(999);
      return all;
    });
    expect(seen).toHaveLength(2);
    expect([seen[1]![0], seen[1]![2]]).toEqual(['999', 3]);
  });

  it.each(['ltr', 'rtl'] as const)('orders digits, signs and currencies as the browser orders the text: %s', async (dir) => {
    const page = await open({ dir });
    const pairs = await page.evaluate(() => {
      /** The characters as a reader sees them, from left to right. */
      const order = (root: Element) => {
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        const seen: [number, string][] = [];
        const range = document.createRange();
        for (let node = walker.nextNode() as Text | null; node; node = walker.nextNode() as Text | null) {
          if (node.parentElement!.classList.contains('invisible')) continue;
          for (let index = 0; index < node.length; index++) {
            const char = node.data[index]!;
            if (/[\s؜‎‏]/.test(char)) continue;
            range.setStart(node, index);
            range.setEnd(node, index + 1);
            const box = range.getBoundingClientRect();
            seen.push([box.left + box.width / 2, char]);
          }
        }
        return seen.sort(([a], [b]) => a - b).map(([, char]) => char).join('');
      };
      return [...document.querySelectorAll('.pair')].map((pair) => {
        const text = pair.lastElementChild!;
        // A number of a language from right to left stands in text from right to left.
        text.setAttribute('dir', /[؜‏؀-ٟٮ-ۯ]/.test(text.textContent) ? 'rtl' : 'ltr');
        (text as HTMLElement).style.display = 'inline-block';
        return [`${text.textContent}: ${order(pair.querySelector('[aria-hidden]')!)}`, `${text.textContent}: ${order(text)}`];
      });
    });
    expect(pairs.length).toBeGreaterThan(80);
    expect(pairs.map(([drawn]) => drawn)).toEqual(pairs.map(([, native]) => native));
  });

  it('sits on the baseline of the text around it, with its width', async () => {
    const page = await open();
    const seen = await page.evaluate(() => {
      const text = (element: Element) => {
        const range = document.createRange();
        range.selectNodeContents(element);
        return range.getBoundingClientRect();
      };
      const digits = [...probe.at('inline').querySelectorAll('.motion-roll > span')].map(text);
      const word = text(probe.at('word'));
      return { off: digits.map((box) => Math.abs(box.bottom - word.bottom)), height: probe.at('line').clientHeight, line: parseFloat(getComputedStyle(probe.at('line')).lineHeight) };
    });
    expect(seen.off).toHaveLength(4);
    for (const off of seen.off) expect(off).toBeLessThan(0.6);
    expect(seen.height).toBe(seen.line);
  });

  it('puts the digits on one line with each other and with the text beside them, at any size and at a part of a pixel', async () => {
    const page = await open({ motion: 'none' });
    // Each digit then shows another row of its wheel.
    await page.evaluate(async () => {
      app.value.set(4687);
      await probe.drawn();
      app.value.set(8888);
      await probe.drawn();
    });
    const lines = page.locator('#sizes p');
    const apart: number[] = [];
    for (const line of await lines.all()) {
      const [counter, text] = (await line.evaluate((line) => [...line.children].map((part) => {
        const [box, edge] = [part.getBoundingClientRect(), line.getBoundingClientRect().left];
        return { from: box.left - edge, digit: box.width / 4 };
      }))) as [{ from: number; digit: number }, { from: number; digit: number }];
      const picture = (await line.screenshot()).toString('base64');
      apart.push(
        await page.evaluate(
          async ({ picture, parts }) => {
            const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${picture}`)).blob());
            const context = new OffscreenCanvas(image.width, image.height).getContext('2d')!;
            context.drawImage(image, 0, 0);
            // The height of the middle of the ink of each digit.
            const middles = parts.flatMap(({ from, digit }) =>
              [0, 1, 2, 3].map((index) => {
                const { data, width } = context.getImageData(Math.round(from + index * digit), 0, Math.round(digit), image.height);
                let [ink, sum] = [0, 0];
                for (let at = 0; at < data.length; at += 4) {
                  const dark = 1 - data[at]! / 255;
                  ink += dark;
                  sum += dark * Math.floor(at / 4 / width);
                }
                return sum / ink;
              }),
            );
            return Math.round((Math.max(...middles) - Math.min(...middles)) * 100) / 100;
          },
          { picture, parts: [counter, text] },
        ),
      );
    }
    expect(Math.max(...apart), apart.join(' ')).toBeLessThan(0.3);
  });

  // An italic digit leans out of its own width. The picture says what is drawn of it, and no box does.
  // The mask of a wheel draws its digits with grey edges, where Linux gives text colored ones, and so 2%
  // more ink. The page draws both lines under a mask, so they are drawn alike. Without the room for the
  // lean, Liberation Sans Italic of Linux loses 1% of its ink and Helvetica Oblique of a Mac 9%.
  it('draws an italic number whole, as wide as its text', async () => {
    const page = await open();
    const lines = page.locator('#italic p');
    const ink = async (line: number) => {
      const picture = (await lines.nth(line).screenshot()).toString('base64');
      return page.evaluate(async (picture) => {
        const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${picture}`)).blob());
        const context = new OffscreenCanvas(image.width, image.height).getContext('2d')!;
        context.drawImage(image, 0, 0);
        const { data, width } = context.getImageData(0, 0, image.width, image.height);
        const dark: number[] = Array.from({ length: width }, () => 0);
        for (let at = 0; at < data.length; at += 4) dark[(at / 4) % width]! += 1 - data[at]! / 255;
        const drawn = dark.flatMap((sum, x) => (sum > 0.5 ? [x] : []));
        return { from: drawn[0]!, to: drawn.at(-1)!, all: dark.reduce((sum, value) => sum + value, 0) };
      }, picture);
    };
    const [counter, text] = [await ink(0), await ink(1)];
    expect(text.all).toBeGreaterThan(300);
    expect(Math.abs(counter.from - text.from)).toBeLessThanOrEqual(1);
    expect(Math.abs(counter.to - text.to)).toBeLessThanOrEqual(1);
    expect(counter.all / text.all).toBeGreaterThan(0.995);
  });

  it('takes another duration for the wheels from a class on the component', async () => {
    const page = await open();
    const [own, slow, slower] = await page.evaluate(() => {
      const time = (id: string) => getComputedStyle(probe.at(id).querySelector('.motion-roll')!).transitionDuration;
      return [time('counter'), time('slow'), getComputedStyle(document.documentElement).getPropertyValue('--motion-duration-slower').trim()];
    });
    expect(parseFloat(slow!) * 1000).toBe(parseFloat(slower!) * (slower!.endsWith('ms') ? 1 : 1000));
    expect(own).not.toBe(slow);
  });

  it('gives the formatted value to a selection, and no row of a wheel', async () => {
    const page = await open();
    await page.evaluate(async () => {
      app.value.set(1250);
      await probe.rest(() => read.rows());
    });
    expect(await page.evaluate(() => {
      getSelection()!.selectAllChildren(probe.at('counter').parentElement!);
      return getSelection()!.toString().trim();
    })).toBe('1,250');
  });
});
