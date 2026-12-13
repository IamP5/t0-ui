// What a route claims of a region, in parity/routes.json: a claim narrows what `pnpm parity` judges,
// and a routes.json that would judge less than its author wrote does not load.
import { readFileSync } from 'node:fs';
import { PNG } from 'pngjs';
import { describe, expect, it } from 'vitest';

import { judgeRegion } from '../../parity/lib/judge';
import { ROUTES_PATH, checkConfig, claimLabel, claimOf, claimsViewportImage, loadConfig, shotsOf, type Capture, type Config, type Rect, type Route } from '../../parity/lib/model';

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
    const verdict = judgeRegion(config, 'footer', upstream, longerPage, claimOf(config, route, 'footer', 1440));
    expect(verdict.pass).toBe(false);
    expect(verdict.failures).toEqual([expect.stringContaining('footer rect.y: 6131 upstream, 804 local')]);
  });

  it('stops judging a rect field the claim leaves out, and still judges the ones it keeps', () => {
    const { config, route } = withRoute({ claims: { footer: { rect: ['x', 'width', 'height'], why: 'The body above is not ported.' } } });
    const claim = claimOf(config, route, 'footer', 1440);
    expect(judgeRegion(config, 'footer', upstream, longerPage, claim).pass).toBe(true);

    const tall = judgeRegion(config, 'footer', upstream, captureOf({ x: 0, y: 804, width: 1440, height: 99 }, 255), claim);
    expect(tall.failures.some((failure) => failure.startsWith('footer rect.height: 96 upstream, 99 local'))).toBe(true);
  });

  it('keeps judging pixels when the claim changes only the rect', () => {
    const { config, route } = withRoute({ claims: { footer: { rect: ['x', 'width', 'height'], why: 'The body above is not ported.' } } });
    const verdict = judgeRegion(config, 'footer', upstream, otherPixels, claimOf(config, route, 'footer', 1440));
    expect(verdict.failures).toEqual([expect.stringContaining('footer pixels:')]);
  });

  it('overrides rect and pixels together', () => {
    const { config, route } = withRoute({ claims: { footer: { rect: ['x', 'width'], pixels: false, why: 'Drawn in another style upstream.' } } });
    const claim = claimOf(config, route, 'footer', 1440);
    const shorterAndDarker = captureOf({ x: 0, y: 804, width: 1440, height: 40 }, 0);
    expect(judgeRegion(config, 'footer', upstream, shorterAndDarker, claim)).toMatchObject({ pass: true, pixels: undefined });

    const narrow = judgeRegion(config, 'footer', upstream, captureOf({ x: 0, y: 804, width: 1400, height: 40 }, 0), claim);
    expect(narrow.failures).toEqual([expect.stringContaining('footer rect.width: 1440 upstream, 1400 local')]);
  });

  it('judges hidden or shown whatever the claim', () => {
    const { config, route } = withRoute({ claims: { footer: { rect: ['x'], pixels: false, why: 'Drawn in another style upstream.' } } });
    const claim = claimOf(config, route, 'footer', 1440);
    const hidden = captureOf(null, 255);
    expect(judgeRegion(config, 'footer', upstream, hidden, claim).failures).toEqual([expect.stringContaining('shown upstream at this shot and hidden locally')]);
    expect(judgeRegion(config, 'footer', hidden, upstream, claim).failures).toEqual([expect.stringContaining('hidden upstream at this shot and shown locally')]);
  });

  it('prints what a region claimed in part still claims, and the bare name for one claimed in full', () => {
    const { config, route } = withRoute({
      regions: ['header', 'footer', 'prose', 'tokens'],
      claims: { footer: { rect: ['x', 'width', 'height'], why: 'The body above is not ported.' } },
    });
    const label = (name: string) => claimLabel(name, claimOf(config, route, name, 1440));
    expect(label('header')).toBe('header');
    expect(label('footer')).toBe('footer[x,width,height,pixels]');
    expect(label('prose')).toBe('prose[x,y,width]');
    expect(label('tokens')).toBe('tokens');
  });
});

