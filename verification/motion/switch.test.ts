// The thumb of the switch in pixels: how far it travels, how much a press stretches it, and that its
// resting edge and its track stay where they are.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { press, real, tap, type Pointer } from './finger';
import { grab, watch } from './hand';
import { buildPage, describeMotion } from './harness';
import type { App } from './pages/switch';

declare const app: App;

/** The thumb inside its track: the room before it, the room after it and its width. */
const thumb = (page: Page, id: string) =>
  page.evaluate(
    async (id) =>
      (
        await probe.rest(() => {
          const [track, box] = [probe.at(id), probe.at(id).querySelector('[data-slot="switch-thumb"]')!].map((element) => element.getBoundingClientRect());
          const [left, right] = [box!.left - track!.left, track!.right - box!.right];
          const rtl = document.documentElement.dir === 'rtl';
          return { before: rtl ? right : left, after: rtl ? left : right, width: box!.width, track: track!.width };
        })
      ).at(-1)!,
    id,
  );
const hold = async (page: Page, id: string) => {
  await page.hover(`#${id}`);
  await page.mouse.down();
  return thumb(page, id);
};
// WebKit lays out in steps of a sixteenth to a quarter of a pixel, so the edge may be off by less than half of one.
const EDGE = 0.5;

/** How far the thumb is from the start of its track now, along the line it reads. */
const place = (page: Page, id: string) =>
  page.evaluate((id) => {
    const [track, box] = [probe.at(id), probe.at(id).querySelector('[data-slot="switch-thumb"]')!].map((element) => element.getBoundingClientRect());
    return document.documentElement.dir === 'rtl' ? track!.right - box!.right : box!.left - track!.left;
  }, id);
const settled = async (page: Page, id: string) => (await page.evaluate((id) => probe.rest(() => probe.at(id).querySelector('[data-slot="switch-thumb"]')!.getBoundingClientRect().left), id), place(page, id));
const checked = (page: Page, id: string) => page.evaluate((id) => probe.at(id).getAttribute('aria-checked'), id);
/** The widest the thumb was drawn while `act` ran, against its width at rest. */
const widest = async (page: Page, id: string, act: () => Promise<unknown>) => {
  const read = (id: string) => {
    const thumb = probe.at(id).querySelector<HTMLElement>('[data-slot="switch-thumb"]')!;
    return thumb.getBoundingClientRect().width / thumb.offsetHeight;
  };
  return Math.max(...(await watch(page, read, act, id)));
};

