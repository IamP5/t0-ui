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
  /** Whether the region's own image is compared. False for `tokens`, and for a box whose content differs on purpose. */
  readonly pixels: boolean;
  /** Rows upstream draws in this region that the local page does not have. Only the pixel comparison reads it. */
  readonly upstreamOnlyRows?: readonly UpstreamOnlyRow[];
  readonly why: string;
}

/**
 * A row of a region that only upstream draws, found in the baseline by a rect its mask recorded: the
 * rect whose top is `top` px below the region's top. Before the region's pixels are compared, the
 * upstream image loses the rows from that rect's top to the top of the next rect of the same mask,
 * so the rows below it line up with the local page. A shot whose baseline has no such rect, such as
 * a sidebar scrolled to its active item, is compared whole.
 */
export interface UpstreamOnlyRow {
  readonly mask: string;
  readonly top: number;
  readonly why: string;
}

export interface Mask {
  readonly selector: string;
  /** The route ids it applies to. Every route when absent. */
  readonly routes?: readonly string[];
  readonly why: string;
}

/** The part of one region that one route claims, where that differs from the region's own definition. */
export interface RegionClaim {
  /** Replaces the region's rect fields on this route. */
  readonly rect?: readonly RectField[];
  /** Replaces the region's pixels on this route. */
  readonly pixels?: boolean;
  /** The viewport widths the claim applies at. Every viewport when absent. At any other one the region is judged as defined. */
  readonly viewports?: readonly number[];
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
  /** Region name to what this route claims of it. A region without an entry is claimed as it is defined. */
  readonly claims?: Readonly<Record<string, RegionClaim>>;
  /**
   * Present only on a route that does not claim the viewport image, at every viewport or at the
   * widths in `viewports`. Its regions are still judged.
   */
  readonly viewportImage?: { readonly claimed: false; readonly viewports?: readonly number[]; readonly why: string };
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

/** The one region judged by the design tokens of the page. It has no box and no pixels. */
export const TOKENS_REGION = 'tokens';

const ROUTE_KEYS = ['id', 'local', 'upstream', 'shots', 'regions', 'claims', 'viewportImage', 'note'];
const CLAIM_KEYS = ['rect', 'pixels', 'viewports', 'why'];
const VIEWPORT_IMAGE_KEYS = ['claimed', 'viewports', 'why'];
const UPSTREAM_ONLY_ROW_KEYS = ['mask', 'top', 'why'];

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
const hasWhy = (value: { readonly why?: unknown }) => typeof value.why === 'string' && value.why.trim() !== '';

/**
 * Throws on a routes.json that the harness would read as a smaller claim than its author wrote.
 * A misspelled field would otherwise fall back to a default without a word.
 */
export function checkConfig(config: Config, source = ROUTES_PATH): Config {
  const fail = (message: string): never => {
    throw new Error(`${source}: ${message}`);
  };
  const unknownKeys = (value: object, allowed: readonly string[], what: string) => {
    const unknown = Object.keys(value).filter((key) => !allowed.includes(key));
    if (unknown.length > 0) fail(`${what} has the unknown field ${unknown.join(', ')}. Its fields are ${allowed.join(', ')}.`);
  };
  const rectFields = (rect: unknown, what: string) => {
    if (!Array.isArray(rect)) return fail(`${what} rect is not a list.`);
    const bad = rect.filter((field) => !RECT_FIELDS.includes(field));
    if (bad.length > 0) fail(`${what} rect names ${bad.join(', ')}. The rect fields are ${RECT_FIELDS.join(', ')}.`);
    if (new Set(rect).size !== rect.length) fail(`${what} rect names a field twice.`);
  };

  for (const [name, region] of Object.entries(config.regions)) {
    rectFields(region.rect, `region ${name}`);
    if (typeof region.pixels !== 'boolean') fail(`region ${name} pixels is not true or false.`);
    if (name !== TOKENS_REGION && region.rect.length === 0 && !region.pixels) fail(`region ${name} claims no rect field and no pixels, so nothing of it would be judged.`);
    for (const row of region.upstreamOnlyRows ?? []) {
      const what = `region ${name} upstreamOnlyRows`;
      unknownKeys(row, UPSTREAM_ONLY_ROW_KEYS, what);
      if (!config.masks[row.mask]) fail(`${what} names the mask ${row.mask}, which is not defined.`);
      if (typeof row.top !== 'number') fail(`${what} top is not a number.`);
      if (!hasWhy(row)) fail(`${what} has no why.`);
    }
  }

  const ids = new Set<string>();
  for (const route of config.routes) {
    if (ids.has(route.id)) fail(`the route id ${route.id} is listed twice.`);
    ids.add(route.id);
    unknownKeys(route, ROUTE_KEYS, `route ${route.id}`);
    for (const region of route.regions) {
      if (!config.regions[region]) fail(`route ${route.id} names the region ${region}, which is not defined.`);
    }
    for (const shot of config.shotSets[route.shots]) {
      if (!config.viewports[String(shot.viewport)]) fail(`no viewport ${shot.viewport}.`);
    }
    const widths = [...new Set(config.shotSets[route.shots].map((shot) => shot.viewport))];
    const scope = (viewports: unknown, what: string) => {
      if (viewports === undefined) return;
      if (!Array.isArray(viewports)) return fail(`${what} viewports is not a list.`);
      if (viewports.length === 0) fail(`${what} viewports is empty, so it would apply at no shot. Leave the field out to apply at every viewport.`);
      const bad = viewports.filter((width) => !widths.includes(width));
      if (bad.length > 0) fail(`${what} viewports names ${bad.join(', ')}. The route's shots are ${widths.join(', ')} wide.`);
      if (new Set(viewports).size !== viewports.length) fail(`${what} viewports names a width twice.`);
      if (viewports.length === widths.length) fail(`${what} viewports names every viewport of the route. Leave the field out to apply at every viewport.`);
    };

    if (route.claims !== undefined && !isRecord(route.claims)) fail(`route ${route.id} claims is not an object of region name to claim.`);
    for (const [name, claim] of Object.entries(route.claims ?? {})) {
      const what = `route ${route.id} claim on ${name}`;
      if (!route.regions.includes(name)) fail(`${what}: the route has no ${name} region. Its regions are ${route.regions.join(', ')}.`);
      if (name === TOKENS_REGION) fail(`${what}: the ${TOKENS_REGION} region has no box and no pixels to claim a part of.`);
      if (!isRecord(claim)) fail(`${what} is not an object.`);
      unknownKeys(claim, CLAIM_KEYS, what);
      if (!hasWhy(claim)) fail(`${what} has no why.`);
      if (claim.rect === undefined && claim.pixels === undefined) fail(`${what} changes neither rect nor pixels.`);
      if (claim.rect !== undefined) rectFields(claim.rect, what);
      if (claim.pixels !== undefined && typeof claim.pixels !== 'boolean') fail(`${what} pixels is not true or false.`);
      scope(claim.viewports, what);
      const claimed = claimOf(config, route, name, claim.viewports?.[0] ?? widths[0]!);
      if (claimed.rect.length === 0 && !claimed.pixels) fail(`${what} claims no rect field and no pixels, so nothing of the region would be judged. To drop a region, take it out of the route's regions.`);
    }

    if (route.viewportImage !== undefined) {
      const what = `route ${route.id} viewportImage`;
      if (!isRecord(route.viewportImage)) fail(`${what} is not an object.`);
      unknownKeys(route.viewportImage, VIEWPORT_IMAGE_KEYS, what);
      if (route.viewportImage.claimed !== false) fail(`${what} claimed must be false. A route that claims the viewport image has no viewportImage field.`);
      if (!hasWhy(route.viewportImage)) fail(`${what} has no why.`);
      scope(route.viewportImage.viewports, what);
    }
  }
  return config;
}

export const loadConfig = (path = ROUTES_PATH): Config => checkConfig(JSON.parse(readFileSync(path, 'utf8')) as Config, path);

export const shotsOf = (config: Config, route: Route): readonly Shot[] => config.shotSets[route.shots];

const appliesAt = (scoped: { readonly viewports?: readonly number[] } | undefined, viewport: number): boolean => scoped !== undefined && (scoped.viewports?.includes(viewport) ?? true);

/**
 * What `route` claims of the region `name` in a shot `viewport` wide: the region as defined, with
 * the route's claim over it where the claim applies at that viewport.
 */
export function claimOf(config: Config, route: Route, name: string, viewport: number): Region {
  const claim = route.claims?.[name];
  const { rect, pixels, why } = appliesAt(claim, viewport) ? claim! : ({} as Partial<RegionClaim>);
  const region = config.regions[name]!;
  return { ...region, rect: rect ?? region.rect, pixels: pixels ?? region.pixels, why: why ?? region.why };
}

/** The bare name for a region claimed in full, and `prose[x,y,width]` for one claimed in part. */
export function claimLabel(name: string, claim: Region): string {
  if (name === TOKENS_REGION) return name;
  const parts = [...RECT_FIELDS.filter((field) => claim.rect.includes(field)), ...(claim.pixels ? ['pixels'] : [])];
  return parts.length === RECT_FIELDS.length + 1 ? name : `${name}[${parts.join(',')}]`;
}

/** Whether rule 1, the whole viewport image, is judged on `route` in a shot `viewport` wide. */
export const claimsViewportImage = (route: Route, viewport: number): boolean => !appliesAt(route.viewportImage, viewport);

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
