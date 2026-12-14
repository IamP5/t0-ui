// The reactions with the real `motion-pop` and the rolling count: the emoji of a reaction that is
// given pops in its place, a count that gets a digit makes room for it with no jump, and nothing
// moves when the page opens. jsdom has no layout and no animation. The last test presses through the
// demo of the docs that adds a reaction.
import { expect, it } from 'vitest';

import { watch } from './hand';
import { buildPage, describeMotion } from './harness';
import type { App } from './pages/reactions';

declare const app: App;

const source = () => buildPage('reactions', ['projects/registry/styles/ui-sdk-nova/ui']);
const sorted = (values: readonly number[]) => [...values].sort((a, b) => a - b);
const emoji = () => {
  const { x, y, width, height } = probe.box('emoji');
  return { width, x: x + width / 2, y: y + height / 2 };
};

describeMotion('reactions', source, ({ open }) => {
  it('pops the emoji in its place when the reaction is given, and not when it is taken back', async () => {
    const page = await open({ speed: 6 });
    await page.focus('#nine');
    const given = await watch(page, emoji, () => page.keyboard.press('Enter'));
    const back = await watch(page, emoji, () => page.keyboard.press('Enter'));
    const { width, x, y } = given.at(-1)!;
    expect(Math.min(...given.map((one) => one.width))).toBeLessThan(width * 0.9);
    expect(given.filter((one) => one.width > width * 0.82 && one.width < width * 0.98).length).toBeGreaterThan(2);
    // It grows from its middle. The button around it gets smaller for the press, which moves it by a pixel.
    for (const one of given) expect([Math.abs(one.x - x) < 1.5, Math.abs(one.y - y) < 1.5]).toEqual([true, true]);
    expect(Math.min(...back.map((one) => one.width))).toBeGreaterThan(width * 0.9);
  });

  it('makes room for a new digit with no jump, and the next reaction moves with it', async () => {
    const page = await open({ speed: 6 });
    const seen = await page.evaluate(async () => {
      const read = () => [probe.box('nine').width, probe.box('after').x - probe.box('nine').x - probe.box('nine').width] as const;
      await probe.wait(100);
      const wider = probe.rest(read);
      app.mine.set(['nine']);
      const grown = await wider;
      const narrower = probe.rest(read);
      app.mine.set([]);
      return { grown, shrunk: await narrower };
    });
    const widths = seen.grown.map(([width]) => width);
    expect(widths.length).toBeGreaterThan(4);
    expect(widths).toEqual(sorted(widths));
    expect(widths.at(-1)! - widths[0]!).toBeGreaterThan(4);
    const back = seen.shrunk.map(([width]) => width);
    expect(back).toEqual(sorted(back).reverse());
    expect(back.at(-1)).toBeCloseTo(widths[0]!);
    for (const [, gap] of [...seen.grown, ...seen.shrunk]) expect(Math.abs(gap - 6)).toBeLessThan(0.3);
  });

  it('does not pop what is given when the page opens', async () => {
    const page = await open();
    const seen = await page.evaluate(async () => {
      await probe.wait(300);
      return [...document.querySelectorAll('[t0Reactions] *')].filter((element) => element.getAnimations().length || element.classList.contains('motion-pop')).length;
    });
    expect(seen).toBe(0);
  });

  it('does not pop again when a reaction that was given is hidden and shown', async () => {
    const page = await open();
    await page.focus('#nine');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => probe.at('nine').getAttribute('aria-pressed') === 'true' && !document.querySelector('.motion-pop'));
    const again = await page.evaluate(async () => {
      const group = document.querySelector<HTMLElement>('[t0Reactions]')!;
      group.hidden = true;
      await probe.drawn();
      const width = probe.rest(() => probe.box('emoji').width);
      group.hidden = false;
      await width;
      return probe.at('emoji').parentElement!.getAnimations().length;
    });
    expect(again).toBe(0);
  });

  it('changes at once at level none', async () => {
    const page = await open({ motion: 'none' });
    const seen = await page.evaluate(async () => {
      await probe.wait(100);
      const read = probe.rest(() => [probe.box('nine').width, probe.box('emoji').width]);
      app.mine.set(['nine']);
      return read;
    });
    expect(seen).toHaveLength(2);
    expect(seen[0]![1]).toBe(seen[1]![1]);
  });

  it.each(['reduced', 'system'] as const)('moves nothing under reduced motion: %s', async (how) => {
    const page = await open(how === 'system' ? { system: 'reduce', speed: 6 } : { motion: 'reduced', speed: 6 });
    const seen = await page.evaluate(async () => {
      await probe.wait(100);
      const read = probe.rest(() => [probe.box('nine').width, probe.box('emoji').width]);
      app.mine.set(['nine']);
      return read;
    });
    expect(new Set(seen.map(([width]) => width)).size).toBe(2);
    expect(new Set(seen.map(([, width]) => width)).size).toBe(1);
  });

  it('adds a reaction from the picker, and gives focus to the next one when the last person takes it back', async () => {
    const page = await open();
    const names = () => [...probe.at('picker').querySelectorAll('[t0Reaction] [role=img]')].map((image) => image.getAttribute('aria-label'));
    expect(await page.evaluate(names)).toEqual(['Thumbs up', 'Party']);
    await page.getByRole('button', { name: 'Add a reaction' }).focus();
    await page.keyboard.press('Enter');
    await page.getByRole('button', { name: 'Heart', exact: true }).last().focus();
    await page.keyboard.press('Enter');
    const heart = page.locator('#picker').getByRole('button', { name: 'Heart 1' });
    await heart.waitFor();
    expect(await heart.getAttribute('aria-pressed')).toBe('true');
    expect(await page.evaluate(names)).toEqual(['Thumbs up', 'Heart', 'Party']);
    await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Add a reaction');
    await heart.focus();
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => !!document.activeElement?.matches('[t0Reaction]:has([aria-label=Party])'));
    await page.waitForFunction(() => probe.at('picker').querySelectorAll('[t0Reaction]').length === 2);
    expect(await page.evaluate(names)).toEqual(['Thumbs up', 'Party']);
  });
});
