// A region's pixels are judged over the box its element paints. The crop on disk is cut from the
// floor to the ceiling of the element's edges, so at a fractional position it is one row taller, and
// that row must not decide the verdict. A real difference in size or in pixels still must.
import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';

import { cropBox } from '../../parity/lib/capture';
import { judgeRegion } from '../../parity/lib/judge';
import { ROUTES_PATH, claimOf, type Capture, type Config, type Rect, type Route } from '../../parity/lib/model';

const base = JSON.parse(readFileSync(ROUTES_PATH, 'utf8')) as Config;
const route = {
  id: 'under-test',
  local: '/under-test',
  upstream: '/under-test',
  shots: 'main',
  regions: ['footer'],
  claims: { footer: { rect: ['x', 'width', 'height'], why: 'The body above is not ported.' } },
} as Route;
const config: Config = { ...base, routes: [...base.routes, route] };
const claim = claimOf(config, route, 'footer', 768);
const PAGE = { width: 768, height: 9000 };
const CAP = config.thresholds.regionCropMaxHeight;

type Paint = (column: number, row: number) => number;
/** A different grey on every row and column, so a crop compared one pixel off differs everywhere. */
const element: Paint = (column, row) => (row * 7 + column * 3) % 200;

/**
 * A capture whose footer crop is cut the way `capture.ts` cuts it, from a page drawn the way
 * Chromium draws it: the element paints from the nearest whole pixel of each edge, and the page
 * around it is white.
 */
function captureOf(footer: Rect, paint: Paint = element, masks: Record<string, Rect[]> = {}): Capture {
  const crop = cropBox(footer, PAGE, CAP)!;
  const left = Math.round(footer.x);
  const top = Math.round(footer.y);
  const right = Math.round(footer.x + footer.width);
  const bottom = Math.round(footer.y + footer.height);
  const image = new PNG({ width: crop.width, height: crop.height });
  for (let y = 0; y < crop.height; y++) {
    for (let x = 0; x < crop.width; x++) {
      const column = crop.x + x;
      const row = crop.y + y;
      const inside = column >= left && column < right && row >= top && row < bottom;
      const grey = inside ? paint(column - left, row - top) : 255;
      image.data.set([grey, grey, grey, 255], (y * crop.width + x) * 4);
    }
  }
  return {
    dom: {
      url: 'http://localhost/under-test',
      path: '/under-test',
      capturedAt: '2026-12-06T12:00:00.000Z',
      viewport: { width: 768, height: 1024 },
      scheme: 'light',
      page: PAGE,
      stable: true,
      regions: { footer: { count: 1, visible: true, rect: footer, styles: {} } },
      masks,
      tokens: {},
    },
    shot: PNG.sync.write(new PNG({ width: 4, height: 4 })),
    crops: { footer: PNG.sync.write(image) },
  };
}

const judge = (upstream: Capture, local: Capture) => judgeRegion(config, 'footer', upstream, local, claim);
const rows = (capture: Capture) => PNG.sync.read(capture.crops['footer']!).height;

