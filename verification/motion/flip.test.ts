// `t0Flip` and `injectViewTransition` where things are drawn: rows glide from their old place to the
// new one. jsdom has no layout and no `Element.animate`.
import { expect, it } from 'vitest';

import { describeMotion } from './harness';
import type { App } from './pages/flip';

declare const app: App;

describeMotion('flip', 'flip', ({ open }) => {
  it.each(['a', 'row-a'])('glides %s from its old place to its new one', async (id) => {
    const page = await open({ speed: 3 });
    const { tops, others } = await page.evaluate(async (id) => {
      const top = () => probe.box(id).y - probe.at(id).parentElement!.getBoundingClientRect().y;
      const moved = probe.rest(() => Math.round(top()));
      app.keys.set(['b', 'c', 'd', 'a']);
      return { tops: await moved, others: ['b', 'c', 'd'].map((key) => probe.at(key).offsetTop) };
    }, id);
    const [first, last] = [tops[0]!, tops.at(-1)!];
    expect(first).toBeLessThan(5);
    expect(last).toBeGreaterThan(90);
    expect(tops.filter((top) => top > first + 4 && top < last - 4).length).toBeGreaterThan(2);
    expect(others).toHaveLength(3);
  });

  it('turns back from where it is', async () => {
    const page = await open({ speed: 4 });
    const { reached, tops } = await page.evaluate(async () => {
      const top = () => probe.at('a').getBoundingClientRect().y - probe.at('list').getBoundingClientRect().y;
      app.keys.set(['b', 'c', 'd', 'a']);
      let reached = 0;
      while (reached < 40) {
        await probe.drawn();
        reached = top();
      }
      app.keys.set(['a', 'b', 'c', 'd']);
      return { reached, tops: await probe.rest(() => Math.round(top())) };
    });
    expect(reached).toBeLessThan(119);
    // It goes on at the speed it had before it turns, so it may first move a little further.
    expect(Math.abs(tops[1]! - reached)).toBeLessThan(45);
    expect(tops.at(-1)).toBe(0);
  });

  it('does not move for a scroll', async () => {
    const page = await open();
    const running = await page.evaluate(async () => {
      probe.at('scroller').scrollTop = 20;
      app.drawn.set(1);
      await probe.drawn();
      return document.getAnimations().filter((animation) => animation.id === 't0-flip').length;
    });
    expect(running).toBe(0);
  });

  it('glides a dropped row from its last place under the pointer', async () => {
    const page = await open({ speed: 3 });
    const { held, glide } = await page.evaluate(async () => {
      const top = () => Math.round(probe.at('a').getBoundingClientRect().y - probe.at('list').getBoundingClientRect().y);
      app.dragged.set('a');
      await probe.drawn();
      probe.at('a').style.setProperty('--drag-y', '70px');
      dispatchEvent(new PointerEvent('pointermove'));
      await probe.rest(top);
      const held = top();
      dispatchEvent(new PointerEvent('pointerup'));
      probe.at('a').style.removeProperty('--drag-y');
      app.dragged.set(null);
      await probe.drawn();
      const gliding = () => probe.at('a').getAnimations().some((animation) => animation.id === 't0-flip');
      return { held, glide: await probe.rest(() => [top(), gliding()] as const) };
    });
    expect(held).toBe(70);
    expect(glide[0]![0]).toBeGreaterThan(30);
    expect(glide[0]![1]).toBe(true);
    // `motion-morph` starts a transition of its own as the drag lets go, which must not show after the glide.
    expect(glide.filter(([, gliding]) => !gliding).map(([top]) => top)).toEqual([0]);
  });

  it('gives a row that still glides to the pointer that picks it up', async () => {
    const page = await open({ speed: 6 });
    const at = () => page.evaluate(() => Math.round(probe.at('card-a').getBoundingClientRect().y - probe.at('cards').getBoundingClientRect().y));
    const middle = await page.evaluate(async () => {
      probe.at('cards').scrollIntoView({ block: 'center' });
      app.keys.set(['b', 'a', 'c', 'd']);
      await probe.wait(100);
      const { x, y, height } = probe.at('card-a').getBoundingClientRect();
      return { x: x + 20, y: y + height / 2 };
    });
    await page.mouse.move(middle.x, middle.y);
    await page.mouse.down();
    await page.mouse.move(middle.x, middle.y + 34, { steps: 4 });
    await page.evaluate(() => probe.drawn());
    // 30px past the slop, from its place in the list.
    expect(await at()).toBe(70);
    await page.mouse.up();
  });

  it.each(['reduced', 'none'] as const)('puts a row in its new place at once: %s', async (motion) => {
    const page = await open({ motion });
    const tops = await page.evaluate(async () => {
      const moved = probe.rest(() => Math.round(probe.at('a').getBoundingClientRect().y - probe.at('list').getBoundingClientRect().y));
      app.keys.set(['b', 'c', 'd', 'a']);
      return moved;
    });
    expect(tops).toEqual([0, 120]);
  });

  it.each([true, false])('draws the update of a view transition, with an origin: %s', async (origin) => {
    const page = await open();
    const seen = await page.evaluate(async (origin) => {
      const revealed: string[] = [];
      const look = setInterval(() => {
        for (const { effect } of document.getAnimations()) {
          const { pseudoElement, getKeyframes } = effect as KeyframeEffect;
          if (pseudoElement === '::view-transition-new(root)' && 'clipPath' in getKeyframes.call(effect)[0]!) revealed.push('circle');
        }
      }, 15);
      await app.transition(() => app.drawn.set(7), origin ? { origin: probe.at('origin') } : {});
      clearInterval(look);
      return { text: probe.at('drawn').textContent, revealed: revealed.length > 0, api: 'startViewTransition' in document };
    }, origin);
    expect(seen.text).toBe('7');
    expect(seen.revealed).toBe(origin && seen.api);
  });

  it('only updates under reduced motion', async () => {
    const page = await open({ motion: 'reduced' });
    const seen = await page.evaluate(async () => {
      let started = false;
      const start = document.startViewTransition?.bind(document);
      if (start) document.startViewTransition = (...options) => ((started = true), start(...options));
      await app.transition(() => app.drawn.set(7), { origin: probe.at('origin') });
      await probe.drawn();
      return [started, probe.at('drawn').textContent];
    });
    expect(seen).toEqual([false, '7']);
  });
});
