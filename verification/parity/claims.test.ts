// What a route claims of a region, in parity/routes.json: a claim narrows what `pnpm parity` judges,
// and a routes.json that would judge less than its author wrote does not load.
import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';

import { judgeRegion } from '../../parity/lib/judge';
import { ROUTES_PATH, checkConfig, claimLabel, claimOf, claimsViewportImage, loadConfig, type Capture, type Config, type Rect, type Route } from '../../parity/lib/model';

const committed = (): Config => JSON.parse(readFileSync(ROUTES_PATH, 'utf8')) as Config;

/** The committed config with one route added, so a test owns every field of the route it judges. */
function withRoute(route: Partial<Route> & Record<string, unknown>): { config: Config; route: Route } {
  const base = committed();
  const added = { id: 'under-test', local: '/under-test', upstream: '/under-test', shots: 'main', regions: ['header', 'footer'], ...route } as Route;
  return { config: { ...base, routes: [...base.routes, added] }, route: added };
}

function png(width: number, height: number, grey: number): Buffer {
  const image = new PNG({ width, height });
  for (let i = 0; i < width * height; i++) image.data.set([grey, grey, grey, 255], i * 4);
  return PNG.sync.write(image);
}

function captureOf(footer: Rect | null, grey: number): Capture {
  const visible = footer !== null;
  return {
    dom: {
      url: 'http://localhost/under-test',
      path: '/under-test',
      capturedAt: '2026-12-06T12:00:00.000Z',
      viewport: { width: 1440, height: 900 },
      scheme: 'light',
      page: { width: 1440, height: 9000 },
      stable: true,
      regions: { footer: { count: 1, visible, rect: footer ?? { x: 0, y: 0, width: 0, height: 0 }, styles: {} } },
      masks: {},
      tokens: {},
    },
    shot: png(4, 4, 255),
    crops: visible ? { footer: png(footer.width, footer.height, grey) } : {},
  };
}

const upstream = captureOf({ x: 0, y: 6131, width: 1440, height: 96 }, 255);

describe('a route claim on a region', () => {
  const longerPage = captureOf({ x: 0, y: 804, width: 1440, height: 96 }, 255);
  const otherPixels = captureOf({ x: 0, y: 804, width: 1440, height: 96 }, 0);

  it('judges the region as it is defined when the route has no claim on it', () => {
    const { config, route } = withRoute({});
    const verdict = judgeRegion(config, 'footer', upstream, longerPage, claimOf(config, route, 'footer'));
    expect(verdict.pass).toBe(false);
    expect(verdict.failures).toEqual([expect.stringContaining('footer rect.y: 6131 upstream, 804 local')]);
  });

  it('stops judging a rect field the claim leaves out, and still judges the ones it keeps', () => {
    const { config, route } = withRoute({ claims: { footer: { rect: ['x', 'width', 'height'], why: 'The body above is not ported.' } } });
    const claim = claimOf(config, route, 'footer');
    expect(judgeRegion(config, 'footer', upstream, longerPage, claim).pass).toBe(true);

    const tall = judgeRegion(config, 'footer', upstream, captureOf({ x: 0, y: 804, width: 1440, height: 99 }, 255), claim);
    expect(tall.failures.some((failure) => failure.startsWith('footer rect.height: 96 upstream, 99 local'))).toBe(true);
  });

  it('keeps judging pixels when the claim changes only the rect', () => {
    const { config, route } = withRoute({ claims: { footer: { rect: ['x', 'width', 'height'], why: 'The body above is not ported.' } } });
    const verdict = judgeRegion(config, 'footer', upstream, otherPixels, claimOf(config, route, 'footer'));
    expect(verdict.failures).toEqual([expect.stringContaining('footer pixels:')]);
  });

  it('overrides rect and pixels together', () => {
    const { config, route } = withRoute({ claims: { footer: { rect: ['x', 'width'], pixels: false, why: 'Drawn in another style upstream.' } } });
    const claim = claimOf(config, route, 'footer');
    const shorterAndDarker = captureOf({ x: 0, y: 804, width: 1440, height: 40 }, 0);
    expect(judgeRegion(config, 'footer', upstream, shorterAndDarker, claim)).toMatchObject({ pass: true, pixels: undefined });

    const narrow = judgeRegion(config, 'footer', upstream, captureOf({ x: 0, y: 804, width: 1400, height: 40 }, 0), claim);
    expect(narrow.failures).toEqual([expect.stringContaining('footer rect.width: 1440 upstream, 1400 local')]);
  });

  it('judges hidden or shown whatever the claim', () => {
    const { config, route } = withRoute({ claims: { footer: { rect: ['x'], pixels: false, why: 'Drawn in another style upstream.' } } });
    const claim = claimOf(config, route, 'footer');
    const hidden = captureOf(null, 255);
    expect(judgeRegion(config, 'footer', upstream, hidden, claim).failures).toEqual([expect.stringContaining('shown upstream at this shot and hidden locally')]);
    expect(judgeRegion(config, 'footer', hidden, upstream, claim).failures).toEqual([expect.stringContaining('hidden upstream at this shot and shown locally')]);
  });

  it('prints what a region claimed in part still claims, and the bare name for one claimed in full', () => {
    const { config, route } = withRoute({
      regions: ['header', 'footer', 'prose', 'tokens'],
      claims: { footer: { rect: ['x', 'width', 'height'], why: 'The body above is not ported.' } },
    });
    const label = (name: string) => claimLabel(name, claimOf(config, route, name));
    expect(label('header')).toBe('header');
    expect(label('footer')).toBe('footer[x,width,height,pixels]');
    expect(label('prose')).toBe('prose[x,y,width]');
    expect(label('tokens')).toBe('tokens');
  });
});

