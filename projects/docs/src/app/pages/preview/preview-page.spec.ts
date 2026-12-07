import '../../../testing/jsdom';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { screen } from '@testing-library/angular';
import { routes } from '../../app.routes';
import { VIEWS, exampleNames, viewNames } from './views';

// A lazy import takes over 5s when other suites run beside it.
const LOAD_TIMEOUT_MS = 30_000;

async function open(url: string): Promise<HTMLElement> {
  TestBed.configureTestingModule({ providers: [provideRouter(routes, withComponentInputBinding())] });
  const harness = await RouterTestingHarness.create(url);
  await harness.fixture.whenStable();
  return harness.fixture.nativeElement;
}

describe('the bare routes', () => {
  it('know the two blocks and the six examples by their registry names', () => {
    expect(viewNames.filter((name) => VIEWS[name].kind === 'block')).toEqual(['preview', 'preview-02']);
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
});
