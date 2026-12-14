// The button while its action runs, with the real `motion-swap`: the two labels trade places in one
// cell, so the width holds. And the press, which a trigger of a popup must not shrink under, because
// the popup is placed against the box of its trigger. jsdom has no layout, no transition and no `:active`.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';
import type { App } from './pages/button';

declare const app: App;

const source = () =>
  buildPage('button', ['button', 'spinner', 'dropdown-menu', 'popover'].map((name) => `projects/registry/styles/ui-sdk-nova/ui/${name}/${name}.ts`));
const pending = (page: Page, id: string, is = true) =>
  page.waitForFunction(([id, is]) => document.getElementById(id)!.hasAttribute('data-pending') === is, [id, is] as const);

/** Presses the button, or lets its action end, and gives what the idle and the pending child and the box look like on each frame. */
const swap = (page: Page, id: string, act: 'press' | 'settle') =>
  page.evaluate(
    ([id, act]) => {
      const look = (part: string) => {
        const { opacity, scale, visibility } = getComputedStyle(probe.at(`${id}-${part}`));
        return { opacity: Number(opacity), scale, visibility };
      };
      const seen = probe.rest(() => ({ idle: look('idle'), pending: look('pending'), box: probe.box(id) }));
      if (act === 'press') probe.at(id).click();
      else app.settle();
      return seen;
    },
    [id, act] as const,
  );

