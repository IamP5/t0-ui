// The file dropzone in a real browser: the icon rises and the border changes while files are over
// the zone, the zone shakes for a file it refuses, and a file opens its row as it comes and closes
// it as it leaves. A drop and a paste are here because jsdom has no DragEvent and no ClipboardEvent.
import type { Page } from '@playwright/test';
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';
import type { App } from './pages/file-dropzone';

declare const app: App;

const TREE = 'projects/registry/styles/ui-sdk-nova/ui';
const SOURCES = ['file-dropzone/file-dropzone.ts', 'attachment/attachment.ts', 'button/button.ts'].map((file) => `${TREE}/${file}`);

const drag = (tab: Page, type: string, name: string, mime = 'text/plain') =>
  tab.evaluate(
    ([type, name, mime]) => {
      const dataTransfer = new DataTransfer();
      dataTransfer.items.add(new File(['x'], name, { type: mime }));
      probe.at('zone').dispatchEvent(new DragEvent(type, { dataTransfer, bubbles: true, cancelable: true }));
    },
    [type, name, mime] as const,
  );
const over = async (tab: Page, name: string, mime?: string) => {
  await drag(tab, 'dragenter', name, mime);
  await drag(tab, 'dragover', name, mime);
};
const files = (tab: Page) => tab.evaluate(() => app.files().map((file) => file.name));
const rows = (tab: Page) => tab.evaluate(() => [...probe.at('list').children].map((row) => row.id));

