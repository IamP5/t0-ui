// The button of the password field with the real `motion-swap`, and the caret and the focus after a
// press on it. jsdom has no transition and no caret that a press can move.
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';
import type { App } from './pages/password-field';

declare const app: App;

const source = () =>
  buildPage('password-field', ['password-field', 'button', 'input', 'input-group'].map((name) => `projects/registry/styles/ui-sdk-nova/ui/${name}/${name}.ts`));

describeMotion('password field', source, ({ open }) => {
  it('fades from one eye to the other in one place, and back', async () => {
    const page = await open({ speed: 3 });
    const seen = await page.evaluate(async () => {
      const eyes = [...probe.at('toggle').querySelectorAll('svg')];
      const opacity = () => eyes.map((eye) => Number(getComputedStyle(eye).opacity));
      const center = (eye: Element) => {
        const { x, y, width, height } = eye.getBoundingClientRect();
        return [x + width / 2, y + height / 2];
      };
      const apart = () => Math.max(...center(eyes[0]!).map((at, axis) => Math.abs(at - center(eyes[1]!)[axis]!)));
      const shown = probe.rest(() => [...opacity(), apart()]);
      app.visible.set(true);
      const there = await shown;
      const hidden = probe.rest(opacity);
      app.visible.set(false);
      return { there, back: await hidden, visibility: eyes.map((eye) => getComputedStyle(eye).visibility) };
    });
    expect(seen.there[0]!.slice(0, 2)).toEqual([1, 0]);
    expect(seen.there.at(-1)!.slice(0, 2)).toEqual([0, 1]);
    expect(seen.there.some(([out, into]) => out! > 0 && out! < 1 && into! > 0 && into! < 1)).toBe(true);
    expect(Math.max(...seen.there.map(([, , apart]) => apart!))).toBeLessThan(0.1);
    expect(seen.back.at(-1)).toEqual([1, 0]);
    expect(seen.visibility).toEqual(['visible', 'hidden']);
  });

  it.each(['none', 'reduced', 'system'] as const)('does not zoom the eye: %s', async (motion) => {
    const page = await open(motion === 'system' ? { system: 'reduce', speed: 3 } : { motion, speed: motion === 'none' ? undefined : 3 });
    const seen = await page.evaluate(async () => {
      const eye = probe.at('toggle').querySelectorAll('svg')[1]!;
      const seen = probe.rest(() => [Number(getComputedStyle(eye).opacity), getComputedStyle(eye).scale] as const);
      app.visible.set(true);
      return seen;
    });
    expect(seen.every(([, scale]) => ['1', 'none'].includes(scale))).toBe(true);
    if (motion === 'none') expect(seen.map(([opacity]) => opacity)).toEqual([0, 1]);
    else expect(seen.length).toBeGreaterThan(3);
  });

  it('keeps the size of the button and the box when it shows the password', async () => {
    const page = await open({ motion: 'none' });
    const sizes = () => page.evaluate(() => ['box', 'control', 'toggle'].map((id) => probe.box(id)));
    const before = await sizes();
    expect(before[2]).toMatchObject({ width: 24, height: 24 });
    await page.click('#toggle');
    await page.evaluate(() => probe.drawn());
    await page.mouse.move(0, 0);
    expect(await sizes()).toEqual(before);
  });

  it('keeps the caret in the field after a press on the button', async () => {
    const page = await open();
    await page.focus('#control');
    await page.evaluate(() => (probe.at('control') as HTMLInputElement).setSelectionRange(4, 4));
    await page.click('#toggle');
    await page.evaluate(() => probe.drawn());
    const seen = await page.evaluate(() => {
      const control = probe.at('control') as HTMLInputElement;
      return [control.type, document.activeElement?.id, control.selectionStart, control.selectionEnd];
    });
    expect(seen).toEqual(['text', 'control', 4, 4]);
  });

  it('keeps focus on the button after Space', async () => {
    const page = await open();
    await page.focus('#toggle');
    await page.keyboard.press('Space');
    await page.waitForFunction(() => app.visible());
    expect(await page.evaluate(() => document.activeElement?.id)).toBe('toggle');
  });
});
