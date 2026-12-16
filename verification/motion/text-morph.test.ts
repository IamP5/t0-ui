// `t0TextMorph` in a real browser: the letters that stay go to the place the browser gives them in the
// new text, the width goes with them, and at the end there is nothing but the text. jsdom has no
// layout and no `Element.animate`.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';
import type { App } from './pages/text-morph';

declare const app: App;
interface Letter {
  readonly text: string;
  /** From the left edge of the component. */
  readonly x: number;
  readonly opacity: number;
}
interface Read {
  letters(id?: string): Letter[];
  width(id?: string): number;
  /** Whether the plain text is on the screen, and how many letters are over it. */
  rests(id?: string): [plain: string, letters: number];
}
declare const read: Read;

const source = () => buildPage('text-morph', ['projects/registry/styles/ui-sdk-nova/ui/text-morph/text-morph.ts']);
const sorted = (values: readonly number[]) => [...values].sort((a, b) => a - b);

/** Puts `read` on the page. */
const install = (page: Page) =>
  page.evaluate(() => {
    const round = (value: number) => Math.round(value * 10) / 10;
    const host = (id: string) => probe.at(id).closest<HTMLElement>('[t0TextMorph]') ?? probe.at(id).querySelector<HTMLElement>('[t0TextMorph]')!;
    Object.assign(globalThis, {
      read: {
        letters: (id = 'label') => {
          const left = host(id).getBoundingClientRect().left;
          return [...host(id).querySelectorAll('[aria-hidden] > span')].map((letter) => ({
            text: letter.textContent.trim(),
            x: round(letter.getBoundingClientRect().left - left),
            opacity: round(Number(getComputedStyle(letter).opacity)),
          }));
        },
        width: (id = 'label') => round(host(id).getBoundingClientRect().width),
        rests: (id = 'label') => {
          const plain = host(id).querySelector('[aria-hidden]')!.previousElementSibling!;
          return [`${plain.textContent} ${getComputedStyle(plain).opacity}`, read.letters(id).length];
        },
      } satisfies Read,
    });
  });

/** Where the browser puts each letter of the text. */
const NATIVE = (id: string) => {
  const host = probe.at(id);
  const node = host.querySelector('[aria-hidden]')!.previousElementSibling!.firstChild as Text;
  return [...node.data].map((_, index) => {
    const range = document.createRange();
    range.setStart(node, index);
    range.setEnd(node, index + 1);
    return Math.round((range.getBoundingClientRect().left - host.getBoundingClientRect().left) * 10) / 10;
  });
};