describeMotion('button', source, ({ open }) => {
  it('fades one label out as the other fades in, and keeps its box all the way', async () => {
    const page = await open({ speed: 3 });
    for (const [act, from, to] of [['press', 'idle', 'pending'], ['settle', 'pending', 'idle']] as const) {
      const seen = await swap(page, 'text', act);
      const [first, last] = [seen[0]!, seen.at(-1)!];
      expect([first[from].opacity, first[to].opacity, first[to].visibility]).toEqual([1, 0, 'hidden']);
      expect([last[from].opacity, last[to].opacity]).toEqual([0, 1]);
      expect([last[from].visibility, last[to].visibility]).toEqual(['hidden', 'visible']);
      expect(seen.some((frame) => [from, to].every((part) => frame[part].opacity > 0 && frame[part].opacity < 1))).toBe(true);
      expect(new Set(seen.map(({ box }) => JSON.stringify(box))).size).toBe(1);
    }
  });

  it('is as wide as the wider label, with both labels around one center', async () => {
    const page = await open();
    const seen = await page.evaluate(() => {
      const center = (id: string) => probe.box(id).x + probe.box(id).width / 2;
      const { paddingInlineStart, borderInlineStartWidth } = getComputedStyle(probe.at('text'));
      return {
        spare: probe.box('text').width - probe.at('text-pending').offsetWidth - 2 * (parseFloat(paddingInlineStart) + parseFloat(borderInlineStartWidth)),
        apart: ['text-idle', 'text-pending'].map((id) => Math.abs(center(id) - center('text'))),
      };
    });
    expect(Math.abs(seen.spare)).toBeLessThan(1);
    expect(Math.max(...seen.apart)).toBeLessThan(0.3);
  });

  it('turns an icon into a spinner and leaves the label where it is', async () => {
    const page = await open({ speed: 3 });
    const before = await page.evaluate(() => [probe.box('icon'), probe.box('icon-label')]);
    const seen = await swap(page, 'icon', 'press');
    expect(seen.some(({ idle, pending }) => idle.opacity > 0 && idle.opacity < 1 && pending.opacity > 0 && pending.opacity < 1)).toBe(true);
    expect(await page.evaluate(() => [probe.box('icon'), probe.box('icon-label')])).toEqual(before);
  });

  it('turns back in the middle from the opacity it has', async () => {
    const page = await open({ speed: 10 });
    const { reached, seen } = await page.evaluate(async () => {
      const opacity = () => Number(getComputedStyle(probe.at('text-pending')).opacity);
      probe.at('text').click();
      while (opacity() < 0.2) await probe.drawn();
      const reached = opacity();
      const seen = probe.rest(opacity);
      app.settle();
      return { reached, seen: await seen };
    });
    expect(reached).toBeLessThan(1);
    expect(seen[0]!).toBeGreaterThan(0);
    expect(Math.max(...seen)).toBeLessThan(1);
    expect(seen.at(-1)).toBe(0);
  });

  it.each(['reduced', 'system'] as const)('fades with no zoom: %s', async (motion) => {
    const page = await open({ ...(motion === 'system' ? { system: 'reduce' } : { motion }), speed: 3 });
    const seen = await swap(page, 'text', 'press');
    expect(seen.filter(({ pending }) => pending.opacity > 0 && pending.opacity < 1).length).toBeGreaterThan(2);
    expect(seen.flatMap(({ idle, pending }) => [idle.scale, pending.scale]).every((scale) => ['1', 'none'].includes(scale))).toBe(true);
  });

  it('changes at once at level none', async () => {
    const page = await open({ motion: 'none' });
    const seen = await swap(page, 'text', 'press');
    expect(seen.every(({ idle, pending }) => [0, 1].includes(idle.opacity) && idle.opacity + pending.opacity === 1)).toBe(true);
    expect(seen.at(-1)!.pending.opacity).toBe(1);
  });

  it('gives an icon and a text in the swap the space of the button, in each size', async () => {
    const page = await open();
    // The label is hidden here and drawn smaller, so this reads its style and not its box.
    const gaps = await page.evaluate(() => ['default', 'xs'].flatMap((id) => [id, `${id}-pending`]).map((id) => getComputedStyle(probe.at(id)).columnGap));
    expect([gaps[1], gaps[3]]).toEqual([gaps[0], gaps[2]]);
    expect(gaps[0]).not.toBe(gaps[2]);
  });

  it('tells a screen reader and an agent the label on show alone', async () => {
    const page = await open({ motion: 'none' });
    const button = (name: string) => page.getByRole('button', { name, exact: true }).count();
    const told = () => page.evaluate(() => app.agent.snapshot().map(({ label }) => label));
    expect([await button('Save'), await button('Saving all the changes')]).toEqual([1, 0]);
    expect(await told()).toContain('Save');
    await page.click('#text');
    await pending(page, 'text');
    expect([await button('Save'), await button('Saving all the changes')]).toEqual([0, 1]);
    expect(await told()).toContain('Saving all the changes');
  });

  it('keeps focus from the press to the end', async () => {
    const page = await open();
    await page.focus('#text');
    await page.keyboard.press('Enter');
    await pending(page, 'text');
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('text');
    await page.evaluate(() => app.settle());
    await pending(page, 'text', false);
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('text');
  });

  it('shows and hides children outside a swap at once, and takes the width of the one on show', async () => {
    const page = await open({ speed: 3 });
    const read = () =>
      page.evaluate(() => [...['bare-idle', 'bare-pending'].map((id) => getComputedStyle(probe.at(id)).display === 'none'), probe.box('bare').width] as const);
    const before = await read();
    const seen = await swap(page, 'bare', 'press');
    const after = await read();
    expect([before.slice(0, 2), after.slice(0, 2)]).toEqual([[false, true], [true, false]]);
    expect(after[2]).toBeGreaterThan(Number(before[2]) + 20);
    expect(new Set(seen.map(({ box }) => box.width)).size).toBe(2);
  });

  it.each(['menu', 'popover'])('shrinks a button under a press, and not the trigger of a %s', async (id) => {
    const page = await open({ speed: 3 });
    const scales = async (id: string) => {
      await page.hover(`#${id}`);
      const seen = page.evaluate((id) => probe.record(() => getComputedStyle(probe.at(id)).scale, 600), id);
      await page.mouse.down();
      const scales = await seen;
      await page.mouse.up();
      return new Set(scales.map((scale) => (scale === 'none' ? '1' : scale)));
    };
    const plain = [...(await scales('plain'))].map(Number);
    expect(Math.min(...plain)).toBeLessThan(0.99);
    expect([...(await scales(id))]).toEqual(['1']);
    await page.waitForSelector(`#${id}-popup`, { state: 'visible' });
  });
});
