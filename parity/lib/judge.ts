// Judges a local capture against a baseline capture. Pure: bytes and rects in, verdicts out.
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';

import { cropBox } from './capture';
import type { Capture, Config, DomCapture, Rect, Region, RegionCapture } from './model';

export interface PixelVerdict {
  readonly pass: boolean;
  readonly diffPixels: number;
  /** Pixels outside every mask. The ratio is taken over these. */
  readonly comparedPixels: number;
  readonly maskedPixels: number;
  readonly ratio: number;
  /** The baseline with the differing pixels in red and the masks in grey, as PNG bytes. */
  readonly diff: Buffer;
  readonly reason?: string;
}

const PAD_A = [255, 0, 255, 255] as const;
const PAD_B = [0, 255, 0, 255] as const;

/** A copy of `image` on a `width` by `height` canvas. The part the image does not cover gets `pad`. */
function onCanvas(image: PNG, width: number, height: number, pad: readonly number[]): Buffer {
  const data = Buffer.alloc(width * height * 4);
  for (let i = 0; i < width * height; i++) data.set(pad, i * 4);
  for (let y = 0; y < image.height; y++) {
    image.data.copy(data, y * width * 4, y * image.width * 4, (y + 1) * image.width * 4);
  }
  return data;
}

/**
 * Compares two PNGs outside the mask rects. Rects are in the pixel space of the images. Images of
 * different sizes are compared on the larger canvas, and every pixel only one of them has counts
 * as different.
 */
export function comparePixels(
  baseline: Buffer,
  local: Buffer,
  masks: readonly Rect[],
  thresholds: Pick<Config['thresholds'], 'maxDiffPixelRatio' | 'pixelThreshold'>,
): PixelVerdict {
  const a = PNG.sync.read(baseline);
  const b = PNG.sync.read(local);
  const width = Math.max(a.width, b.width);
  const height = Math.max(a.height, b.height);
  const left = onCanvas(a, width, height, PAD_A);
  const right = onCanvas(b, width, height, PAD_B);

  const masked = new Uint8Array(width * height);
  for (const mask of masks) {
    const x0 = Math.max(0, Math.floor(mask.x));
    const y0 = Math.max(0, Math.floor(mask.y));
    const x1 = Math.min(width, Math.ceil(mask.x + mask.width));
    const y1 = Math.min(height, Math.ceil(mask.y + mask.height));
    // A mask outside the image has x1 below x0, and fill() would read a negative end from the back.
    if (x1 <= x0) continue;
    for (let y = y0; y < y1; y++) masked.fill(1, y * width + x0, y * width + x1);
  }
  let maskedPixels = 0;
  for (let i = 0; i < masked.length; i++) {
    if (!masked[i]) continue;
    maskedPixels++;
    left.set([128, 128, 128, 255], i * 4);
    right.set([128, 128, 128, 255], i * 4);
  }

  const out = new PNG({ width, height });
  const diffPixels = pixelmatch(left, right, out.data, width, height, { threshold: thresholds.pixelThreshold });
  const comparedPixels = width * height - maskedPixels;
  const ratio = comparedPixels === 0 ? 1 : diffPixels / comparedPixels;
  const sizes = a.width === b.width && a.height === b.height ? '' : ` The sizes differ: ${a.width}x${a.height} upstream, ${b.width}x${b.height} local.`;
  const reason =
    comparedPixels === 0
      ? 'the masks cover every pixel, so nothing was compared'
      : ratio > thresholds.maxDiffPixelRatio
        ? `${diffPixels} of ${comparedPixels} unmasked pixels differ, ${percent(ratio)}. The limit is ${percent(thresholds.maxDiffPixelRatio)}.${sizes}`
        : undefined;
  return { pass: reason === undefined, diffPixels, comparedPixels, maskedPixels, ratio, diff: PNG.sync.write(out), reason };
}

export const percent = (ratio: number) => `${(ratio * 100).toFixed(3)}%`;

export interface RegionVerdict {
  readonly region: string;
  readonly pass: boolean;
  /** One line per failed rule. */
  readonly failures: readonly string[];
  /** Differences that explain a failure and never cause one. */
  readonly hints: readonly string[];
  readonly pixels?: PixelVerdict;
}