describe('routes.json validation', () => {
  const load = (route: Record<string, unknown>) => () => checkConfig(withRoute(route).config, 'routes.json');

  it('accepts a claim that narrows a region and a route that does not claim the viewport image', () => {
    expect(load({ claims: { footer: { rect: ['x', 'width'], pixels: false, why: 'Another style.' } }, viewportImage: { claimed: false, why: 'The body is not ported.' } })).not.toThrow();
  });

  it.each([
    ['a claim with nothing claimed', { claims: { footer: { rect: [], pixels: false, why: 'Not ours.' } } }, /claims no rect field and no pixels/],
    ['a misspelled claim field', { claims: { footer: { pixel: false, why: 'Not ours.' } } }, /unknown field pixel/],
    ['a misspelled rect field', { claims: { footer: { rect: ['x', 'widht'], why: 'Not ours.' } } }, /rect names widht/],
    ['a rect that is not a list', { claims: { footer: { rect: 'x', why: 'Not ours.' } } }, /rect is not a list/],
    ['pixels that is not a boolean', { claims: { footer: { pixels: 'false', why: 'Not ours.' } } }, /pixels is not true or false/],
    ['a claim without a why', { claims: { footer: { pixels: false } } }, /has no why/],
    ['a claim that changes nothing', { claims: { footer: { why: 'Not ours.' } } }, /changes neither rect nor pixels/],
    ['a claim on a region the route does not list', { claims: { hero: { pixels: false, why: 'Not ours.' } } }, /the route has no hero region/],
    ['a claim on the tokens region', { regions: ['header', 'tokens'], claims: { tokens: { pixels: true, why: 'Not ours.' } } }, /tokens region has no box/],
    ['a misspelled route field', { claim: { footer: { pixels: false, why: 'Not ours.' } } }, /unknown field claim\b/],
    ['a viewport image without a why', { viewportImage: { claimed: false } }, /viewportImage has no why/],
    ['a viewport image that is claimed in a field', { viewportImage: { claimed: true, why: 'Ours.' } }, /claimed must be false/],
    ['a misspelled viewport image field', { viewportImage: { claimed: false, why: 'Not ours.', viewports: [1440] } }, /unknown field viewports/],
  ])('rejects %s', (_name, route, message) => {
    expect(load(route)).toThrow(message);
  });

  it('rejects a region defined with nothing to judge, other than tokens', () => {
    const base = committed();
    const config = { ...base, regions: { ...base.regions, footer: { ...base.regions['footer']!, rect: [], pixels: false } } };
    expect(() => checkConfig(config, 'routes.json')).toThrow(/region footer claims no rect field and no pixels/);
  });
});

describe('the committed routes.json', () => {
  const config = loadConfig();
  const RHEA = ['attachment', 'bubble', 'code-block', 'drawer', 'marker', 'message', 'message-scroller', 'trace'].map((name) => `docs-component-${name}`);
  const BODY_NOT_PORTED = ['blocks', 'charts-area', 'examples-dashboard'];

  it('claims in part exactly the regions the operator confirmed on 2026-12-08', () => {
    const partial = config.routes.flatMap((route) =>
      route.regions
        .map((name) => claimLabel(name, claimOf(config, route, name)))
        .filter((label) => label.includes('['))
        .map((label) => `${route.id} ${label}`),
    );
    const expected = config.routes.flatMap((route) => [
      ...(route.id === 'home' ? ['home cards[x,width]'] : []),
      ...(['home', ...BODY_NOT_PORTED].includes(route.id) ? [`${route.id} footer[x,width,height,pixels]`] : []),
      ...(route.regions.includes('prose') ? [`${route.id} prose[x,y,width]`] : []),
      ...(RHEA.includes(route.id) ? [`${route.id} preview[x,y,width]`, `${route.id} code-chrome[x,width,height,pixels]`] : []),
    ]);
    expect(partial.sort()).toEqual(expected.sort());
    const prose = config.routes.filter((route) => route.regions.includes('prose')).length;
    expect(partial).toHaveLength(1 + 4 + prose + RHEA.length + RHEA.length);
  });

  it('leaves the viewport image unclaimed on the routes whose first screen is not ported, and on no other', () => {
    const unclaimed = config.routes.filter((route) => !claimsViewportImage(route)).map((route) => route.id);
    expect(unclaimed.sort()).toEqual([...BODY_NOT_PORTED, 'create', ...RHEA].sort());
  });

  it('gives every claim and every unclaimed viewport image a reason', () => {
    for (const route of config.routes) {
      for (const claim of Object.values(route.claims ?? {})) expect(claim.why.length).toBeGreaterThan(40);
      if (route.viewportImage) expect(route.viewportImage.why.length).toBeGreaterThan(40);
    }
  });
});