describe('a claim scoped to viewports', () => {
  const longerPage = captureOf({ x: 0, y: 804, width: 1440, height: 96 }, 255);
  const otherPixels = captureOf({ x: 0, y: 6131, width: 1440, height: 96 }, 0);
  const label = (config: Config, route: Route, viewport: number) => claimLabel('footer', claimOf(config, route, 'footer', viewport));

  it('applies a region claim at the viewports it lists and judges the region as defined at every other', () => {
    const { config, route } = withRoute({ claims: { footer: { pixels: false, viewports: [390], why: 'Another card style at 390.' } } });
    expect(judgeRegion(config, 'footer', upstream, otherPixels, claimOf(config, route, 'footer', 390))).toMatchObject({ pass: true, pixels: undefined });
    expect(label(config, route, 390)).toBe('footer[x,y,width,height]');
    for (const viewport of [768, 1024, 1440, 1920]) {
      expect(judgeRegion(config, 'footer', upstream, otherPixels, claimOf(config, route, 'footer', viewport)).failures).toEqual([expect.stringContaining('footer pixels:')]);
      expect(label(config, route, viewport)).toBe('footer');
    }
  });

  it('keeps judging at its viewport what the scoped claim leaves claimed', () => {
    const { config, route } = withRoute({ claims: { footer: { pixels: false, viewports: [390], why: 'Another card style at 390.' } } });
    const verdict = judgeRegion(config, 'footer', upstream, longerPage, claimOf(config, route, 'footer', 390));
    expect(verdict.failures).toEqual([expect.stringContaining('footer rect.y: 6131 upstream, 804 local')]);
  });

  it('scopes a rect claim the same way', () => {
    const { config, route } = withRoute({ claims: { footer: { rect: ['x', 'width', 'height'], viewports: [390, 768], why: 'The body above is shorter below md.' } } });
    expect(judgeRegion(config, 'footer', upstream, longerPage, claimOf(config, route, 'footer', 768)).pass).toBe(true);
    expect(judgeRegion(config, 'footer', upstream, longerPage, claimOf(config, route, 'footer', 1024)).pass).toBe(false);
  });

  it('leaves the viewport image unclaimed only at the viewports it lists', () => {
    const { route } = withRoute({ viewportImage: { claimed: false, viewports: [390], why: 'A picture upstream below md.' } });
    expect([390, 768, 1024, 1440, 1920].map((viewport) => claimsViewportImage(route, viewport))).toEqual([false, true, true, true, true]);
  });

  it('applies an unscoped claim and an unscoped viewport image at every viewport, as before', () => {
    const { config, route } = withRoute({ claims: { footer: { pixels: false, why: 'Another card style.' } }, viewportImage: { claimed: false, why: 'The body is not ported.' } });
    for (const viewport of [390, 768, 1024, 1440, 1920]) {
      expect(label(config, route, viewport)).toBe('footer[x,y,width,height]');
      expect(claimsViewportImage(route, viewport)).toBe(false);
    }
    expect(claimsViewportImage(withRoute({}).route, 390)).toBe(true);
  });
});

