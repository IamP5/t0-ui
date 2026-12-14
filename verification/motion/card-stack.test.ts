// A stack of cards with a real mouse and a real keyboard. jsdom has no layout, so in the specs of the
// component every card is as wide as the stub says and nothing moves.
import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { grab, watch } from './hand';
import { buildPage, describeMotion } from './harness';
import type { App } from './pages/card-stack';

declare const app: App;

const ui = (path: string) => `projects/registry/styles/ui-sdk-nova/ui/${path}.ts`;
/** The card of each style. A dark card of luma and of rhea has a ring of its own. */
const CARDS = ['vega', 'nova', 'maia', 'lyra', 'mira', 'luma', 'sera', 'rhea'].map((style) => `projects/registry/styles/ui-sdk-${style}/ui/card/card.ts`);
const source = () =>
  buildPage('card-stack', [
    ui('card-stack/card-stack'),
    ui('card/card'),
    ui('button/button'),
    ui('badge/badge'),
    'projects/docs/src/app/examples/card-stack/choice-demo.ts',
    ...CARDS,
  ]);

/** What a card draws: how far it is from its place, its angle in degrees, its scale and its opacity. */
const drawn = (id: string) => {
  const style = getComputedStyle(probe.at(id));
  const [x = 0, y = 0] = style.translate === 'none' ? [] : style.translate.split(' ').map(parseFloat);
  const round = (value: number) => Math.round(value * 1000) / 1000;
  return {
    x: round(x),
    y: round(y),
    angle: style.rotate === 'none' ? 0 : round(parseFloat(style.rotate)),
    scale: style.scale === 'none' ? 1 : round(parseFloat(style.scale)),
    opacity: round(parseFloat(style.opacity)),
  };
};
const look = (page: Page, id: string) => page.evaluate(drawn, id);
const way = (page: Page, id: string, act: () => Promise<unknown>) => watch(page, drawn, act, id);
const rest = async (page: Page, id: string) => (await way(page, id, async () => {})).at(-1)!;
const top = (page: Page) =>
  page.evaluate(() => [...probe.at('stack').querySelectorAll('[data-card-stack-item]:not([inert])')].map((card) => card.id).join());
const left = (page: Page) =>
  page.evaluate(() => [...probe.at('stack').querySelectorAll('[data-dismissed]')].map((card) => `${card.id} ${card.getAttribute('data-direction')}`));
const focused = (page: Page) => page.evaluate(() => document.activeElement?.id);
const events = (page: Page) => page.evaluate(() => app.events);
const answer = (page: Page, value: ReturnType<App['answer']>) => page.evaluate((value) => app.answer.set(value), value);
/** The page is drawn when this is done, and no motion has to be over. */
const press = async (page: Page, key: string) => {
  await page.keyboard.press(key);
  await page.evaluate(() => probe.drawn());
};
const near = (value: number, other: number, by = 1) => expect(Math.abs(value - other), `${value} is not ${other}`).toBeLessThanOrEqual(by);

const PEEK = 12;

