// The treemap in a real browser: that its tiles fill the box in each direction, glide and grow
// together, zoom between levels, and keep the focus. jsdom has no layout, no transition and no
// IntersectionObserver.
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';
import { watch } from './hand';
import type { App } from './pages/treemap';

declare const app: App;

const source = () => buildPage('treemap', ['projects/registry/styles/ui-sdk-nova/ui/treemap/treemap.ts']);

/** Puts what the tests read on the page. */
function readers() {
  const tiles = (id: string) => [...document.querySelectorAll<HTMLElement>(`#${id} > li`)].filter((tile) => tile.checkVisibility());
  const round = (value: number) => Math.round(value * 10) / 10;
  Object.assign(globalThis, {
    boxes: (id: string) => {
      const root = document.getElementById(id)!.getBoundingClientRect();
      return tiles(id).map((tile) => {
        const { left, top, width, height } = tile.getBoundingClientRect();
        return [left - root.left, top - root.top, width, height].map(round);
      });
    },
    seen: (id: string) => tiles(id).map((tile) => Number(getComputedStyle(tile).opacity)),
  });
}
declare const boxes: (id: string) => number[][];
declare const seen: (id: string) => number[];

/** What is wrong with boxes that should fill `width` by `height` with 3px between them: one that passes the edge, or two that overlap. */
function wrong(tiles: readonly number[][], width: number, height: number, near = 0.6): string[] {
  const problems: string[] = [];
  tiles.forEach(([x, y, w, h], at) => {
    if (x! < -near || y! < -near || x! + w! > width + near || y! + h! > height + near) problems.push(`${at} passes the edge: ${x} ${y} ${w} ${h}`);
    tiles.slice(at + 1).forEach(([a, b, c, d], next) => {
      const [across, down] = [Math.max(x! - (a! + c!), a! - (x! + w!)), Math.max(y! - (b! + d!), b! - (y! + h!))];
      if (Math.max(across, down) < 3 - near) problems.push(`${at} and ${at + 1 + next} are ${Math.max(across, down)}px apart`);
    });
  });
  return problems;
}