describe('routes.json validation', () => {
  const load = (route: Record<string, unknown>) => () => checkConfig(withRoute(route).config, 'routes.json');

  it('accepts a claim that narrows a region and a route that does not claim the viewport image', () => {
    expect(load({ claims: { footer: { rect: ['x', 'width'], pixels: false, why: 'Another style.' } }, viewportImage: { claimed: false, why: 'The body is not ported.' } })).not.toThrow();
  });

  it('accepts a claim and a viewport image scoped to some of the viewports of the route', () => {
    expect(load({ claims: { footer: { pixels: false, viewports: [390, 768], why: 'Another style.' } }, viewportImage: { claimed: false, viewports: [390], why: 'A picture upstream.' } })).not.toThrow();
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
    ['a misspelled viewport image field', { viewportImage: { claimed: false, why: 'Not ours.', viewport: [1440] } }, /unknown field viewport\b/],
    ['a claim scoped to a viewport the route has no shot at', { shots: 'component', claims: { footer: { pixels: false, viewports: [768], why: 'Not ours.' } } }, /viewports names 768\. The route's shots are 1440, 390 wide/],
    ['a claim scoped to no viewport', { claims: { footer: { pixels: false, viewports: [], why: 'Not ours.' } } }, /viewports is empty/],
    ['a claim scoped to every viewport of the route', { shots: 'component', claims: { footer: { pixels: false, viewports: [390, 1440], why: 'Not ours.' } } }, /names every viewport of the route/],
    ['a claim scoped to a viewport twice', { claims: { footer: { pixels: false, viewports: [390, 390], why: 'Not ours.' } } }, /names a width twice/],
    ['a claim whose viewports is not a list', { claims: { footer: { pixels: false, viewports: 390, why: 'Not ours.' } } }, /viewports is not a list/],
    ['a scoped claim with nothing claimed', { claims: { footer: { rect: [], pixels: false, viewports: [390], why: 'Not ours.' } } }, /claims no rect field and no pixels/],
    ['a viewport image scoped to a viewport the route has no shot at', { shots: 'component', viewportImage: { claimed: false, viewports: [1920], why: 'Not ours.' } }, /viewportImage viewports names 1920/],
    ['a viewport image scoped to no viewport', { viewportImage: { claimed: false, viewports: [], why: 'Not ours.' } }, /viewportImage viewports is empty/],
    ['a viewport image scoped to every viewport of the route', { viewportImage: { claimed: false, viewports: [390, 768, 1024, 1440, 1920], why: 'Not ours.' } }, /viewportImage viewports names every viewport/],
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
  // Upstream draws eight demo pages in rhea. Since 2026-12-12 the docs app draws them under its rhea layer and
  // claims them in full, but for the pixels of two previews at 390.
  const RHEA_390 = ['message', 'message-scroller'].map((name) => `docs-component-${name}`);
  // blocks, charts-area and examples-dashboard had no body until 2026-12-12. They are ported now and claim their
  // pages in full, but for blocks: its image below lg, where upstream shows a stored picture of each block, and
  // its footer's y at 1024, where upstream's Open in v0 button wraps a toolbar.

  const partialAt = (viewport: number) =>
    config.routes
      .filter((route) => shotsOf(config, route).some((shot) => shot.viewport === viewport))
      .flatMap((route) =>
        route.regions
          .map((name) => claimLabel(name, claimOf(config, route, name, viewport)))
          .filter((label) => label.includes('['))
          .map((label) => `${route.id} ${label}`),
      );

  it('claims in part exactly the regions the operator confirmed on 2026-12-08', () => {
    const partial = partialAt(1440);
    const expected = config.routes.flatMap((route) => [
      ...(route.id === 'home' ? ['home cards[x,width]'] : []),
      ...(route.id === 'home' ? ['home footer[x,width,height,pixels]'] : []),
      ...(route.regions.includes('prose') ? [`${route.id} prose[x,y,width]`] : []),
    ]);
    expect(partial.sort()).toEqual(expected.sort());
    const prose = config.routes.filter((route) => route.regions.includes('prose')).length;
    expect(partial).toHaveLength(1 + 1 + prose);
  });

  it("claims at 390 what it claims at 1440, less the pixels of the chart page's first preview", () => {
    expect(partialAt(390).sort()).toEqual([...partialAt(1440), ...['docs-component-chart', ...RHEA_390].map((id) => `${id} preview[x,y,width,height]`)].sort());
  });

  it('claims at 768, 1024 and 1920 what it claims at 1440', () => {
    const ofMainRoutes = (labels: readonly string[]) => labels.filter((label) => config.routes.some((route) => route.shots === 'main' && label.startsWith(`${route.id} `))).sort();
    for (const viewport of [768, 1920]) expect(partialAt(viewport).sort()).toEqual(ofMainRoutes(partialAt(1440)));
    expect(partialAt(1024).sort()).toEqual([...ofMainRoutes(partialAt(1440)), ...['blocks', 'blocks-login', 'blocks-sidebar', 'blocks-signup'].map((id) => `${id} footer[x,width,height,pixels]`)].sort());
  });

  it('leaves the viewport image unclaimed on the routes whose first screen is not ported, at 390 on the sidebar page, and on no other', () => {
    const unclaimedAt = (viewport: number) => config.routes.filter((route) => !claimsViewportImage(route, viewport)).map((route) => route.id).sort();
    const everywhere = ['create'];
    expect(unclaimedAt(390)).toEqual([...everywhere, 'blocks', 'docs-component-sidebar'].sort());
    expect(unclaimedAt(768)).toEqual([...everywhere, 'blocks'].sort());
    for (const viewport of [1024, 1440, 1920]) expect(unclaimedAt(viewport)).toEqual(everywhere);
  });

  it('scopes to viewports only the two claims the operator accepted on 2026-12-08 and the two of the blocks page', () => {
    const scoped = config.routes.flatMap((route) => [
      ...Object.entries(route.claims ?? {}).flatMap(([name, claim]) => (claim.viewports ? [`${route.id} ${name} ${claim.viewports.join(',')}`] : [])),
      ...(route.viewportImage?.viewports ? [`${route.id} viewportImage ${route.viewportImage.viewports.join(',')}`] : []),
    ]);
    expect(scoped.sort()).toEqual(['blocks footer 1024', 'blocks viewportImage 390,768', 'blocks-login footer 1024', 'blocks-sidebar footer 1024', 'blocks-signup footer 1024', 'docs-component-chart preview 390', ...RHEA_390.map((id) => `${id} preview 390`), 'docs-component-sidebar viewportImage 390'].sort());
  });

  it('lists no code-chrome region on the direction page, where only upstream has a tabbed code block', () => {
    expect(config.routes.find((route) => route.id === 'docs-component-direction')!.regions).toEqual(['header', 'footer', 'sidebar', 'title-block', 'toc', 'prose', 'preview']);
  });

  it('gives every claim and every unclaimed viewport image a reason', () => {
    for (const route of config.routes) {
      for (const claim of Object.values(route.claims ?? {})) expect(claim.why.length).toBeGreaterThan(40);
      if (route.viewportImage) expect(route.viewportImage.why.length).toBeGreaterThan(40);
    }
  });
});