describeMotion('card stack', source, ({ engine, open }) => {
  it('lies in one place, each card a step lower and smaller, and the fourth is hidden', async () => {
    const page = await open();
    const cards = await Promise.all(['a', 'b', 'c', 'd', 'e'].map((id) => look(page, id)));
    expect(cards.map(({ x }) => x)).toEqual([0, 0, 0, 0, 0]);
    expect(cards.map(({ y }) => y)).toEqual([0, PEEK, 2 * PEEK, 3 * PEEK, 3 * PEEK]);
    expect(cards.map(({ scale }) => scale)).toEqual([1, 0.95, 0.9, 0.85, 0.85]);
    expect(cards.map(({ opacity }) => opacity)).toEqual([1, 1, 1, 0, 0]);
    // Each shows its lower edge under the one before it, and none is below the box of the stack.
    const bottoms = await page.evaluate(() => ['a-card', 'b-card', 'c-card', 'stack'].map((id) => probe.at(id).getBoundingClientRect().bottom));
    for (let at = 1; at < 3; at++) near(bottoms[at]! - bottoms[at - 1]!, PEEK, 0.1);
    near(bottoms[3]!, bottoms[2]!, 0.1);
    // They are as tall as the tallest.
    expect(await page.evaluate(() => new Set(['a-card', 'b-card', 'c-card'].map((id) => probe.at(id).offsetHeight)).size)).toBe(1);
  });

  it('follows the mouse, turns by the distance, and lifts the next card', async () => {
    const page = await open();
    const hand = await grab(page, 'a');
    await hand.move(60);
    const small = await look(page, 'a');
    near(small.x, 60, 4);
    near(small.angle, (Math.atan2(small.x, 900) * 180) / Math.PI, 0.1);
    expect(await page.evaluate(() => probe.at('a').getAttribute('data-direction'))).toBeNull();
    await hand.move(80);
    const far = await look(page, 'a');
    expect(far.angle).toBeGreaterThan(small.angle);
    expect(await page.evaluate(() => probe.at('a').getAttribute('data-direction'))).toBe('right');
    const next = await rest(page, 'b');
    near(next.y, PEEK * 0.6, 0.1);
    near(next.scale, 0.97, 0.001);
    // It has not left: nothing says so before the release.
    expect([await events(page), await top(page)]).toEqual([[], 'a']);
    await hand.move(-280);
    expect(await page.evaluate(() => probe.at('a').getAttribute('data-direction'))).toBe('left');
    expect((await look(page, 'a')).angle).toBeLessThan(0);
    await hand.wait(200);
    await hand.move(130);
    await hand.wait(200);
    await hand.release();
    expect([(await rest(page, 'a')).x, (await rest(page, 'b')).y, await events(page)]).toEqual([0, PEEK, []]);
  });

  // Playwright sends the touches of a finger to Chromium alone. The browser gives a finger to the element
  // it went down on, which is the content of the card and not the card.
  it.skipIf(engine !== 'chromium')('follows a finger that went down on its content, and leaves with it', async () => {
    const page = await open({ viewport: { width: 375, height: 700 } });
    const session = await page.context().newCDPSession(page);
    await session.send('Emulation.setTouchEmulationEnabled', { enabled: true });
    const { x, y } = await page.evaluate(() => probe.box('a-card'));
    const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd', dx = 0) =>
      session.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: x + 40 + dx, y: y + 60 + dx / 20 }] });
    await touch('touchStart');
    for (let step = 1; step <= 10; step++) await touch('touchMove', step * 24);
    await page.waitForFunction(() => parseFloat(getComputedStyle(probe.at('a')).translate) > 200);
    await touch('touchEnd');
    await rest(page, 'b');
    expect([await left(page), await events(page), await top(page)]).toEqual([['a right'], ['a right swipe touch'], 'b']);
    expect(await page.evaluate(() => [scrollX, scrollY])).toEqual([0, 0]);
  });

  it('goes home from a slow release before the threshold, and leaves past it', async () => {
    const page = await open();
    // 320px wide, so the threshold is 128px.
    let hand = await grab(page, 'a');
    await hand.move(110);
    await hand.wait(200);
    await hand.release();
    expect([(await rest(page, 'a')).x, await top(page)]).toEqual([0, 'a']);
    hand = await grab(page, 'a');
    await hand.move(-150);
    await hand.wait(200);
    const went = await way(page, 'a', () => hand.release());
    expect([await top(page), await left(page), await events(page)]).toEqual(['b', ['a left'], ['a left swipe mouse']]);
    // It goes on from under the mouse, and does not turn back while it shows.
    for (const [at, { x, opacity }] of went.entries()) if (at && opacity) expect(x).toBeLessThanOrEqual(went[at - 1]!.x + 0.5);
    expect(went.at(-1)).toMatchObject({ opacity: 0 });
    near(went.at(-1)!.x, -1.6 * 320);
    expect(await rest(page, 'b')).toEqual({ x: 0, y: 0, angle: 0, scale: 1, opacity: 1 });
    expect((await look(page, 'd')).opacity).toBe(1);
  });

  it('leaves from a short flick, and goes home when it is thrown back over the stack', async () => {
    const page = await open();
    let hand = await grab(page, 'a');
    await hand.move(50, 0, { ms: 50 });
    await hand.release();
    expect([await left(page), await top(page)]).toEqual([['a right'], 'b']);
    await rest(page, 'a');
    hand = await grab(page, 'b');
    await hand.move(90);
    await hand.move(-50, 0, { ms: 40 });
    await hand.release();
    expect([(await rest(page, 'b')).x, await top(page), (await events(page)).length]).toEqual([0, 'b', 1]);
  });

  it('comes home when the app cancels the swipe, or owns the list and ignores it', async () => {
    const page = await open();
    for (const value of ['cancel', 'ignore'] as const) {
      await page.evaluate(() => app.owned.set(true));
      await answer(page, value);
      const hand = await grab(page, 'a');
      await hand.move(170);
      await hand.release();
      expect([(await rest(page, 'a')), await top(page), await focused(page)]).toEqual([{ x: 0, y: 0, angle: 0, scale: 1, opacity: 1 }, 'a', 'a']);
    }
    expect(await events(page)).toEqual(['a right swipe mouse', 'a right swipe mouse']);
  });

  it.each(['ltr', 'rtl'] as const)('goes to the side the arrow points to: %s', async (dir) => {
    const page = await open({ dir });
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    expect(await focused(page)).toBe('a');
    const went = await way(page, 'a', () => page.keyboard.press('ArrowLeft'));
    expect(went.at(-1)!.x).toBeLessThan(-300);
    await press(page, 'ArrowRight');
    expect((await rest(page, 'b')).x).toBeGreaterThan(300);
    expect([await left(page), await focused(page), await events(page)]).toEqual([
      ['a left', 'b right'],
      'c',
      ['a left list-navigation keyboard', 'b right list-navigation keyboard'],
    ]);
  });

  it('keeps up with keys that come fast, and brings a card back from the middle of its way', async () => {
    const page = await open({ speed: 6 });
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    await press(page, 'ArrowRight');
    await page.evaluate(() => probe.wait(100));
    await press(page, 'ArrowRight');
    await page.evaluate(() => probe.wait(100));
    const turn = await look(page, 'b');
    expect([turn.x > 0, turn.x < 500, await focused(page)]).toEqual([true, true, 'c']);
    const back = await way(page, 'b', () => page.keyboard.press('Backspace'));
    // It turns where it is, with no jump to either end.
    expect(Math.max(...back.map(({ x }) => x))).toBeLessThan(500);
    expect([back.at(-1), await top(page), await focused(page)]).toEqual([{ x: 0, y: 0, angle: 0, scale: 1, opacity: 1 }, 'b', 'b']);
    expect((await rest(page, 'a')).opacity).toBe(0);
  });

  it('takes one card for a key that is held down', async () => {
    const page = await open();
    await page.locator('#a').focus();
    for (let times = 0; times < 5; times++) await page.keyboard.down('ArrowRight');
    await page.keyboard.up('ArrowRight');
    expect([await top(page), await left(page)]).toEqual(['b', ['a right']]);
  });

  it('draws the focus ring in its color on the card of every style, light and dark', async () => {
    const page = await open();
    await page.locator('#before').focus();
    await page.keyboard.press('Tab');
    expect(await focused(page)).toBe('a');
    const classes = CARDS.map((file) => /override\(\s*'([^']+)'/.exec(readFileSync(file, 'utf8'))![1]!);
    const rings = await page.evaluate((classes) => {
      const ring = (element: Element, name: string) => getComputedStyle(element).getPropertyValue(name);
      return ['', 'dark'].map((theme) => {
        document.documentElement.className = theme;
        return classes.map((value) => {
          probe.at('a-card').className = value;
          return [ring(probe.at('a-card'), '--tw-ring-color') === ring(document.body, '--ring'), /0px 0px 0px 2px/.test(getComputedStyle(probe.at('a-card')).boxShadow)];
        });
      });
    }, classes);
    expect(rings).toEqual(['', 'dark'].map(() => CARDS.map(() => [true, true])));
  });

  it.each(['right', 'left'] as const)('covers the next card until it is half off it, on the way out to the %s and back', async (side) => {
    const page = await open({ speed: 6 });
    for (const act of [() => page.locator(`#${side}`).click(), () => page.locator('#undo').click()]) {
      const frames = await way(page, 'a', act);
      // The card is 320px wide.
      const over = frames.filter(({ x }) => Math.abs(x) < 160);
      expect(over.length).toBeGreaterThan(1);
      expect(new Set(over.map(({ opacity }) => opacity))).toEqual(new Set([1]));
      const off = frames.filter(({ x }) => Math.abs(x) > 320);
      expect(new Set(off.map(({ opacity }) => opacity))).toEqual(new Set([0]));
      expect(frames.some(({ opacity }) => opacity > 0 && opacity < 1)).toBe(true);
    }
  });

  it('lets go of a card that the app takes out while a pointer holds it', async () => {
    const page = await open();
    const hand = await grab(page, 'a');
    await hand.move(80);
    expect(await page.evaluate(() => probe.at('stack').hasAttribute('data-dragging'))).toBe(true);
    await page.evaluate(() => app.names.update((names) => names.slice(1)));
    await page.evaluate(() => probe.drawn());
    await hand.release();
    expect(await page.evaluate(() => probe.at('stack').hasAttribute('data-dragging'))).toBe(false);
    expect([await rest(page, 'b'), await rest(page, 'c')]).toMatchObject([
      { x: 0, y: 0, scale: 1 },
      { y: PEEK, scale: 0.95 },
    ]);
  });

  it('does not start a drag from a press on a control, and the control still works', async () => {
    const page = await open();
    await page.locator('#a-inside').click();
    expect([await left(page), await focused(page)]).toEqual([['a right'], 'b']);
  });

  it('gives the focus to the control of the empty stack, and back to the card that returns', async () => {
    const page = await open();
    await page.locator('#a').focus();
    for (let card = 0; card < 5; card++) await press(page, 'ArrowLeft');
    expect([await top(page), await focused(page)]).toEqual(['', 'restart']);
    await press(page, 'Enter');
    expect([await top(page), await focused(page), await left(page)]).toEqual(['a', 'a', []]);
    for (const id of ['a', 'b', 'c']) near((await rest(page, id)).x, 0, 0);
  });

  it('does not make the page wider while a card leaves', async () => {
    const page = await open({ viewport: { width: 420, height: 700 } });
    await page.evaluate(() => probe.at('choice').remove());
    const wide = await page.evaluate(() => document.documentElement.scrollWidth);
    const widths = await watch(page, () => document.documentElement.scrollWidth, () => page.locator('#right').click());
    expect(Math.max(...widths)).toBe(wide);
  });

  it('takes a card out when the app does, and the next one rises', async () => {
    const page = await open();
    await answer(page, 'remove');
    await page.locator('#a').focus();
    await press(page, 'ArrowRight');
    expect([await top(page), await focused(page), await page.locator('#a').count()]).toEqual(['b', 'b', 0]);
    expect(await rest(page, 'b')).toEqual({ x: 0, y: 0, angle: 0, scale: 1, opacity: 1 });
    // One that comes to the top fades in.
    const came = await page.evaluate(async () => {
      app.names.update((names) => ['z', ...names]);
      await probe.frame();
      return probe.rest(() => parseFloat(getComputedStyle(probe.at('z')).opacity));
    });
    expect([came[0]! < 1, came.at(-1)]).toEqual([true, 1]);
  });

  it('shows the choice on the card while it is past the threshold', async () => {
    const page = await open();
    const { x, y } = await page.evaluate(() => {
      const box = document.querySelector('#choice [data-card-stack-item]')!.getBoundingClientRect();
      return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    });
    const badges = () => [...document.querySelectorAll('#choice [data-card-stack-item]:not([inert]) [data-slot="badge"]')].map((badge) => Number(getComputedStyle(badge).opacity));
    expect(await page.evaluate(badges)).toEqual([0, 0]);
    const hand = await grab(page, { x, y });
    const shown = await watch(page, badges, () => hand.move(180));
    expect(shown.at(-1)).toEqual([1, 0]);
    const gone = await watch(page, badges, () => hand.move(-175));
    expect(gone.at(-1)).toEqual([0, 0]);
    await hand.wait(200);
    await hand.release();
  });

  it.each(['subtle', 'default', 'expressive'] as const)('rises to its place and stays there: %s', async (motion) => {
    const page = await open({ motion, speed: 6 });
    const rose = await way(page, 'b', () => page.locator('#left').click());
    expect(rose.length).toBeGreaterThan(4);
    expect(rose.at(-1)).toEqual({ x: 0, y: 0, angle: 0, scale: 1, opacity: 1 });
    // No step down before it goes up. An expressive spring may pass its place by a little.
    for (const { y, scale } of rose) expect([y <= PEEK, y > -PEEK / 2, scale >= 0.95, scale < 1.03]).toEqual([true, true, true, true]);
  });

  it('jumps with no motion', async () => {
    const page = await open({ motion: 'none' });
    for (const [id, next] of [['a', 'b'], ['b', 'c']] as const) {
      await page.locator('#right').click();
      await page.evaluate(() => probe.drawn());
      expect([(await look(page, id)).opacity, await look(page, next)]).toEqual([0, { x: 0, y: 0, angle: 0, scale: 1, opacity: 1 }]);
    }
    await page.locator('#undo').click();
    await page.evaluate(() => probe.drawn());
    expect(await look(page, 'b')).toEqual({ x: 0, y: 0, angle: 0, scale: 1, opacity: 1 });
  });

  it.each([{ motion: 'reduced' }, { system: 'reduce' }] as const)('fades where it is under reduced motion, and nothing else moves: %o', async (setting) => {
    const page = await open({ ...setting, speed: 6 });
    const went = await way(page, 'a', () => page.locator('#right').click());
    expect(new Set(went.map(({ x, y, angle, scale }) => JSON.stringify([x, y, angle, scale])))).toEqual(new Set(['[0,0,0,1]']));
    expect(went.some(({ opacity }) => opacity > 0 && opacity < 1)).toBe(true);
    expect(went.at(-1)!.opacity).toBe(0);
    const rose = await way(page, 'c', () => page.locator('#right').click());
    expect(new Set(rose.map(({ y, scale }) => `${y} ${scale}`))).toEqual(new Set([`${PEEK} 0.95`, '0 1']));
    // A finger still holds the card, and it does not turn.
    const hand = await grab(page, 'c');
    await hand.move(100);
    const held = await look(page, 'c');
    expect([held.x > 80, held.angle]).toEqual([true, 0]);
    await hand.wait(200);
    await hand.release();
    expect((await rest(page, 'c')).x).toBe(0);
  });
});