describeMotion('file-dropzone', () => buildPage('file-dropzone', SOURCES), ({ open }) => {
  const start = async (options?: Parameters<typeof open>[0]) => {
    const tab = await open(options);
    await tab.waitForSelector('#c');
    return tab;
  };

  it('opens with its files in place', async () => {
    const tab = await start({ speed: 4 });
    expect(await tab.evaluate(() => [probe.box('a').height, getComputedStyle(probe.at('a')).opacity, probe.at('a').getAnimations().length])).toEqual([50, '1', 0]);
  });

  it('lifts the icon and changes the border while it would take the files, and takes a drop', async () => {
    const tab = await start({ speed: 2 });
    const look = () => tab.evaluate(() => ({ y: probe.box('icon').y, border: getComputedStyle(probe.at('zone')).borderColor }));
    const rest = await look();
    await over(tab, 'd');
    await tab.waitForFunction((y) => probe.box('icon').y === y - 4, rest.y);
    expect((await look()).border).not.toBe(rest.border);
    await drag(tab, 'drop', 'd');
    await tab.waitForFunction((y) => probe.box('icon').y === y, rest.y);
    expect(await files(tab)).toEqual(['a', 'b', 'c', 'd']);
  });

  it('keeps the icon down over files it will not take, and shakes when they are dropped', async () => {
    const tab = await start({ speed: 2 });
    const { y, x } = await tab.evaluate(() => ({ y: probe.box('icon').y, x: probe.box('zone').x }));
    await over(tab, 'd', 'image/png');
    await tab.waitForFunction(() => probe.at('zone').hasAttribute('data-drag-reject'));
    expect(await tab.evaluate(() => probe.box('icon').y)).toBe(y);
    await drag(tab, 'drop', 'd', 'image/png');
    await tab.waitForFunction((x) => Math.abs(probe.box('zone').x - x) > 1, x);
    await tab.waitForFunction(() => !probe.at('zone').hasAttribute('data-shake'));
    expect(await tab.evaluate(() => probe.box('zone').x)).toBe(x);
    expect(await files(tab)).toEqual(['a', 'b', 'c']);
  });

  it('starts the shake over for the next refusal', async () => {
    const tab = await start({ speed: 6 });
    await drag(tab, 'drop', 'd', 'image/png');
    const times = await tab.evaluate(async () => {
      const time = () => Number(probe.at('zone').getAnimations().find((one) => one instanceof CSSAnimation)?.currentTime ?? -1);
      while (time() < 300) await probe.drawn();
      const before = time();
      const dataTransfer = new DataTransfer();
      dataTransfer.items.add(new File(['x'], 'e', { type: 'image/png' }));
      probe.at('zone').dispatchEvent(new DragEvent('drop', { dataTransfer, bubbles: true, cancelable: true }));
      await probe.drawn();
      return [before, time()];
    });
    expect(times[1]).toBeGreaterThanOrEqual(0);
    expect(times[1]).toBeLessThan(times[0]!);
  });

  it('opens the row of a new file, and pushes down what is below it', async () => {
    const tab = await start({ speed: 3 });
    const seen = await tab.evaluate(async () => {
      const below = probe.box('below').y;
      app.add('d');
      await probe.drawn();
      const frames = await probe.rest(() => ({ height: probe.box('d').height, opacity: Number(getComputedStyle(probe.at('d')).opacity), below: probe.box('below').y }));
      return { below, frames };
    });
    expect(seen.frames[0]!.height).toBeLessThan(25);
    expect(seen.frames[0]!.opacity).toBeLessThan(0.5);
    expect(seen.frames.at(-1)).toEqual({ height: 50, opacity: 1, below: seen.below + 50 });
    const heights = seen.frames.map(({ height }) => height);
    expect(heights).toEqual([...heights].sort((a, b) => a - b));
  });

  it('closes the row of a removed file, with focus on the next one at once', async () => {
    const tab = await start({ speed: 3 });
    await tab.evaluate(() => probe.at('a').focus());
    await tab.keyboard.press('ArrowDown');
    await tab.keyboard.press('Delete');
    expect(await files(tab)).toEqual(['a', 'c']);
    expect(await rows(tab)).toEqual(['a', 'b', 'c']);
    expect(await tab.evaluate(() => [document.activeElement?.id, probe.at('b').inert])).toEqual(['c', true]);
    await tab.waitForFunction(() => !document.getElementById('b'));
    expect(await tab.evaluate(() => document.activeElement?.id)).toBe('c');
  });

  it('puts focus on the trigger when the last file goes, and the empty list takes no space', async () => {
    const tab = await start({ motion: 'none' });
    await tab.evaluate(() => probe.at('a').focus());
    for (let i = 0; i < 3; i++) await tab.keyboard.press('Delete');
    await tab.waitForFunction(() => probe.at('list').children.length === 0);
    expect(await tab.evaluate(() => [document.activeElement?.id, getComputedStyle(probe.at('list')).display])).toEqual(['trigger', 'none']);
  });

  it('takes a paste while focus is inside the zone', async () => {
    const tab = await start({ motion: 'none' });
    await tab.evaluate(() => {
      const clipboardData = new DataTransfer();
      clipboardData.items.add(new File(['x'], 'pasted', { type: 'text/plain' }));
      probe.at('trigger').focus();
      probe.at('trigger').dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true, cancelable: true }));
    });
    await tab.waitForFunction(() => app.files().length === 4);
  });

  it('opens the picker of the browser on Enter', async () => {
    const tab = await start({ motion: 'none' });
    await tab.evaluate(() => probe.at('trigger').focus());
    const [picker] = await Promise.all([tab.waitForEvent('filechooser'), tab.keyboard.press('Enter')]);
    expect(picker.isMultiple()).toBe(true);
    await picker.setFiles({ name: 'picked', mimeType: 'text/plain', buffer: Buffer.from('x') });
    await tab.waitForFunction(() => app.files().length === 4);
  });

  it('adds and removes at once at level none', async () => {
    const tab = await start({ motion: 'none' });
    await tab.evaluate(async () => {
      app.add('d');
      await probe.drawn();
    });
    expect(await tab.evaluate(() => [probe.box('d').height, getComputedStyle(probe.at('d')).opacity])).toEqual([50, '1']);
    await tab.click('#remove-d');
    await tab.waitForFunction(() => !document.getElementById('d'));
  });

  it('fades a file with its row open at once under reduced motion, and does not move the icon or the zone', async () => {
    const tab = await start({ motion: 'reduced', speed: 3 });
    const seen = await tab.evaluate(async () => {
      app.add('d');
      await probe.drawn();
      return probe.rest(() => [probe.box('d').height, Number(getComputedStyle(probe.at('d')).opacity)] as const);
    });
    // The first frame is the start of the enter, before the row opens.
    expect(new Set(seen.slice(1).map(([height]) => height))).toEqual(new Set([50]));
    expect(seen.some(([, opacity]) => opacity > 0 && opacity < 1)).toBe(true);
    const before = await tab.evaluate(() => [probe.box('icon').y, probe.box('zone').x]);
    await over(tab, 'e');
    await tab.waitForFunction(() => probe.at('zone').hasAttribute('data-drag-accept'));
    const still = () => tab.evaluate(() => probe.rest(() => `${probe.box('icon').y} ${probe.box('zone').x}`));
    expect(new Set(await still())).toEqual(new Set([before.join(' ')]));
    await drag(tab, 'drop', 'e', 'image/png');
    await tab.waitForFunction(() => probe.at('zone').hasAttribute('data-shake'));
    expect(new Set(await still())).toEqual(new Set([before.join(' ')]));
  });
});