describe('a region at a fractional position', () => {
  it('passes against the same region at a whole position, though its crop is one row taller', () => {
    const upstream = captureOf({ x: 0, y: 1753.75, width: 768, height: 56 });
    const local = captureOf({ x: 0, y: 1876, width: 768, height: 56 });
    expect([rows(upstream), rows(local)]).toEqual([57, 56]);

    expect(judge(upstream, local)).toMatchObject({ pass: true, pixels: { diffPixels: 0, comparedPixels: 768 * 56 } });
    expect(judge(local, upstream)).toMatchObject({ pass: true, pixels: { diffPixels: 0, comparedPixels: 768 * 56 } });
  });

  it('passes when both crops are the same size and the fraction moved the element one row down in one of them', () => {
    const upstream = captureOf({ x: 0, y: 1753.75, width: 768, height: 56.25 });
    const local = captureOf({ x: 0, y: 1876, width: 768, height: 56.25 });
    expect([rows(upstream), rows(local)]).toEqual([57, 57]);

    expect(judge(upstream, local)).toMatchObject({ pass: true, pixels: { diffPixels: 0, comparedPixels: 768 * 56 } });
  });

  it('passes when a fractional height paints one row more at one position than at the other', () => {
    const upstream = captureOf({ x: 24, y: 287.56, width: 342, height: 410.5 });
    const local = captureOf({ x: 24, y: 288, width: 342, height: 410.5 });
    expect([rows(upstream), rows(local)]).toEqual([412, 411]);

    expect(judge(upstream, local)).toMatchObject({ pass: true, pixels: { diffPixels: 0, comparedPixels: 342 * 410 } });
  });

  it('passes at a fractional x, where the crop is one column wider on each side', () => {
    const upstream = captureOf({ x: 49.94, y: 373.56, width: 290.14, height: 214 });
    const local = captureOf({ x: 50, y: 374, width: 290, height: 214 });

    expect(judge(upstream, local)).toMatchObject({ pass: true, pixels: { diffPixels: 0, comparedPixels: 290 * 214 } });
  });

  it('passes for a region taller than the cap, which is cut one row shorter at a fractional position', () => {
    const upstream = captureOf({ x: 0, y: 198.75, width: 342, height: 5000 });
    const local = captureOf({ x: 0, y: 198, width: 342, height: 5001.5 });

    expect(judge(upstream, local)).toMatchObject({ pass: true, pixels: { diffPixels: 0, comparedPixels: 342 * (CAP - 1) } });
  });

  it('still fails on a real pixel difference', () => {
    const upstream = captureOf({ x: 0, y: 1753.75, width: 768, height: 56 });
    const darkerBand: Paint = (column, row) => (row < 2 ? 0 : element(column, row));
    const local = captureOf({ x: 0, y: 1876, width: 768, height: 56 }, darkerBand);

    const verdict = judge(upstream, local);
    expect(verdict.failures).toEqual([expect.stringContaining('footer pixels:')]);
    expect(verdict.pixels!.ratio).toBeGreaterThan(0.01);
    expect(verdict.pixels!.diffPixels).toBeLessThanOrEqual(768 * 2);
  });

  it('leaves out the pixels under a mask, at the place the mask has in the painted box', () => {
    const upstream = captureOf({ x: 0, y: 1753.75, width: 768, height: 56 });
    const darkerBand: Paint = (column, row) => (row >= 10 && row < 12 ? 0 : element(column, row));
    const band = { x: 0, y: 1876 + 10, width: 768, height: 2 };
    const local = captureOf({ x: 0, y: 1876, width: 768, height: 56 }, darkerBand, { band: [band] });

    expect(judge(upstream, local)).toMatchObject({ pass: true, pixels: { diffPixels: 0, maskedPixels: 768 * 2 } });
  });
});

describe('a region that is really taller', () => {
  it('fails when it is one row taller, at whole positions', () => {
    const upstream = captureOf({ x: 0, y: 1753, width: 768, height: 56 });
    const local = captureOf({ x: 0, y: 1876, width: 768, height: 57 });

    const verdict = judge(upstream, local);
    expect(verdict.failures).toEqual([expect.stringContaining('The sizes differ: 768x56 upstream, 768x57 local.')]);
    expect(verdict.pixels!.diffPixels).toBe(768);
  });

  it('fails when it is one row taller and upstream sits at a fraction, so both crops are 57 rows', () => {
    const upstream = captureOf({ x: 0, y: 1753.75, width: 768, height: 56 });
    const local = captureOf({ x: 0, y: 1876, width: 768, height: 57 });
    expect([rows(upstream), rows(local)]).toEqual([57, 57]);

    expect(judge(upstream, local).failures).toEqual([expect.stringContaining('The sizes differ: 768x56 upstream, 768x57 local.')]);
  });

  it('fails on height when it is past the rect tolerance', () => {
    const upstream = captureOf({ x: 0, y: 1753.75, width: 768, height: 56 });
    const local = captureOf({ x: 0, y: 1876, width: 768, height: 59 });

    expect(judge(upstream, local).failures[0]).toContain('footer rect.height: 56 upstream, 59 local');
  });

  it('does not excuse two rows, though the elements measure less than two pixels apart', () => {
    const upstream = captureOf({ x: 0, y: 1753.75, width: 768, height: 56 });
    const local = captureOf({ x: 0, y: 1876.3, width: 768, height: 57.9 });

    const verdict = judge(upstream, local);
    expect(verdict.failures).toEqual([expect.stringContaining('The sizes differ: 768x56 upstream, 768x58 local.')]);
    expect(verdict.pixels!.diffPixels).toBeGreaterThanOrEqual(768 * 2);
  });
});