describeMotion('treemap', source, ({ open, engine }) => {
  it.each(['ltr', 'rtl'] as const)('fills the box by value, with the largest tile where the text starts: %s', async (dir) => {
    const page = await open({ before: readers, dir });
    const [tiles, root] = await page.evaluate(() => [boxes('top'), probe.box('top')] as const);
    expect(root.width / root.height).toBeCloseTo(16 / 9, 2);
    expect(wrong(tiles, root.width, root.height)).toEqual([]);
    // Each tile and half the gap around it is its share of the box.
    const full = (root.width + 3) * (root.height + 3);
    const shares = [40, 32, 24, 16, 8].map((value) => value / 120);
    tiles.forEach(([, , width, height], at) => expect(((width! + 3) * (height! + 3)) / full).toBeCloseTo(shares[at]!, 2));
    expect(dir === 'ltr' ? tiles[0]![0] : root.width - tiles[0]![0]! - tiles[0]![2]!).toBeCloseTo(0, 0);
  });

  it('is there at once when the page loads, for the shape of its box', async () => {
    const page = await open({ speed: 6, before: readers });
    const [tiles, opacity] = await page.evaluate(() => [boxes('sized'), seen('sized')] as const);
    expect(opacity).toEqual([1, 1, 1]);
    expect(wrong(tiles, 600, 240)).toEqual([]);
    expect(await page.evaluate(() => ['top', 'sized', 'drill'].flatMap((id) => probe.at(id).getAnimations({ subtree: true })).length)).toBe(0);
  });

  it('lays out a treemap that was closed when it opens, with no motion', async () => {
    const page = await open({ speed: 6, before: readers });
    const seen = await watch(page, () => boxes('closed'), () => page.evaluate(() => app.closed.set(false)));
    // Nothing, and then the tiles in their places. A frame with the layout of the nominal shape may be between.
    expect(seen.length).toBeLessThanOrEqual(3);
    const last = seen.at(-1)!;
    expect(wrong(last, 240, 400)).toEqual([]);
    // The box is taller than wide, so the largest tile is on top.
    expect(last[0]).toEqual([0, 0, 240, expect.closeTo(0.6 * 403 - 3, 0)]);
  });

  it('moves and grows its tiles in step when a value changes, also when it changes again on the way', async () => {
    const page = await open({ speed: 6, before: readers });
    const before = await page.evaluate(() => boxes('top'));
    const seen = await watch(page, () => boxes('top'), async () => {
      await page.evaluate(async () => {
        app.tiles.update((tiles) => tiles.map((tile) => (tile.name === 'e' ? { ...tile, value: 90 } : tile)));
        await probe.wait(100);
        app.tiles.update((tiles) => tiles.map((tile) => (tile.name === 'a' ? { ...tile, value: 70 } : tile)));
      });
    });
    expect(seen[0]).toEqual(before);
    expect(seen.length).toBeGreaterThan(8);
    const root = await page.evaluate(() => probe.box('top'));
    expect(wrong(seen.at(-1)!, root.width, root.height)).toEqual([]);
    // No jump: in a frame no edge goes a large part of its way.
    for (let at = 0; at < 5; at++) {
      for (let side = 0; side < 4; side++) {
        const way = seen.map((tiles) => tiles[at]![side]!);
        const span = Math.max(...way) - Math.min(...way);
        const steps = way.slice(1).map((value, index) => Math.abs(value - way[index]!));
        if (span > 20) expect(Math.max(...steps), `side ${side} of tile ${at}: ${way}`).toBeLessThan(0.6 * span);
      }
    }
    // The tiles never leave the box on the way.
    for (const tiles of seen) for (const [x, y, width, height] of tiles) {
      expect(Math.min(x!, y!)).toBeGreaterThan(-2);
      expect(x! + width!).toBeLessThan(root.width + 2);
      expect(y! + height!).toBeLessThan(root.height + 2);
    }
  });

  it('glides and grows its tiles from where they are when new data changes their order, also halfway', async () => {
    const page = await open({ speed: 6, before: readers });
    const read = () => ['Rent', 'Food', 'Travel', 'Health', 'Books'].map((name) => [probe.box(name).x, probe.box(name).y, probe.box(name).width, probe.box(name).height]);
    // The treemap is under the window, where its tiles first shrink to the size they enter from.
    const before = (await watch(page, read, async () => {})).at(-1);
    const seen = await watch(page, read, () =>
      page.evaluate(async () => {
        app.period.set('summer');
        await probe.wait(300);
        app.period.set('spring');
        await probe.wait(300);
        app.period.set('summer');
      }),
    );
    expect(seen[0]).toEqual(before);
    expect(seen.length).toBeGreaterThan(10);
    for (let at = 0; at < 5; at++) {
      for (let side = 0; side < 4; side++) {
        const way = seen.map((tiles) => tiles[at]![side]!);
        const span = Math.max(...way) - Math.min(...way);
        const steps = way.slice(1).map((value, index) => Math.abs(value - way[index]!));
        if (span > 20) expect(Math.max(...steps), `side ${side} of tile ${at}: ${way}`).toBeLessThan(0.6 * span);
      }
    }
    const root = await page.evaluate(() => probe.box('sorted'));
    expect(wrong(await page.evaluate(() => boxes('sorted')), root.width, root.height)).toEqual([]);
  });

  // Travel grows from the third tile to the largest, and new data puts it first in the list, so the page
  // would paint it below all others. Two tiles of about one size that change places, as Health and Books
  // do, still pass over each other: one of them is in front, whichever it is.
  it('keeps the tile that grows most in front of the larger ones it passes on the way', async () => {
    const page = await open({ speed: 6 });
    const seen = await watch(
      page,
      () => {
        const tiles = [...document.querySelectorAll<HTMLElement>('#sorted > li')].map((tile) => ({ name: tile.id, z: Number(getComputedStyle(tile).zIndex) || 0, box: tile.getBoundingClientRect() }));
        /** The largest part of each tile that one tile in front of it covers. */
        return Object.fromEntries(
          tiles.map((tile, at) => {
            const parts = tiles.map((other, next) => {
              if (other === tile || !(other.z > tile.z || (other.z === tile.z && next > at))) return 0;
              const width = Math.min(other.box.right, tile.box.right) - Math.max(other.box.left, tile.box.left);
              const height = Math.min(other.box.bottom, tile.box.bottom) - Math.max(other.box.top, tile.box.top);
              return width > 0 && height > 0 ? (width * height) / (tile.box.width * tile.box.height) : 0;
            });
            return [tile.name, Math.max(...parts)];
          }),
        );
      },
      () => page.evaluate(() => app.period.set('summer')),
    );
    expect(seen.length).toBeGreaterThan(8);
    const most = (name: string) => Math.max(...seen.map((covered) => covered[name]!));
    expect(most('Travel')).toBeLessThan(0.1);
    // Rent and Food are the large ones, and a small tile in front of them leaves most of them in sight.
    expect(most('Rent')).toBeLessThan(0.75);
    expect(most('Food')).toBeLessThan(0.75);
    expect(await page.evaluate(() => [...document.querySelectorAll('#sorted > li')].map((tile) => tile.id))).toEqual(['Travel', 'Rent', 'Food', 'Books', 'Health']);
  });

  it('draws the line of the focus outside the tile in the ring color, apart from the line of a pressed one', async () => {
    const page = await open({ motion: 'none' });
    const look = () =>
      page.evaluate(() => {
        const tile = getComputedStyle(probe.at('Rent'));
        const ring = Object.assign(document.createElement('i'), { style: 'color: var(--ring)' });
        document.body.append(ring);
        const color = getComputedStyle(ring).color;
        ring.remove();
        return tile.outlineStyle !== 'none' && tile.outlineColor === color && tile.outlineOffset === '1px';
      });
    await page.evaluate(() => probe.at('Rent-press').setAttribute('aria-pressed', 'true'));
    expect(await look()).toBe(false);
    await page.focus('#back');
    // WebKit on macOS tabs to a button with Alt alone.
    await page.keyboard.press(engine === 'webkit' ? 'Alt+Tab' : 'Tab');
    expect(await page.evaluate(() => document.activeElement!.id)).toBe('Rent-press');
    expect(await look()).toBe(true);
  });

  it('keeps the focus on a tile that new data moves to another place in the list', async () => {
    const page = await open({ speed: 3 });
    for (const name of ['Rent', 'Travel', 'Books']) {
      await page.focus(`#${name}-press`);
      for (const period of ['summer', 'spring']) {
        await page.evaluate(async (period) => (app.period.set(period), await probe.drawn()), period);
        expect(await page.evaluate(() => document.activeElement!.id), `${name} in ${period}`).toBe(`${name}-press`);
      }
    }
    // A person who left does not get it back.
    await page.evaluate(() => (document.activeElement as HTMLElement).blur());
    await page.evaluate(async () => (app.period.set('summer'), await probe.drawn()));
    expect(await page.evaluate(() => document.activeElement!.tagName)).toBe('BODY');
  });

  it('keeps the space between two tiles while the line between them moves', async () => {
    const page = await open({ speed: 6, before: readers });
    const set = (a: number) => page.evaluate((a) => app.tiles.set([{ name: 'a', value: a }, { name: 'b', value: 2 }]), a);
    await watch(page, () => boxes('top'), () => set(3));
    const seen = await watch(page, () => boxes('top'), () => set(6));
    const spaces = seen.map(([a, b]) => b![0]! - a![0]! - a![2]!);
    expect(spaces.length).toBeGreaterThan(8);
    expect(Math.min(...spaces), `${spaces}`).toBeGreaterThan(0);
    expect(Math.max(...spaces), `${spaces}`).toBeLessThan(6);
  });

  it('follows a new size at once and lays out again when it rests', async () => {
    const page = await open({ speed: 6, before: readers });
    const seen = await watch(page, () => [probe.box('sized').width, ...boxes('sized')] as [number, ...number[][]], () => page.evaluate(() => app.width.set(150)));
    expect(seen[1]![0]).toBe(150);
    // The same layout, narrower.
    expect(seen[1]!.slice(1).map((box) => (box as number[])[3])).toEqual(seen[0]!.slice(1).map((box) => (box as number[])[3]));
    expect(wrong(seen[1]!.slice(1) as number[][], 150, 240)).toEqual([]);
    const last = seen.at(-1)!.slice(1) as number[][];
    expect(last[0]![2]).toBe(150);
    expect(wrong(last, 150, 240)).toEqual([]);
  });

  it('hides a label that does not fit, and keeps it in the name', async () => {
    const page = await open({ before: readers });
    const labels = new Set<string>();
    for (const width of [600, 240, 80, 40]) {
      await page.evaluate((width) => app.width.set(width), width);
      const at = await page.evaluate(
        () =>
          probe.rest(() =>
            ['photos', 'music', 'mail'].map((name) => {
              const { width, height } = probe.box(`sized-${name}`);
              return { fits: width >= 48 && height >= 28, opacity: getComputedStyle(probe.at(`label-${name}`)).opacity };
            }),
          ),
        undefined,
      );
      for (const { fits, opacity } of at.at(-1)!) {
        expect(opacity, `at ${width}px`).toBe(fits ? '1' : '0');
        labels.add(opacity);
      }
    }
    expect([...labels].sort()).toEqual(['0', '1']);
    expect(await page.getByRole('list', { name: 'Sized' }).ariaSnapshot()).toContain('listitem: mail');
  });

  it('enters a new tile and gives the place of one that left to the others', async () => {
    const page = await open({ speed: 6, before: readers });
    const added = await watch(page, () => seen('top'), () => page.evaluate(() => app.tiles.update((tiles) => [...tiles, { name: 'f', value: 30 }])));
    expect(added.filter((at) => at.length === 6 && at[5]! > 0 && at[5]! < 1).length).toBeGreaterThan(2);
    expect(added.at(-1)).toEqual(Array(6).fill(1));
    const gone = await watch(page, () => seen('top'), () => page.evaluate(() => app.tiles.update((tiles) => tiles.slice(1))));
    expect(gone.some((at) => at.length === 6 && at[0]! < 1 && at[0]! > 0)).toBe(true);
    expect(gone.at(-1)).toHaveLength(5);
    const root = await page.evaluate(() => probe.box('top'));
    expect(wrong(await page.evaluate(() => boxes('top')), root.width, root.height)).toEqual([]);
  });

  it('is empty below the screen, and shows its tiles from the largest to the smallest when it comes into view', async () => {
    const page = await open({ speed: 6, before: readers });
    expect(await page.evaluate(async () => (await probe.rest(() => seen('below'))).at(-1))).toEqual(Array(8).fill(0));
    const values = await watch(page, () => seen('below'), () => page.evaluate(() => probe.at('below').scrollIntoView({ block: 'center' })));
    expect(values.at(-1)).toEqual(Array(8).fill(1));
    for (const at of values) expect(at).toEqual([...at].sort((a, b) => b - a));
    expect(values.filter((at) => at[0]! - at[7]! > 0.2).length).toBeGreaterThan(2);
  });

  it.each(['reduced', 'none', 'system'] as const)('holds nothing back and moves nothing: %s', async (motion) => {
    const page = await open({ before: readers, ...(motion === 'system' ? { system: 'reduce' } : { motion }) });
    expect(await page.evaluate(() => seen('below'))).toEqual(Array(8).fill(1));
    const places = await watch(page, () => boxes('top'), () => page.evaluate(() => app.tiles.update((tiles) => tiles.map((tile) => (tile.name === 'e' ? { ...tile, value: 90 } : tile)))));
    expect(places).toHaveLength(2);
  });

  it('prints a treemap that has not been in view', async () => {
    const page = await open({ before: readers });
    await page.emulateMedia({ media: 'print' });
    expect(await page.evaluate(async () => (await probe.rest(() => seen('below'))).at(-1))).toEqual(Array(8).fill(1));
  });

  it('grows the next level out of the pressed tile, with the focus on its first tile, and shrinks it back', async () => {
    const page = await open({ speed: 6, before: readers });
    const scales = () => {
      const read = (name: string) => {
        const tile = document.getElementById(`${name}-tile`);
        return tile ? Number(new DOMMatrix(getComputedStyle(tile).transform).a.toFixed(3)) : undefined;
      };
      return [read('photos'), read('beach')];
    };
    await page.focus('#photos-button');
    const into = await watch(page, scales, () => page.keyboard.press('Enter'));
    expect(into.some(([, beach]) => beach! < 0.97)).toBe(true);
    expect(into.some(([photos]) => photos! > 1)).toBe(true);
    expect(into.at(-1)).toEqual([undefined, 1]);
    expect(await page.evaluate(() => document.activeElement!.id)).toBe('beach-button');
    const back = await watch(page, scales, () =>
      page.evaluate(() => {
        app.path.set('');
        app.drill().focusItem('photos');
      }),
    );
    expect(back.some(([photos]) => photos! > 1)).toBe(true);
    expect(back.some(([, beach]) => beach! < 1)).toBe(true);
    expect(back.at(-1)).toEqual([1, undefined]);
    expect(await page.evaluate(() => document.activeElement!.id)).toBe('photos-button');
  });

  it('draws a level that zooms no further than its box, with room for the line around a tile', async () => {
    const page = await open();
    const [cut, overflow, margin] = await page.evaluate(() => {
      const style = getComputedStyle(probe.at('drill'));
      return [CSS.supports('overflow-clip-margin', '1px'), style.overflow, style.getPropertyValue('overflow-clip-margin')];
    });
    expect([overflow, margin]).toEqual(cut ? ['clip', '4px'] : ['visible', '']);
  });

  it('presses nothing of the next level with the second click of a double click, or with a key that stays down', async () => {
    const page = await open({ before: readers });
    const photos = await page.evaluate(() => {
      probe.at('drill').scrollIntoView({ block: 'center' });
      return probe.box('photos-button');
    });
    await page.mouse.click(photos.x + 20, photos.y + 20);
    await page.evaluate(() => probe.drawn());
    await page.mouse.down({ clickCount: 2 });
    await page.mouse.up({ clickCount: 2 });
    expect(await page.evaluate(() => app.opened)).toEqual(['photos']);
    await page.click('#back');
    await page.evaluate(async () => {
      await probe.rest(() => probe.at('drill').children.length);
      app.opened.length = 0;
    });
    await page.focus('#photos-button');
    await page.keyboard.down('Enter');
    await page.evaluate(() => probe.drawn());
    for (let i = 0; i < 3; i++) await page.keyboard.down('Enter');
    await page.keyboard.up('Enter');
    expect(await page.evaluate(() => [app.opened, document.activeElement!.id])).toEqual([['photos'], 'beach-button']);
    await page.keyboard.press('Enter');
    expect(await page.evaluate(() => app.opened)).toEqual(['photos', 'beach']);
  });

  it('goes to the tile beside with an arrow key, in both directions, and stays at an edge', async () => {
    for (const dir of ['ltr', 'rtl'] as const) {
      const page = await open({ before: readers, dir });
      const [toward, away] = dir === 'ltr' ? ['ArrowRight', 'ArrowLeft'] : ['ArrowLeft', 'ArrowRight'];
      const active = () => page.evaluate(() => document.activeElement!.id.replace('-button', ''));
      await page.focus('#before');
      await page.keyboard.press('Tab');
      expect(await active()).toBe('photos');
      const way: string[] = [];
      for (const key of [away!, toward!, 'ArrowDown', 'ArrowDown', 'ArrowUp', away!, 'End', 'Home']) {
        await page.keyboard.press(key);
        way.push(await active());
      }
      expect(way).toEqual(['photos', 'music', 'mail', 'mail', 'music', 'photos', 'mail', 'photos']);
      await page.keyboard.press('Tab');
      expect(await active()).toBe('back');
    }
  });

  it('gives the focus to the treemap when the next level is empty', async () => {
    const page = await open({ before: readers });
    await page.focus('#music-button');
    await page.keyboard.press('Enter');
    await page.evaluate(() => probe.drawn());
    expect(await page.evaluate(() => document.activeElement!.id)).toBe('drill');
    await page.keyboard.press('Tab');
    expect(await page.evaluate(() => [document.activeElement!.id, probe.at('drill').hasAttribute('tabindex')])).toEqual(['back', false]);
  });

  it('has the label and the value in the name of a button', async () => {
    const page = await open();
    expect(await page.getByRole('list', { name: 'Files' }).getByRole('button', { name: 'photos 60', exact: true }).count()).toBe(1);
  });

  it('draws the focus around the tile', async () => {
    const page = await open({ before: readers });
    await page.focus('#before');
    await page.keyboard.press('Tab');
    const ring = await page.evaluate(async () => (await probe.rest(() => ['photos', 'music'].map((name) => getComputedStyle(probe.at(`${name}-tile`)).outlineStyle))).at(-1));
    expect(ring).toEqual(['solid', 'none']);
  });
});
