// Upstream's docs sidebar has an AI Elements row that t0 does not draw. The sidebar region takes that
// row out of the upstream image and nothing else: a local sidebar that differs in any other row
// still fails. The images are the sealed baseline of the accordion page, so the row cut is the real one.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';

import { cropBox } from '../../parity/lib/capture';
import { judgeRegion } from '../../parity/lib/judge';
import { BASELINE_DIR, loadConfig, type Capture, type DomCapture } from '../../parity/lib/model';

const config = loadConfig();
const sidebar = config.regions['sidebar']!;

function baseline(route: string, shot: string): Capture {
  const dom = JSON.parse(readFileSync(join(BASELINE_DIR, route, `${shot}.dom.json`), 'utf8')) as DomCapture;
  return { dom, shot: Buffer.alloc(0), crops: { sidebar: readFileSync(join(BASELINE_DIR, route, `${shot}.sidebar.png`)) } };
}

const upstream = baseline('docs-component-accordion', '1440-dark');
const rect = upstream.dom.regions['sidebar']!.rect!;
/** Rows of the crop on disk where the painted box starts: the crop begins at the floor of the top edge. */
const PAINT_OFFSET = Math.round(rect.y) - cropBox(rect, upstream.dom.page, config.thresholds.regionCropMaxHeight)!.y;

/** Rows from the top of the sidebar's painted box, measured in the baseline image. */
const INTRODUCTION: Band = [80, 114];
const AI_ELEMENTS: Band = [148, 182];
/** Blank rows between the Changelog row and the Components group label. */
const GAP: Band = [424, 432];
type Band = readonly [number, number];

/**
 * The upstream sidebar as a local page would draw it without the rows of `bands`: the rows below
 * move up, the bottom fills with the background, and the sidebar-items rows move with them.
 */
function localWithout(...bands: Band[]): Capture {
  const image = PNG.sync.read(upstream.crops['sidebar']!);
  const drop = (y: number) => bands.some(([top, bottom]) => y >= top + PAINT_OFFSET && y < bottom + PAINT_OFFSET);
  const kept = [...Array(image.height).keys()].filter((y) => !drop(y));
  const out = new PNG({ width: image.width, height: image.height });
  for (let y = 0; y < image.height; y++) {
    const from = kept[Math.min(y, kept.length - 1)]!;
    image.data.copy(out.data, y * image.width * 4, from * image.width * 4, (from + 1) * image.width * 4);
  }
  const lift = (y: number) => y - bands.reduce((sum, [top, bottom]) => sum + (y - rect.y >= bottom ? bottom - top : 0), 0);
  const items = upstream.dom.masks['sidebar-items']!.filter((mask) => !bands.some(([top, bottom]) => mask.y - rect.y >= top && mask.y - rect.y < bottom));
  const dom: DomCapture = { ...upstream.dom, masks: { ...upstream.dom.masks, 'sidebar-items': items.map((mask) => ({ ...mask, y: lift(mask.y) })) } };
  return { dom, shot: Buffer.alloc(0), crops: { sidebar: PNG.sync.write(out) } };
}

const judge = (up: Capture, local: Capture) => judgeRegion(config, 'sidebar', up, local, sidebar);

describe('the AI Elements row of the upstream sidebar', () => {
  it('is left out, so a sidebar without it passes with every pixel equal', () => {
    const verdict = judge(upstream, localWithout(AI_ELEMENTS));
    expect(verdict).toMatchObject({ pass: true, pixels: { diffPixels: 0 } });
    expect(verdict.pixels!.comparedPixels + verdict.pixels!.maskedPixels).toBe(rect.width * (rect.height - 34));
  });

  it('fails a sidebar that draws it, as t0 would if it added the row', () => {
    expect(judge(upstream, upstream).failures).toEqual([expect.stringContaining('sidebar pixels:')]);
  });

  it('fails a sidebar that also lacks the Introduction row', () => {
    expect(judge(upstream, localWithout(INTRODUCTION, AI_ELEMENTS)).failures).toEqual([expect.stringContaining('sidebar pixels:')]);
  });

  it('fails a sidebar whose Components group label and active Accordion row sit 8px higher', () => {
    expect(judge(upstream, localWithout(AI_ELEMENTS, GAP)).failures).toEqual([expect.stringContaining('sidebar pixels:')]);
  });

  it('is not looked for in a sidebar scrolled to its active row, which is compared whole', () => {
    const scrolled = baseline('docs-component-carousel', '1440-dark');
    expect(judge(scrolled, scrolled)).toMatchObject({ pass: true, pixels: { diffPixels: 0 } });
    const whole = judge(scrolled, scrolled).pixels!;
    expect(whole.comparedPixels + whole.maskedPixels).toBe(rect.width * rect.height);
  });

  it('is found on every baseline shot whose sidebar is not scrolled, and on no other', () => {
    const [row] = sidebar.upstreamOnlyRows!;
    for (const route of readdirSync(BASELINE_DIR, { withFileTypes: true }).filter((entry) => entry.isDirectory())) {
      for (const file of readdirSync(join(BASELINE_DIR, route.name)).filter((name) => name.endsWith('.dom.json'))) {
        const dom = JSON.parse(readFileSync(join(BASELINE_DIR, route.name, file), 'utf8')) as DomCapture;
        const region = dom.regions['sidebar'];
        if (!region?.visible) continue;
        const offsets = dom.masks[row!.mask]!.map((mask) => Math.round(mask.y - region.rect!.y));
        const unscrolled = offsets[0] === 114 && dom.masks[row!.mask]![0]!.height === 30;
        expect({ shot: `${route.name}/${file}`, found: offsets.includes(row!.top) }).toEqual({ shot: `${route.name}/${file}`, found: unscrolled });
        if (unscrolled) expect(offsets.slice(0, 3)).toEqual([114, 148, 182]);
      }
    }
  });
});
