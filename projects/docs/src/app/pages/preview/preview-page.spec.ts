import '../../../testing/jsdom';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { screen } from '@testing-library/angular';
import { routes } from '../../app.routes';
import { PreviewPage } from './preview-page';
import { STOCK_PRESET_ATTRIBUTE } from './stock-preset';
import { BLOCKS, type Block } from '../blocks/blocks';
import { VIEWS, exampleNames, viewNames } from './views';
import { scaled } from '../../../../../registry/testing/timeouts';

// A lazy import takes over 5s when other suites run beside it.
const LOAD_TIMEOUT_MS = scaled(30_000);

async function open(url: string): Promise<HTMLElement> {
  TestBed.configureTestingModule({ providers: [provideRouter(routes, withComponentInputBinding())] });
  const harness = await RouterTestingHarness.create(url);
  await harness.fixture.whenStable();
  return harness.fixture.nativeElement;
}

describe('the bare routes', () => {
  it('know every block of the blocks page and the six examples by their registry names', () => {
    expect(viewNames.filter((name) => VIEWS[name].kind === 'block')).toEqual(expect.arrayContaining(['preview', 'preview-02']));
    expect(viewNames.filter((name) => VIEWS[name].kind === 'block').sort()).toEqual(BLOCKS.map(({ name }) => name).sort());
    expect(exampleNames).toEqual([
      'button-example',
      'dialog-example',
      'dropdown-menu-example',
      'select-example',
      'tabs-example',
      'tooltip-example',
    ]);
  });

  it.each(viewNames)('load a component for %s', async (name) => {
    expect(typeof (await VIEWS[name].load())).toBe('function');
  }, LOAD_TIMEOUT_MS);

  it('/view/:name draws an example with no site chrome around it', async () => {
    const page = await open('/view/tooltip-example');
    expect(page.querySelector('t0-tooltip-example')).not.toBeNull();
    expect(page.querySelector('[data-slot="example-wrapper"]')).not.toBeNull();
    expect(screen.queryByRole('banner')).toBeNull();
    expect(screen.queryByRole('navigation')).toBeNull();
  }, LOAD_TIMEOUT_MS);

  it('/preview/:name draws the same views', async () => {
    const page = await open('/preview/button-example');
    expect(page.querySelector('t0-button-example')).not.toBeNull();
  }, LOAD_TIMEOUT_MS);

  it.each(['nope', 'constructor'])('/view/%s says that nothing has that name', async (name) => {
    const page = await open(`/view/${name}`);
    expect(screen.getByRole('heading', { level: 1, name })).toBeTruthy();
    expect(screen.getByText('No block or example has this name.')).toBeTruthy();
    expect(page.querySelector('[data-slot="example-wrapper"]')).toBeNull();
  });

  it('/preview/preview names the stock style in the heading of the style overview card', async () => {
    await open('/preview/preview');
    expect(await screen.findByText('Nova - Geist', undefined, { timeout: LOAD_TIMEOUT_MS })).toBeTruthy();
  }, LOAD_TIMEOUT_MS);
});

@Component({ template: 'A page of the site' })
class SitePage {}

describe('the stock preset scope of a bare route', () => {
  const root = document.documentElement;

  it.each(['/preview/tooltip-example', '/view/tooltip-example'])('is on <html> while %s is shown', async (url) => {
    expect(root.hasAttribute(STOCK_PRESET_ATTRIBUTE)).toBe(false);
    await open(url);
    expect(root.hasAttribute(STOCK_PRESET_ATTRIBUTE)).toBe(true);
  }, LOAD_TIMEOUT_MS);

  it('stays from one bare route to the next, and leaves with the last one', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(
          [
            { path: 'preview/:name', component: PreviewPage },
            { path: 'view/:name', component: PreviewPage },
            { path: 'site', component: SitePage },
          ],
          withComponentInputBinding(),
        ),
      ],
    });
    const harness = await RouterTestingHarness.create('/site');
    expect(root.hasAttribute(STOCK_PRESET_ATTRIBUTE)).toBe(false);

    await harness.navigateByUrl('/preview/nope');
    expect(root.hasAttribute(STOCK_PRESET_ATTRIBUTE)).toBe(true);

    await harness.navigateByUrl('/view/nope');
    expect(root.hasAttribute(STOCK_PRESET_ATTRIBUTE)).toBe(true);

    await harness.navigateByUrl('/site');
    expect(screen.getByText('A page of the site')).toBeTruthy();
    expect(root.hasAttribute(STOCK_PRESET_ATTRIBUTE)).toBe(false);
  });
});