const shift = (rect: Rect, origin: Rect): Rect => ({ ...rect, x: rect.x - origin.x, y: rect.y - origin.y });
const allMasks = (dom: DomCapture) => Object.values(dom.masks).flat();

/** The mask rects of both sides, each moved into the pixel space of its own crop of the region. */
function cropMasks(baseline: DomCapture, local: DomCapture, name: string, maxHeight: number): Rect[] {
  const masks: Rect[] = [];
  for (const dom of [baseline, local]) {
    const rect = dom.regions[name]?.rect;
    const box = rect && cropBox(rect, dom.page, maxHeight);
    if (box) masks.push(...allMasks(dom).map((mask) => shift(mask, box)));
  }
  return masks;
}

/**
 * `region` is what the route claims of the region, from `claimOf`. Without it the region is judged
 * as it is defined. Hidden or shown is judged whatever the claim.
 */
export function judgeRegion(config: Config, name: string, baseline: Capture, local: Capture, region: Region = config.regions[name]!): RegionVerdict {
  const up: RegionCapture | undefined = baseline.dom.regions[name];
  const here: RegionCapture | undefined = local.dom.regions[name];
  const failures: string[] = [];
  const hints: string[] = [];
  if (!up) return { region: name, pass: false, failures: [`the baseline holds no ${name} region for this shot`], hints };

  if (!region.pixels && region.rect.length === 0) {
    for (const [token, value] of Object.entries(baseline.dom.tokens)) {
      if (value === null) continue;
      const mine = local.dom.tokens[token] ?? null;
      if (mine !== value) failures.push(`token ${token}: ${value} upstream, ${mine ?? 'not set'} local`);
    }
    return { region: name, pass: failures.length === 0, failures, hints };
  }

  if (!up.visible) {
    if (here?.visible) failures.push(`${name} is hidden upstream at this shot and shown locally (${region.selector})`);
    return { region: name, pass: failures.length === 0, failures, hints };
  }
  if (!here || here.count === 0) {
    return { region: name, pass: false, failures: [`${name} was not found locally: nothing matches ${region.selector}`], hints };
  }
  if (!here.visible) {
    return { region: name, pass: false, failures: [`${name} is shown upstream at this shot and hidden locally (${region.selector})`], hints };
  }

  for (const field of region.rect) {
    const off = Math.abs(up.rect![field] - here.rect![field]);
    if (off > config.thresholds.rectTolerancePx) {
      failures.push(`${name} rect.${field}: ${up.rect![field]} upstream, ${here.rect![field]} local, off by ${Math.round(off * 100) / 100}px (limit ${config.thresholds.rectTolerancePx}px)`);
    }
  }
  if (up.count !== here.count) hints.push(`${region.selector} matches ${up.count} upstream and ${here.count} locally`);
  for (const [property, value] of Object.entries(up.styles)) {
    if (property !== 'font-family' && here.styles[property] !== value) hints.push(`${property}: ${value} upstream, ${here.styles[property]} local`);
  }

  let pixels: PixelVerdict | undefined;
  if (region.pixels) {
    const a = baseline.crops[name];
    const b = local.crops[name];
    if (!a) failures.push(`the baseline holds no image of ${name} for this shot`);
    else if (!b) failures.push(`${name} has no pixels to capture locally`);
    else {
      pixels = comparePixels(a, b, cropMasks(baseline.dom, local.dom, name, config.thresholds.regionCropMaxHeight), config.thresholds);
      if (!pixels.pass) failures.push(`${name} pixels: ${pixels.reason}`);
    }
  }
  return { region: name, pass: failures.length === 0, failures, hints: failures.length ? hints : [], pixels };
}

/** The viewport at the top of the page, outside the masks of both sides. */
export function judgeShot(config: Config, baseline: Capture, local: Capture): PixelVerdict {
  return comparePixels(baseline.shot, local.shot, [...allMasks(baseline.dom), ...allMasks(local.dom)], config.thresholds);
}
