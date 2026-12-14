// The items of a questionnaire in `t0QuestionnaireItems`, with the real `motion-swap` and
// `motion-morph`: the height follows the item on show, one item fades out as the next comes in from
// the side of the move, and focus arrives in an item that is still fading in. jsdom has none of it.
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';
import type { App } from './pages/questionnaire';

declare const app: App;

const source = () => buildPage('questionnaire', ['questionnaire', 'button'].map((name) => `projects/registry/styles/ui-sdk-nova/ui/${name}/${name}.ts`));
const sorted = (values: readonly number[]) => [...values].sort((a, b) => a - b);

describeMotion('questionnaire items', source, ({ open }) => {
  it('moves the height to the new item, and back', async () => {
    const page = await open({ speed: 3 });
    const seen = await page.evaluate(async () => {
      const height = () => probe.box('items').height;
      await probe.wait(100);
      const grow = probe.rest(height);
      app.item.set('long');
      const taller = await grow;
      const item = probe.box('long').height;
      const shrink = probe.rest(height);
      app.item.set('short');
      return { taller, item, shorter: await shrink, last: probe.box('short').height };
    });
    expect(seen.taller.length).toBeGreaterThan(4);
    expect(seen.taller).toEqual(sorted(seen.taller));
    expect(seen.taller.at(-1)).toBeGreaterThan(seen.taller[0]! + 50);
    // The 4px on each side are the room for a focus ring.
    expect(seen.taller.at(-1)).toBeCloseTo(seen.item + 8, 0);
    expect(seen.shorter.length).toBeGreaterThan(4);
    expect(seen.shorter).toEqual(sorted(seen.shorter).reverse());
    expect(seen.shorter.at(-1)).toBeCloseTo(seen.last + 8, 0);
  });

  it.each([
    ['ltr', 1],
    ['rtl', -1],
  ] as const)('fades one item out, and then the other in from the side of the move: %s', async (dir, side) => {
    const page = await open({ dir, speed: 4 });
    const seen = await page.evaluate(async () => {
      const fade = (id: string) => Number(getComputedStyle(probe.at(id)).opacity);
      const shift = (id: string) => new DOMMatrix(getComputedStyle(probe.at(id).firstElementChild!).transform).m41;
      await probe.wait(100);
      const next = probe.rest(() => [fade('short'), fade('long'), shift('long'), shift('short')] as const);
      app.item.set('long');
      const forward = await next;
      const hidden = getComputedStyle(probe.at('short')).visibility;
      const previous = probe.rest(() => [fade('long'), fade('short'), shift('short'), shift('long')] as const);
      app.item.set('short');
      return { forward, hidden, back: await previous };
    });
    for (const [frames, from] of [[seen.forward, side], [seen.back, -side]] as const) {
      expect(frames.at(-1)!.slice(0, 3)).toEqual([0, 1, 0]);
      expect(frames.some(([out]) => out > 0 && out < 1)).toBe(true);
      expect(frames.some(([, into]) => into > 0 && into < 1)).toBe(true);
      // No frame draws two items that can both be read.
      expect(frames.filter(([out, into]) => Math.min(out, into) > 0.1)).toEqual([]);
      const way = frames.map(([, , x]) => x * from);
      expect(Math.max(...way)).toBeGreaterThan(2);
      // The room the clip leaves on each side, so no border of an answer is cut off.
      expect(Math.max(...way)).toBeLessThanOrEqual(4);
      expect(frames.every(([, , , x]) => x === 0)).toBe(true);
    }
    expect(seen.hidden).toBe('hidden');
  });

  it('starts at rest, with the room of one item and no shift of the page around it', async () => {
    const page = await open({ speed: 4 });
    const seen = await page.evaluate(() => {
      const [items, item, list] = ['items', 'short', 'choices'].map(probe.box);
      const form = probe.at('items').closest('form')!.getBoundingClientRect();
      return {
        running: document.getAnimations().length,
        opacity: getComputedStyle(probe.at('short')).opacity,
        wide: [item!.x - form.left, item!.width - form.width, list!.width - form.width],
        tall: items!.height - item!.height,
        hidden: ['long', 'text'].map((id) => [probe.at(id).hasAttribute('hidden'), getComputedStyle(probe.at(id)).visibility]),
      };
    });
    expect(seen).toEqual({ running: 0, opacity: '1', wide: [0, 0, 0], tall: 8, hidden: [[false, 'hidden'], [false, 'hidden']] });
  });

  it('shows the first item of a form that is added at once, at its height', async () => {
    const page = await open({ speed: 4 });
    const frames = await page.evaluate(async () => {
      // The item is inert until the questionnaire has counted its items. Something that reads the
      // layout before that, such as a part that measures itself, has the browser start a transition.
      const remove = Element.prototype.removeAttribute;
      Element.prototype.removeAttribute = function (name) {
        if (name === 'inert') void getComputedStyle(this).opacity;
        remove.call(this, name);
      };
      const frames = probe.rest(() => {
        const later = document.getElementById('later');
        return later && [Number(getComputedStyle(later.querySelector('fieldset')!).opacity), later.offsetHeight];
      });
      app.later.set(true);
      return (await frames).filter((frame) => frame !== null);
    });
    expect(frames).toHaveLength(1);
    expect(frames[0]![0]).toBe(1);
  });

  it('does not slide what the app adds to the item on show later', async () => {
    const page = await open({ speed: 4 });
    const seen = await page.evaluate(async () => {
      app.item.set('long');
      await probe.drawn();
      const moving = probe.at('items').dataset['direction'];
      for (let at = 0; at < 100 && probe.at('items').dataset['direction']; at++) await probe.wait(50);
      const direction = [moving, probe.at('items').dataset['direction'] ?? null];
      const places = probe.rest(() => {
        const more = document.getElementById('more');
        return more ? [more.getAnimations().length, new DOMMatrix(getComputedStyle(more).transform).m41] : null;
      });
      app.more.set(true);
      return { direction, places: (await places).filter((place) => place !== null) };
    });
    expect(seen).toEqual({ direction: ['next', null], places: [[0, 0]] });
  });

  it('draws the whole focus ring of an answer at the edge', async () => {
    const page = await open();
    const room = await page.evaluate(() => {
      const [items, choice] = [probe.at('items').getBoundingClientRect(), probe.at('first').getBoundingClientRect()];
      return [choice.left - items.left, items.right - choice.right];
    });
    for (const side of room) expect(side).toBeGreaterThanOrEqual(3);
  });

  it('moves focus into the item that comes in, from the keyboard and with each button', async () => {
    const page = await open({ speed: 4 });
    const focused = (id: string) => page.waitForFunction((id) => document.activeElement?.id === id, id);
    await page.focus('#next');
    await page.keyboard.press('Enter');
    await focused('long');
    await page.evaluate(() => probe.wait(300));
    await focused('long');
    // Enter with no answer keeps the item, and puts focus on its first answer.
    await page.focus('#next');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => document.activeElement?.getAttribute('role') === 'radio' && probe.at('long').contains(document.activeElement));
    await page.focus('#previous');
    await page.keyboard.press('Enter');
    await focused('short');
  });

  it('keeps the items that are not shown out of the tab order and away from the pointer', async () => {
    const page = await open();
    const seen = await page.evaluate(async () => {
      await probe.wait(100);
      const stops = ['long', 'text'].flatMap((id) => [...probe.at(id).querySelectorAll<HTMLElement>('button, input')]);
      for (const stop of stops) stop.focus();
      const { x, y } = probe.box('first');
      return { tried: stops.length > 4, taken: stops.includes(document.activeElement as HTMLElement), under: probe.at('short').contains(document.elementFromPoint(x + 5, y + 5)) };
    });
    expect(seen).toEqual({ tried: true, taken: false, under: true });
  });

  it('follows the content of the item on show, such as an error', async () => {
    const page = await open({ speed: 3 });
    const seen = await page.evaluate(async () => {
      app.item.set('long');
      await probe.rest(() => probe.box('items').height);
      const heights = probe.rest(() => probe.box('items').height);
      probe.at('next').click();
      return heights;
    });
    expect(seen.length).toBeGreaterThan(4);
    expect(seen).toEqual(sorted(seen));
  });

  it.each(['reduced', 'system'] as const)('takes the new height and place at once and still fades: %s', async (motion) => {
    const page = await open({ ...(motion === 'system' ? { system: 'reduce' } : { motion }), speed: 4 });
    const seen = await page.evaluate(async () => {
      await probe.wait(100);
      const style = () => getComputedStyle(probe.at('long'));
      const heights = probe.rest(() => probe.box('items').height);
      // With the item that goes first, because the new one waits for it.
      const fades = probe.rest(() => [Number(getComputedStyle(probe.at('short')).opacity), Number(style().opacity)] as const);
      const places = probe.rest(() => new DOMMatrix(getComputedStyle(probe.at('long').firstElementChild!).transform).m41);
      app.item.set('long');
      return { heights: await heights, fades: await fades, places: await places };
    });
    expect(seen.heights).toHaveLength(2);
    expect(seen.fades.filter(([, into]) => into > 0 && into < 1).length).toBeGreaterThan(1);
    expect(seen.places).toEqual([0]);
  });

  it('changes at once at level none', async () => {
    const page = await open({ motion: 'none' });
    const seen = await page.evaluate(async () => {
      await probe.wait(100);
      const read = probe.rest(() => [probe.box('items').height, Number(getComputedStyle(probe.at('long')).opacity), new DOMMatrix(getComputedStyle(probe.at('long').firstElementChild!).transform).m41]);
      app.item.set('long');
      return read;
    });
    expect(seen).toHaveLength(2);
    expect(seen.map(([, opacity, x]) => [opacity, x])).toEqual([[0, 0], [1, 0]]);
  });
});
