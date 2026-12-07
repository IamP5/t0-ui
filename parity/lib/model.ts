// The data the harness works on: what routes.json holds, and what one capture of one shot is.
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const PARITY_DIR = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const ROOT = resolve(PARITY_DIR, '..');
export const ROUTES_PATH = join(PARITY_DIR, 'routes.json');
export const BASELINE_DIR = join(PARITY_DIR, 'baseline');
export const OUT_DIR = join(PARITY_DIR, 'out');

export type Scheme = 'light' | 'dark';
export const RECT_FIELDS = ['x', 'y', 'width', 'height'] as const;
export type RectField = (typeof RECT_FIELDS)[number];
export type Rect = Readonly<Record<RectField, number>>;

export interface Viewport {
  readonly width: number;
  readonly height: number;
}

/** One screenshot of one route: a viewport width and a color scheme. Its id is `1440-light`. */
export interface Shot {
  readonly viewport: number;
  readonly scheme: Scheme;
}
export const shotId = (shot: Shot) => `${shot.viewport}-${shot.scheme}`;

export interface Region {
  /** Matched with querySelector, on the upstream page and on the local page alike. */
  readonly selector: string;
  /** The rect fields that must agree within `rectTolerancePx`. Empty for a region with no box. */
  readonly rect: readonly RectField[];
  /** False for a region judged by its tokens alone. */
  readonly pixels: boolean;
  readonly why: string;
}

export interface Mask {
  readonly selector: string;
  /** The route ids it applies to. Every route when absent. */
  readonly routes?: readonly string[];
  readonly why: string;
}

export interface Route {
  readonly id: string;
  /** The path on the local docs site. */
  readonly local: string;
  /** The path on the upstream site that stands for it, or null when upstream has no such page. */
  readonly upstream: string | null;
  readonly shots: 'main' | 'component';
  readonly regions: readonly string[];
  readonly note?: string;
}

export interface Config {
  readonly upstreamOrigin: string;
  readonly deviceScaleFactor: number;
  /** The instant the page clock starts at on both sides, so a card that prints today prints the same day on every capture. */
  readonly clock: string;
  readonly viewports: Readonly<Record<string, Viewport>>;
  readonly shotSets: Readonly<Record<Route['shots'], readonly Shot[]>>;
  readonly thresholds: {
    readonly maxDiffPixelRatio: number;
    readonly pixelThreshold: number;
    readonly rectTolerancePx: number;
    readonly regionCropMaxHeight: number;
  };
  readonly tokens: { readonly colors: readonly string[]; readonly lengths: readonly string[] };
  readonly regions: Readonly<Record<string, Region>>;
  readonly masks: Readonly<Record<string, Mask>>;
  readonly routes: readonly Route[];
}

export function loadConfig(path = ROUTES_PATH): Config {
  const config = JSON.parse(readFileSync(path, 'utf8')) as Config;
  const ids = new Set<string>();
  for (const route of config.routes) {
    if (ids.has(route.id)) throw new Error(`${path}: the route id ${route.id} is listed twice.`);
    ids.add(route.id);
    for (const region of route.regions) {
      if (!config.regions[region]) throw new Error(`${path}: route ${route.id} names the region ${region}, which is not defined.`);
    }
    for (const shot of config.shotSets[route.shots]) {
      if (!config.viewports[String(shot.viewport)]) throw new Error(`${path}: no viewport ${shot.viewport}.`);
    }
  }
  return config;
}

export const shotsOf = (config: Config, route: Route): readonly Shot[] => config.shotSets[route.shots];

export interface RegionCapture {
  /** How many elements the selector matches. The first one is the region. */
  readonly count: number;
  /** False when nothing matches, or the match has no box or is hidden. */
  readonly visible: boolean;
  /** In page coordinates with the page scrolled to the top. */
  readonly rect: Rect | null;
  /** Computed styles of the element. Printed when the region fails, never a failure alone. */
  readonly styles: Readonly<Record<string, string>>;
}

/** What `<shot>.dom.json` holds. */
export interface DomCapture {
  readonly url: string;
  readonly path: string;
  readonly capturedAt: string;
  readonly viewport: Viewport;
  readonly scheme: Scheme;
  readonly page: { readonly width: number; readonly height: number };
  /** False when three screenshots in a row never came out the same. */
  readonly stable: boolean;
  readonly regions: Readonly<Record<string, RegionCapture>>;
  /** Mask name to the visible rects it covers, in page coordinates. */
  readonly masks: Readonly<Record<string, readonly Rect[]>>;
  /** Token name to its resolved value: a color as `rgba(r, g, b, a)`, a length in px. */
  readonly tokens: Readonly<Record<string, string | null>>;
}

export interface Capture {
  readonly dom: DomCapture;
  /** The viewport at the top of the page, as PNG bytes. */
  readonly shot: Buffer;
  /** Region name to the PNG of its box, cut at `regionCropMaxHeight`. Only regions with pixels. */
  readonly crops: Readonly<Record<string, Buffer>>;
}

export const shotFiles = (dir: string, route: string, shot: Shot) => {
  const base = join(dir, route, shotId(shot));
  return { png: `${base}.png`, dom: `${base}.dom.json`, crop: (region: string) => `${base}.${region}.png` };
};
