import '../../../testing/jsdom';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { screen } from '@testing-library/angular';
import { routes } from '../../app.routes';
import { PreviewPage } from './preview-page';
import { STOCK_PRESET_ATTRIBUTE } from './stock-preset';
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
  it('know the blocks and the six examples by their registry names', () => {
    expect(viewNames.filter((name) => VIEWS[name].kind === 'block')).toEqual([
      'preview',
      'preview-02',
      ...Array.from({ length: 8 }, (_, index) => `sidebar-0${index + 1}`),
      'login-01',
      'login-02',
      'login-03',
      'login-04',
      'login-05',
      'signup-01',
      'signup-02',
      'signup-03',
      'signup-04',
      'signup-05',
    ]);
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