describe('a block of shadcn\'s on /view/:name', () => {
  const root = document.documentElement;
  const sheets = () => document.querySelectorAll('style[data-style="style-new-york-v4"]');

  it('draws in the new-york-v4 style and the site\'s colors, as ui.shadcn.com draws it', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([...routes, { path: 'site', component: SitePage }], withComponentInputBinding())] });
    const harness = await RouterTestingHarness.create('/view/login-01');
    const page: HTMLElement = harness.fixture.nativeElement;
    expect(await screen.findByText('Login to your account', undefined, { timeout: LOAD_TIMEOUT_MS })).toBeTruthy();
    expect(page.querySelector('.style-new-york-v4 [data-slot="card"]')).not.toBeNull();
    expect(root.hasAttribute(STOCK_PRESET_ATTRIBUTE)).toBe(false);
    // The rules come after the app's stylesheet, and every one is under the class. The block is hidden until they are in.
    expect(page.querySelector<HTMLElement>('.style-new-york-v4')!.style.visibility).toBe(sheets().length ? '' : 'hidden');
    await vi.waitFor(() => expect(sheets()).toHaveLength(1), { timeout: LOAD_TIMEOUT_MS });
    expect(sheets()[0]!.parentElement).toBe(document.body);
    expect(sheets()[0]!.textContent).toContain('.style-new-york-v4 [data-slot=card]');
    await vi.waitFor(() => expect(page.querySelector<HTMLElement>('.style-new-york-v4')!.style.visibility).toBe(''));

    await harness.navigateByUrl('/site');
    expect(sheets()).toHaveLength(0);
  }, LOAD_TIMEOUT_MS);

  it.each(['/preview/login-01', '/view/preview', '/view/button-example'])('%s stays in nova and the stock preset', async (url) => {
    const page = await open(url);
    await vi.waitFor(() => expect(page.querySelector('docs-view')?.childElementCount).toBeGreaterThan(0), { timeout: LOAD_TIMEOUT_MS });
    expect(page.querySelector('.style-new-york-v4')).toBeNull();
    expect(sheets()).toHaveLength(0);
    expect(root.hasAttribute(STOCK_PRESET_ATTRIBUTE)).toBe(true);
  }, LOAD_TIMEOUT_MS);
});

describe('a block of the registry\'s own on /view/:name', () => {
  it('stays in nova and the stock preset, though the route is the one of the new-york-v4 style', async () => {
    // A block of shadcn's stands in, so the mark in `BLOCKS` is the only difference from the tests above.
    const blocks = BLOCKS as Block[];
    const index = blocks.findIndex((block) => block.name === 'login-01');
    const entry = blocks[index]!;
    blocks[index] = { ...entry, upstream: false };
    try {
      const page = await open('/view/login-01');
      expect(await screen.findByText('Login to your account', undefined, { timeout: LOAD_TIMEOUT_MS })).toBeTruthy();
      expect(page.querySelector('.style-new-york-v4')).toBeNull();
      expect(document.querySelectorAll('style[data-style="style-new-york-v4"]')).toHaveLength(0);
      expect(document.documentElement.hasAttribute(STOCK_PRESET_ATTRIBUTE)).toBe(true);
    } finally {
      blocks[index] = entry;
    }
  }, LOAD_TIMEOUT_MS);
});