describeMotion(
  'switch',
  () => buildPage('switch', ['projects/registry/styles/ui-sdk-nova/ui/switch/switch.ts']),
  ({ engine, open }) => {
    const POINTERS: readonly Pointer[] = ['mouse', 'touch'];
    for (const pointer of POINTERS) {
      const sent = real(engine, pointer) ? pointer : `model of a ${pointer}`;
      it.each(['ltr', 'rtl'] as const)(`follows a ${sent} along the track and turns on where it is let go, once: %s`, async (dir) => {
        const page = await open({ dir });
        const sign = dir === 'ltr' ? 1 : -1;
        const rest = await settled(page, 'off');
        const finger = await press(page, engine, pointer, 'off');
        await finger.move(sign * 8, 0, 4);
        const midway = await place(page, 'off');
        expect(midway - rest).toBeGreaterThan(2);
        await finger.move(sign * 60, 0, 6);
        const far = await place(page, 'off');
        expect(far).toBeGreaterThan(midway);
        // Past the end it gives a little, and no more than the width of a finger tip.
        expect(far - rest).toBeLessThan(40);
        await finger.release();
        const end = await settled(page, 'off');
        expect([await checked(page, 'off'), await page.evaluate(() => app.changes())]).toEqual(['true', 1]);
        expect(end).toBeGreaterThan(rest + 5);
      });

      it(`stays off when a ${sent} lets go before the middle, and changes nothing`, async () => {
        const page = await open();
        const rest = await settled(page, 'off');
        const finger = await press(page, engine, pointer, 'off');
        await finger.move(4, 0, 4);
        // Held still, so the release carries no speed that would throw the thumb on.
        await page.evaluate(() => probe.wait(100));
        await finger.release();
        expect(Math.abs((await settled(page, 'off')) - rest)).toBeLessThan(0.1);
        expect([await checked(page, 'off'), await page.evaluate(() => app.changes())]).toEqual(['false', 0]);
      });

      // The thumb grows while it is pressed and moves back from the end as it does, which is no flick.
      it(`turns on where a quick drag of a ${sent} to the end is let go`, async () => {
        // Slowed down, so the thumb still grows at the release.
        const page = await open({ speed: 3 });
        const finger = await press(page, engine, pointer, 'off');
        await finger.move(60, 0, 6);
        await finger.release();
        expect([await checked(page, 'off'), await page.evaluate(() => app.changes())]).toEqual(['true', 1]);
      });

      it(`glides back when the parent keeps it off after a drag of a ${sent}`, async () => {
        const page = await open();
        const rest = await settled(page, 'refused');
        const finger = await press(page, engine, pointer, 'refused');
        await finger.move(60, 0, 6);
        await finger.release();
        expect(Math.abs((await settled(page, 'refused')) - rest)).toBeLessThan(0.1);
        expect([await checked(page, 'refused'), await page.evaluate(() => app.asked())]).toEqual(['false', 1]);
      });
    }

    it.each(['mouse', 'touch'] as const)('toggles once for a tap of a %s', async (pointer) => {
      if (pointer === 'touch' && engine !== 'chromium') return;
      const page = await open();
      await tap(page, engine, pointer, 'off');
      await settled(page, 'off');
      expect([await checked(page, 'off'), await page.evaluate(() => app.changes())]).toEqual(['true', 1]);
    });

    it('turns on for a flick that ends before the middle', async () => {
      const page = await open();
      const hand = await grab(page, 'off');
      await hand.move(6, 0, { ms: 6, steps: 3 });
      await hand.release();
      await settled(page, 'off');
      expect([await checked(page, 'off'), await page.evaluate(() => app.changes())]).toEqual(['true', 1]);
    });

    it('goes back with Escape in the middle of a drag, and changes nothing', async () => {
      const page = await open();
      const rest = await settled(page, 'off');
      const hand = await grab(page, 'off');
      await hand.move(30, 0);
      await page.keyboard.press('Escape');
      await hand.release();
      expect(Math.abs((await settled(page, 'off')) - rest)).toBeLessThan(0.1);
      expect([await checked(page, 'off'), await page.evaluate(() => app.changes())]).toEqual(['false', 0]);
    });

    // A finger that moves up and down scrolls the page, which takes the pointer from the switch.
    it.skipIf(engine !== 'chromium')('lets a finger scroll the page and stays as it was', async () => {
      const page = await open({ viewport: { width: 400, height: 500 } });
      const rest = await settled(page, 'off');
      const finger = await press(page, engine, 'touch', 'off');
      await finger.move(3, -120, 8);
      await finger.release();
      expect(await page.evaluate(() => scrollY)).toBeGreaterThan(20);
      expect(Math.abs((await settled(page, 'off')) - rest)).toBeLessThan(0.1);
      expect([await checked(page, 'off'), await page.evaluate(() => app.changes())]).toEqual(['false', 0]);
    });

    it('takes the thumb from where it is when a drag catches it halfway, and lands where that drag leaves it', async () => {
      const page = await open({ speed: 6 });
      const rest = await settled(page, 'off');
      await page.click('#off');
      await page.waitForFunction(() => {
        const [track, box] = [probe.at('off'), probe.at('off').querySelector('[data-slot="switch-thumb"]')!].map((element) => element.getBoundingClientRect());
        return box!.left - track!.left > 6;
      });
      const caught = await place(page, 'off');
      const hand = await grab(page, 'off');
      await hand.move(-4, 0, { steps: 2 });
      // The thumb is where it was drawn, give or take the few pixels the pointer moved.
      expect(Math.abs((await place(page, 'off')) - caught)).toBeLessThan(6);
      await hand.move(-40, 0);
      await hand.wait(200);
      await hand.release();
      expect(Math.abs((await settled(page, 'off')) - rest)).toBeLessThan(0.1);
      expect([await checked(page, 'off'), await page.evaluate(() => app.changes())]).toEqual(['false', 2]);
    });

    it('stretches for a moment when its label or code flips it, and not when a press did', async () => {
      const page = await open({ speed: 3 });
      expect(await widest(page, 'labelled', () => page.click('#label', { position: { x: 4, y: 4 } }))).toBeGreaterThan(1.1);
      expect(await checked(page, 'labelled')).toBe('true');
      expect(await widest(page, 'labelled', () => page.evaluate(() => app.wifi.toggle()))).toBeGreaterThan(1.1);
      expect(await checked(page, 'labelled')).toBe('false');
      // A click stretched the thumb while it was down, so the flip after it does not again.
      await page.hover('#off');
      await page.mouse.down();
      await settled(page, 'off');
      const held = await widest(page, 'off', () => page.mouse.up());
      expect(await checked(page, 'off')).toBe('true');
      const flipped = await widest(page, 'off', () => page.evaluate(() => probe.wait(400)));
      expect(flipped).toBeLessThanOrEqual(held);
      expect(flipped).toBeLessThan(1.05);
    });

    it('stretches while Space holds it, and turns on when Space goes up', async () => {
      const page = await open();
      await page.focus('#off');
      const rest = await thumb(page, 'off');
      await page.keyboard.down(' ');
      const held = await thumb(page, 'off');
      expect(held.width / rest.width).toBeGreaterThan(1.15);
      await page.keyboard.up(' ');
      const after = await thumb(page, 'off');
      expect(Math.abs(after.width - rest.width)).toBeLessThan(0.1);
      expect([await checked(page, 'off'), await page.evaluate(() => app.changes())]).toEqual(['true', 1]);
    });

    it.each([
      ['ltr', 'off'],
      ['ltr', 'on'],
      ['ltr', 'small-off'],
      ['ltr', 'small-on'],
      ['rtl', 'off'],
      ['rtl', 'on'],
    ] as const)('stretches by about a quarter while pressed, away from the side it is on: %s %s', async (dir, id) => {
      const page = await open({ dir });
      const rest = await thumb(page, id);
      const pressed = await hold(page, id);
      expect(pressed.width / rest.width).toBeGreaterThan(1.15);
      expect(pressed.width / rest.width).toBeLessThan(1.3);
      const near = id.endsWith('off') ? 'before' : 'after';
      expect(Math.abs(pressed[near] - rest[near])).toBeLessThan(EDGE);
      expect(pressed.track).toBe(rest.track);
      await page.mouse.up();
      const after = await thumb(page, id);
      expect(Math.abs(after.width - rest.width)).toBeLessThan(0.1);
      expect(Math.abs(after[near === 'before' ? 'after' : 'before'] - rest[near])).toBeLessThan(0.1);
    });

    it.each(['default', 'expressive'] as const)('travels to the other end and stays inside the track: %s', async (motion) => {
      const page = await open({ motion, speed: 6 });
      await hold(page, 'off');
      const places = await watch(
        page,
        () => {
          const [track, box] = [probe.at('off'), probe.at('off').querySelector('[data-slot="switch-thumb"]')!].map((element) => element.getBoundingClientRect());
          return [box!.left - track!.left, track!.right - box!.right] as const;
        },
        () => page.mouse.up(),
      );
      expect(places.filter(([before, after]) => before > 2 && after > 2).length).toBeGreaterThan(2);
      expect(Math.min(...places.flat())).toBeGreaterThan(0);
    });

    it.each(['read-only', 'disabled'])('does not stretch a switch that takes no press: %s', async (id) => {
      const page = await open();
      const rest = await thumb(page, id);
      expect(await hold(page, id)).toEqual(rest);
      await page.mouse.up();
    });

    it.each(['none', 'reduced', 'system'] as const)('is at the other end at once and does not stretch: %s', async (motion) => {
      const page = await open(motion === 'system' ? { system: 'reduce' } : { motion });
      expect(await widest(page, 'labelled', () => page.evaluate(() => app.wifi.toggle()))).toBeLessThan(1.01);
      const rest = await thumb(page, 'off');
      expect(await hold(page, 'off')).toEqual(rest);
      const places = await page.evaluate(async () => {
        const left = () => probe.at('on').querySelector('[data-slot="switch-thumb"]')!.getBoundingClientRect().left;
        const from = left();
        const seen = probe.rest(left);
        probe.at('on').click();
        const all = await seen;
        return { from, to: all.at(-1)!, all };
      });
      expect(places.to).toBeLessThan(places.from - 5);
      expect(places.all.every((left) => Math.abs(left - places.from) < 0.1 || Math.abs(left - places.to) < 0.1)).toBe(true);
    });
  },
);