describeMotion('text-morph', source, ({ engine, open: start }) => {
  const open = async (options?: Parameters<typeof start>[0]) => {
    const page = await start(options);
    await install(page);
    return page;
  };

  it('draws the first text as it is', async () => {
    const page = await open();
    expect(await page.evaluate(() => read.rests())).toEqual(['Publish 1', 0]);
  });

  it('keeps the letters of both texts, and brings the new ones in from the left to the right', async () => {
    const page = await open({ speed: 6 });
    const seen = await page.evaluate(async () => {
      const frames = probe.rest(() => ({ letters: read.letters(), width: read.width() }));
      app.text.set('Published');
      return { frames: await frames, rests: read.rests() };
    });
    const drawn = seen.frames.filter(({ letters }) => letters.length);
    expect(drawn.length).toBeGreaterThan(4);
    for (const { letters } of drawn) {
      expect(letters.map(({ text }) => text).join('')).toBe('Published');
      expect(letters.slice(0, 7).map(({ opacity }) => opacity)).toEqual(Array(7).fill(1));
      expect(letters.map(({ x }) => x)).toEqual(drawn[0]!.letters.map(({ x }) => x));
    }
    expect(drawn.some(({ letters }) => letters[7]!.opacity > letters[8]!.opacity)).toBe(true);
    expect(drawn.at(-1)!.letters.at(-1)!.opacity).toBe(1);
    const widths = seen.frames.map(({ width }) => width);
    expect(new Set(widths).size).toBeGreaterThan(4);
    expect(widths).toEqual(sorted(widths));
    expect(seen.rests).toEqual(['Published 1', 0]);
  });

  it.each(['ltr', 'rtl'] as const)('draws no new letter over what stands beside the text: %s', async (dir) => {
    const page = await open({ speed: 4, dir });
    for (const [from, to] of [['Star', 'Starred'], ['Draft', 'Published now']] as const) {
      const over = await page.evaluate(
        async ({ from, to, rtl }) => {
          app.text.set(from);
          await probe.rest(() => read.width());
          const frames = probe.rest(() =>
            ['label', 'beside'].map((id) => {
              const box = probe.at(id).getBoundingClientRect();
              const late = probe.at(id).getAnimations({ subtree: true }).filter(({ effect }) => {
                const [first, last] = (effect as KeyframeEffect).getKeyframes();
                return first!['opacity'] === '0' && last!['opacity'] === '1' && Number(getComputedStyle((effect as KeyframeEffect).target!).opacity) > 0.2;
              });
              const past = late.map(({ effect }) => {
                const range = document.createRange();
                const text = (effect as KeyframeEffect).target!.firstChild!;
                range.setStart(text, 1);
                range.setEnd(text, text.textContent!.length);
                const letter = range.getBoundingClientRect();
                return rtl ? box.left - letter.left : letter.right - box.right;
              });
              return Math.max(0, ...past);
            }),
          );
          app.text.set(to);
          return Math.max(...(await frames).flat());
        },
        { from, to, rtl: dir === 'rtl' },
      );
      expect(over, `${from}, ${to}`).toBeLessThan(1.5);
    }
  });

  it('keeps the line, and the letters that leave on it, when the text becomes empty', async () => {
    const page = await open({ speed: 6 });
    const seen = await page.evaluate(async () => {
      const height = () => probe.at('empty').getBoundingClientRect().height;
      const top = () => document.querySelector('#empty [aria-hidden] > span')?.getBoundingClientRect().top;
      const [before, text] = [height(), probe.at('empty').querySelector('[aria-hidden]')!.previousElementSibling!.getBoundingClientRect().top];
      const frames = probe.rest(() => [height(), top(), read.letters('empty')[0]?.opacity]);
      app.gone.set('');
      return { before, text, frames: await frames };
    });
    const tops = seen.frames.flatMap(([, top]) => (top === undefined ? [] : [top]));
    expect(tops.length).toBeGreaterThan(2);
    for (const top of tops) expect(Math.abs(top! - seen.text)).toBeLessThan(0.6);
    expect(new Set(seen.frames.map(([height]) => height))).toEqual(new Set([seen.before]));
  });

  it('has the underline of the text around it, or its own, at rest and while it changes', async () => {
    const page = await open({ speed: 20 });
    /** The share of the width of each text that has ink under the letters. */
    const lines = async () => {
      const all: number[] = [];
      for (const line of await page.locator('.line').all()) {
        const { width } = (await line.locator('button').boundingBox())!;
        const picture = (await line.screenshot()).toString('base64');
        all.push(
          await page.evaluate(async ({ picture, width }) => {
            const image = await createImageBitmap(await (await fetch(`data:image/png;base64,${picture}`)).blob());
            const context = new OffscreenCanvas(image.width, image.height).getContext('2d')!;
            context.drawImage(image, 0, 0);
            const { data } = context.getImageData(0, 0, Math.round(width), image.height);
            const rows = Array.from({ length: image.height }, (_, y) => Array.from({ length: Math.round(width) }, (_, x) => data[(y * Math.round(width) + x) * 4]! < 100).filter(Boolean).length);
            return Math.max(...rows) / width;
          }, { picture, width }),
        );
      }
      return all;
    };
    for (const share of await lines()) expect(share).toBeGreaterThan(0.8);
    await page.evaluate(async () => {
      app.under.set('Publis');
      await probe.drawn();
      await probe.drawn();
    });
    expect(await page.evaluate(() => read.letters('under').length)).toBeGreaterThan(5);
    for (const share of (await lines()).slice(1)) expect(share).toBeGreaterThan(0.7);
  });

  it('fades the old letters out where they are', async () => {
    const page = await open({ speed: 6 });
    const seen = await page.evaluate(async () => {
      app.text.set('Publishing');
      await probe.rest(() => read.width());
      const frames = probe.rest(() => read.letters().filter(({ opacity }) => opacity < 1));
      app.text.set('Publish');
      return { frames: await frames, rests: read.rests() };
    });
    const fading = seen.frames.filter((letters) => letters.length && letters[0]!.opacity > 0);
    expect(fading.length).toBeGreaterThan(2);
    for (const letters of fading) {
      expect(letters.map(({ text }) => text).join('')).toBe('ing');
      expect(letters.map(({ x }) => x)).toEqual(fading[0]!.map(({ x }) => x));
    }
    expect(seen.rests).toEqual(['Publish 1', 0]);
  });

  it.each(['default', 'expressive'] as const)('moves the letters that stay with the width, also when frames are late: %s', async (motion) => {
    const page = await open({ speed: 6, motion });
    const seen = await page.evaluate(async () => {
      app.text.set('Not saved');
      await probe.rest(() => read.width());
      probe.late(100);
      const frames = probe.rest(() => {
        const last = read.letters().filter(({ text }) => text === 'd').at(-1);
        return last && { x: last.x, room: read.width() - last.x };
      });
      app.text.set('Saved');
      while (!probe.at('label').getAnimations({ subtree: true }).some(({ id, startTime }) => id === 't0-auto-size' && startTime !== null)) await probe.frame();
      const clocks = probe
        .at('label')
        .getAnimations({ subtree: true })
        .filter(({ id, effect }) => id === 't0-auto-size' || 'translate' in (effect as KeyframeEffect).getKeyframes()[0]!)
        .map(({ startTime, effect }) => [startTime, effect!.getTiming().duration, (effect as KeyframeEffect).getTiming().easing]);
      return { clocks, frames: (await frames).filter((frame) => !!frame) };
    });
    // The four letters of "aved" and the width.
    expect(seen.clocks).toHaveLength(5);
    for (const [start, ...timing] of seen.clocks) {
      expect(timing).toEqual(seen.clocks[0]!.slice(1));
      expect(Math.abs(Number(start) - Number(seen.clocks[0]![0]))).toBeLessThan(10);
    }
    const places = seen.frames.map(({ x }) => x);
    expect(places.length).toBeGreaterThan(4);
    expect(places).toEqual(sorted(places).reverse());
    // The last letter stays at the end of the room all the way. In a late frame WebKit gives a script
    // the `translate` of now and the width of the start of the frame, so there the clocks have to do.
    const rooms = sorted(seen.frames.map(({ room }) => room));
    if (engine === 'chromium') expect(rooms.at(-1)! - rooms[0]!).toBeLessThanOrEqual(1);
  });

  it('pairs letters in their order, so none of them cross', async () => {
    const page = await open({ speed: 3 });
    const seen = await page.evaluate(async () => {
      app.text.set('Connect');
      await probe.rest(() => read.width());
      // The letters of the old text come first.
      const frames = probe.rest(() => read.letters().slice(0, 7));
      app.text.set('Disconnect');
      return frames;
    });
    const drawn = seen.filter((letters) => letters.length);
    expect(drawn.at(-1)!.map(({ text, opacity }) => `${text}${opacity}`)).toEqual(['C0', 'o1', 'n1', 'n1', 'e1', 'c1', 't1']);
    for (const letters of drawn) {
      const places = letters.slice(1).map(({ x }) => x);
      expect(places).toEqual(sorted(places));
    }
  });

  // A letter that moves is drawn at its box plus a `translate` that goes to 0. The spring of the morph is
  // at 0.9949 at 99.67% of its time and at 1 only at the end, so in the last frame a letter that moves
  // 46px is still 0.23 to 0.26px short. That is the timing of the motion, and rounding it to 0.1px with
  // the place took it past 0.3px on Linux. So the place a letter ends at is its box without the
  // `translate`, which is the place of the plain text to the 1/64px of a layout unit, and what is left of
  // the `translate` in the last frame is the step, less than half a pixel.
  it('ends each letter where the text has it, with no step at the end', async () => {
    const page = await open({ speed: 3 });
    for (const [from, to] of [['Unpaid', 'Paid today'], ['AVATAR', 'To AVA'], ['Draft', 'Drafted']] as const) {
      const { seen, native } = await page.evaluate(
        async ({ from, to }) => {
          const host = probe.at('label');
          app.text.set(from);
          await probe.rest(() => read.width());
          const frames = probe.rest(() =>
            [...host.querySelectorAll<HTMLElement>('[aria-hidden] > span')]
              // As `read` has them: a letter that fades in is there at 0.95.
              .filter((letter) => Math.round(Number(getComputedStyle(letter).opacity) * 10) === 10)
              .map((letter) => {
                const left = letter.getBoundingClientRect().left - host.getBoundingClientRect().left;
                const translate = parseFloat(getComputedStyle(letter).translate) || 0;
                return { at: left - translate, translate };
              }),
          );
          app.text.set(to);
          const seen = (await frames).filter((letters) => letters.length).at(-1)!;
          const node = host.querySelector('[aria-hidden]')!.previousElementSibling!.firstChild as Text;
          const range = document.createRange();
          const native = [...node.data].map((_, index) => {
            range.setStart(node, index);
            range.setEnd(node, index + 1);
            return range.getBoundingClientRect().left - host.getBoundingClientRect().left;
          });
          return { seen, native };
        },
        { from, to },
      );
      const places = [...to].flatMap((letter, index) => (letter === ' ' ? [] : [native[index]!]));
      const drawn = [...seen].sort((a, b) => a.at - b.at);
      expect(drawn).toHaveLength(places.length);
      drawn.forEach(({ at, translate }, index) => {
        expect(Math.abs(at - places[index]!), `${to}, letter ${index}`).toBeLessThan(0.02);
        expect(Math.abs(translate), `${to}, letter ${index}, last frame`).toBeLessThan(0.5);
      });
    }
  });

  it('turns back in the middle from where it is, and draws each letter once', async () => {
    const page = await open({ speed: 6 });
    const seen = await page.evaluate(async () => {
      app.text.set('Not saved');
      await probe.rest(() => read.width());
      const last = () => read.letters().filter(({ text }) => text === 'd').at(-1);
      const start = read.width();
      app.text.set('Saved');
      while (!last() || read.width() > start - 15) await probe.drawn();
      const reached = { x: last()!.x, width: read.width() };
      const back = probe.rest(() => ({ x: last()?.x, width: read.width(), letters: read.letters().length }));
      app.text.set('Not saved');
      // The first is from before the turn.
      return { reached, back: (await back).slice(2), start, rests: read.rests() };
    });
    const places = seen.back.flatMap(({ x }) => (x === undefined ? [] : [x]));
    expect(Math.abs(places[0]! - seen.reached.x)).toBeLessThan(12);
    expect(places).toEqual(sorted(places));
    expect(seen.back.map(({ width }) => width)).toEqual(sorted(seen.back.map(({ width }) => width)));
    expect(seen.back.at(-1)!.width).toBe(seen.start);
    // "Notsaved" and the S that goes.
    expect(Math.max(...seen.back.map(({ letters }) => letters))).toBe(9);
    expect(seen.rests).toEqual(['Not saved 1', 0]);
  });

  it('comes to rest on the last text when changes come faster than a motion ends', async () => {
    const page = await open();
    const seen = await page.evaluate(async () => {
      let most = 0;
      for (let turn = 0; turn < 24; turn++) {
        app.text.set(['Follow', 'Following', 'Unfollow'][turn % 3]!);
        for (const count of await probe.record(() => read.letters().length, 40)) most = Math.max(most, count);
      }
      await probe.rest(() => read.width());
      return { most, rests: read.rests(), drawn: probe.at('inline').getBoundingClientRect().width, native: probe.at('word').getBoundingClientRect().width };
    });
    expect(seen.most).toBeLessThan(30);
    expect(seen.rests).toEqual(['Unfollow 1', 0]);
    expect(Math.abs(seen.drawn - seen.native)).toBeLessThan(0.1);
  });

  it('places its letters right while a press makes the button smaller', async () => {
    const page = await open({ speed: 3 });
    const seen = await page.evaluate(async () => {
      probe.at('label').style.scale = '0.5';
      const widest = probe.rest(() => read.letters().map(({ x }) => x));
      app.text.set('Published');
      return (await widest).filter((letters) => letters.length).at(-1)!;
    });
    const native = await page.evaluate(NATIVE, 'label');
    seen.forEach((x, index) => expect(Math.abs(x - native[index]!)).toBeLessThan(0.3));
  });

  it('keeps the letters that stay in place from right to left', async () => {
    const page = await open({ speed: 6, dir: 'rtl' });
    const seen = await page.evaluate(async () => {
      const right = () => Math.round(probe.at('label').getBoundingClientRect().right);
      const frames = probe.rest(() => {
        const box = probe.at('label').getBoundingClientRect();
        const last = [...probe.at('label').querySelectorAll('[aria-hidden] > span')].find(({ textContent }) => textContent.trim() === 'h');
        return last ? [right(), Math.round((box.right - last.getBoundingClientRect().right) * 10) / 10] : [right()];
      });
      app.text.set('Published');
      return { frames: await frames, rests: read.rests() };
    });
    const moves = seen.frames.flatMap(([, x]) => (x === undefined ? [] : [x]));
    // English in a page from right to left: the text ends at the right edge, so the "h" goes left.
    expect(moves[0]!).toBeLessThan(3);
    expect(moves.at(-1)!).toBeGreaterThan(20);
    expect(moves).toEqual(sorted(moves));
    expect(new Set(seen.frames.map(([edge]) => edge)).size).toBe(1);
    expect(seen.rests).toEqual(['Published 1', 0]);
  });

  it('keeps its middle in centered text', async () => {
    const page = await open({ speed: 6 });
    const middles = await page.evaluate(async () => {
      const host = probe.at('centered').firstElementChild!;
      const frames = probe.rest(() => {
        const { left, right } = host.getBoundingClientRect();
        return [Math.round((left + right) / 2), Math.round(right - left)];
      });
      app.text.set('Published');
      return frames;
    });
    expect(middles.length).toBeGreaterThan(4);
    expect(new Set(middles.map(([middle]) => middle)).size).toBeLessThanOrEqual(2);
  });

  it.each(['reduced', 'system'] as const)('puts letters and width in place at once and still fades: %s', async (motion) => {
    const page = await open({ ...(motion === 'system' ? { system: 'reduce' } : { motion }), speed: 6 });
    const seen = await page.evaluate(async () => {
      app.text.set('Not saved');
      await probe.rest(() => [read.width(), read.rests()]);
      const before = { width: read.width() };
      const frames = probe.rest(() => ({ width: read.width(), letters: read.letters() }));
      app.text.set('Saved');
      return { before, frames: await frames, blurred: read.rests() };
    });
    const drawn = seen.frames.filter(({ letters }) => letters.length);
    expect(new Set(seen.frames.map(({ width }) => width)).size).toBe(2);
    const last = drawn.map(({ letters }) => letters.find(({ text }) => text === 'd')!.x);
    expect(new Set(last).size).toBe(1);
    expect(drawn.some(({ letters }) => letters.some(({ text, opacity }) => text === 'S' && opacity > 0 && opacity < 1))).toBe(true);
    expect(seen.blurred).toEqual(['Saved 1', 0]);
  });

  it('changes at once at level none', async () => {
    const page = await open({ motion: 'none' });
    const seen = await page.evaluate(async () => {
      const all = probe.rest(() => [...read.rests(), read.width()]);
      app.text.set('Published');
      return all;
    });
    expect(seen).toHaveLength(2);
    expect(seen[1]!.slice(0, 2)).toEqual(['Published 1', 0]);
  });

  it('draws each letter of a text where the browser has it, and keeps words whole whose letters join', async () => {
    const page = await open({ speed: 6 });
    const seen = await page.evaluate(async () => {
      app.drawn.set(true);
      await probe.drawn();
      return [...document.querySelectorAll<HTMLElement>('.native')].map((line) => {
        const layer = line.querySelector('[aria-hidden]')!;
        const node = layer.previousElementSibling!.firstChild as Text;
        let from = 0;
        let off = 0;
        for (const letter of layer.children) {
          const text = letter.textContent.trim();
          from = node.data.indexOf(text, from);
          const range = document.createRange();
          range.setStart(node, from);
          range.setEnd(node, (from += text.length));
          const [a, b] = [range.getBoundingClientRect(), document.createRange()];
          b.setStart(letter.firstChild!, 1);
          b.setEnd(letter.firstChild!, letter.textContent.length);
          const box = b.getBoundingClientRect();
          off = Math.max(off, Math.abs(a.left - box.left), Math.abs(a.bottom - box.bottom));
        }
        return { text: node.data, count: layer.childElementCount, off };
      });
    });
    const counts = Object.fromEntries(seen.map(({ text, count }) => [text, count]));
    expect(counts).toMatchObject({ 'AVATAR To Yes': 11, 'in progress': 2, 'Crème brûlée 👩‍👩‍👧 ok': 14, 'مرحبا بالعالم': 2, 'नमस्ते दुनिया': 2 });
    for (const { text, off } of seen) expect(off, text).toBeLessThan(1);
  });

  it('sits on the baseline of the text around it, and takes no more height', async () => {
    const page = await open();
    const seen = await page.evaluate(() => {
      const bottom = (element: Element) => {
        const range = document.createRange();
        range.selectNodeContents(element);
        return range.getBoundingClientRect().bottom;
      };
      const plain = probe.at('inline').querySelector('[aria-hidden]')!.previousElementSibling!;
      return { off: Math.abs(bottom(plain) - bottom(probe.at('word'))), height: probe.at('line').clientHeight };
    });
    expect(seen.off).toBeLessThan(0.6);
    expect(seen.height).toBe(24);
  });

  it('takes another duration from a class on the component', async () => {
    const page = await open();
    const durations = await page.evaluate(async () => {
      app.text.set('Not published');
      app.slow.set('Not published');
      await probe.drawn();
      const longest = (id: string) => Math.max(...probe.at(id).getAnimations({ subtree: true }).filter((animation) => JSON.stringify((animation.effect as KeyframeEffect).getKeyframes()).includes('translate') || animation.id === 't0-auto-size').map((animation) => Number(animation.effect!.getComputedTiming().duration)));
      return [longest('label'), longest('slow')];
    });
    expect(durations).toEqual([414, 450]);
  });

  it('gives a selection and a screen reader the new text once, also in the middle', async () => {
    const page = await open({ speed: 6 });
    const text = await page.evaluate(async () => {
      app.text.set('Published');
      await probe.drawn();
      getSelection()!.selectAllChildren(probe.at('label'));
      return getSelection()!.toString().trim();
    });
    expect(text).toBe('Published');
    expect(await page.locator('#label').ariaSnapshot()).toBe('- text: Published');
  });
});
