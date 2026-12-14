// The progress of an attachment with the real `motion-morph`, and the files of the upload demo as
// they enter and leave the list. jsdom has no layout and runs no transition.
import { expect, it } from 'vitest';

import { buildPage, describeMotion } from './harness';
import type { App } from './pages/attachment';

declare const app: App;

const TREE = 'projects/registry/styles/ui-sdk-nova/ui';
const source = () =>
  buildPage('attachment', [
    ...['attachment', 'button', 'progress'].map((name) => `${TREE}/${name}/${name}.ts`),
    'projects/docs/src/app/examples/attachment/upload-demo.ts',
  ]);
const sorted = (values: readonly number[]) => [...values].sort((a, b) => a - b);

describeMotion('attachment upload', source, ({ open }) => {
  it('moves the bar through the places between two values, from the start in both directions', async () => {
    for (const dir of ['ltr', 'rtl'] as const) {
      const page = await open({ dir, speed: 3 });
      const seen = await page.evaluate(async () => {
        const bar = () => probe.at('progress').querySelector<HTMLElement>('[data-slot=progress-indicator]')!.getBoundingClientRect();
        const track = probe.at('progress').querySelector('[data-slot=progress-track]')!.getBoundingClientRect();
        await probe.wait(100);
        const widths = probe.rest(() => Math.round((bar().width / track.width) * 1000) / 10);
        app.value.set(80);
        return { widths: await widths, left: bar().left - track.left, right: track.right - bar().right };
      });
      expect(seen.widths[0]).toBeCloseTo(20, 0);
      expect(seen.widths.at(-1)).toBeCloseTo(80, 0);
      expect(seen.widths.length).toBeGreaterThan(5);
      expect(seen.widths).toEqual(sorted(seen.widths));
      expect(dir === 'ltr' ? seen.left : seen.right).toBeCloseTo(0, 0);
    }
  });

  it.each(['reduced', 'none', 'system'] as const)('takes the new width at once: %s', async (motion) => {
    // Level none is speed 0, so it takes no speed of the test.
    const page = await open(motion === 'system' ? { system: 'reduce', speed: 3 } : motion === 'none' ? { motion } : { motion, speed: 3 });
    const widths = await page.evaluate(async () => {
      await probe.wait(100);
      const read = probe.rest(() => probe.at('progress').querySelector('[data-slot=progress-indicator]')!.getBoundingClientRect().width);
      app.value.set(80);
      return read;
    });
    expect(widths).toHaveLength(2);
  });

  it('keeps the height of the attachment when the description takes its place, in each size', async () => {
    const page = await open();
    const heights = await page.evaluate(async () => {
      const seen: number[][] = [];
      for (const size of ['default', 'sm', 'xs'] as const) {
        app.size.set(size);
        app.value.set(20);
        await probe.wait(50);
        const uploading = probe.box('file').height;
        app.value.set(100);
        await probe.wait(50);
        seen.push([uploading, probe.box('file').height]);
      }
      return seen;
    });
    for (const [uploading, done] of heights) expect(uploading).toBe(done);
  });

  it('fills the bar, then fades it into the description, and keeps the focus of the last press', async () => {
    // The demo takes a step each 450ms, whatever the speed of the page.
    const page = await open();
    const seen = await page.evaluate(async () => {
      const demo = probe.at('demo');
      const attach = demo.querySelector('button')!;
      const opacity = (element: Element) => Number(getComputedStyle(element).opacity);
      attach.focus();
      for (let press = 0; press < 5; press++) {
        attach.click();
        await probe.drawn();
      }
      const focus = [document.activeElement === attach, attach.getAttribute('aria-disabled')];
      const file = demo.querySelectorAll('li')[1]!;
      const [bar, text] = [file.querySelector('[data-slot=progress]')!, file.querySelector('[data-slot=attachment-description]')!];
      const fill = bar.querySelector('[data-slot=progress-indicator]')!;
      const track = bar.querySelector('[data-slot=progress-track]')!;
      const frames: [number, number, number][] = [];
      while (opacity(text) < 1 && frames.length < 2000) {
        frames.push([fill.getBoundingClientRect().width / track.getBoundingClientRect().width, opacity(bar), opacity(text)]);
        await new Promise(requestAnimationFrame);
      }
      return { focus, after: document.activeElement === attach, frames, size: file.getBoundingClientRect().height === demo.querySelector('li')!.getBoundingClientRect().height };
    });
    expect(seen.focus).toEqual([true, 'true']);
    expect(seen.after).toBe(true);
    // Full while nothing covers it.
    expect(seen.frames.some(([full, bar]) => full > 0.995 && bar === 1)).toBe(true);
    expect(seen.frames.some(([, bar, text]) => bar < 1 && text > 0 && text < 1)).toBe(true);
    expect(seen.size).toBe(true);
  });

  it('fades a file in, uploads it, fades it out, and hands focus to the file beside it', async () => {
    const page = await open({ speed: 2 });
    const seen = await page.evaluate(async () => {
      const rows = () => [...probe.at('demo').querySelectorAll<HTMLElement>('li')];
      const button = (row: HTMLElement) => row.querySelector('button')!;
      const last = () => (rows()[1] ? Number(getComputedStyle(rows()[1]!).opacity) : -1);
      const start = last();
      const into = probe.rest(last);
      probe.at('demo').querySelector('button')!.click();
      const entering = await into;
      const named = button(rows()[1]!).getAttribute('aria-label');
      button(rows()[1]!).focus();
      const out = probe.rest(last);
      button(rows()[1]!).click();
      const leaving = await out;
      return { start, entering, named, leaving, left: rows().length, focus: document.activeElement === button(rows()[0]!) };
    });
    expect(seen.start).toBe(-1);
    expect(seen.entering.some((opacity) => opacity > 0 && opacity < 1)).toBe(true);
    expect(seen.entering.at(-1)).toBe(1);
    expect(seen.named).toBe('Cancel upload of launch-plan.docx');
    expect(seen.leaving.some((opacity) => opacity > 0 && opacity < 1)).toBe(true);
    expect(seen).toMatchObject({ left: 1, focus: true });
  });
});
