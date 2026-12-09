import '../../../testing/jsdom';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { routes } from '../../app.routes';
import { scaled } from '../../../../../registry/testing/timeouts';

// jsdom's popover stubs never open, so the UA sheet hides the list.
document.head.append(Object.assign(document.createElement('style'), { textContent: '[popover] { display: block !important }' }));

// A lazy import takes over 5s when other suites run beside it.
const LOAD_TIMEOUT_MS = scaled(30_000);

async function open(url: string) {
  TestBed.configureTestingModule({ providers: [provideRouter(routes, withComponentInputBinding())] });
  const harness = await RouterTestingHarness.create(url);
  await harness.fixture.whenStable();
  return harness;
}

const frame = (page: HTMLElement) => page.querySelector('.theme-container docs-view');
const tabs = () => within(screen.getByRole('navigation', { name: 'Examples' }));
const bodyThemes = () => [...document.body.classList].filter((name) => name.startsWith('theme-'));

describe('/examples/:name', () => {
  it('lists the six examples and draws the chosen one in the frame', async () => {
    const harness = await open('/examples/tabs-example');
    expect(tabs().getAllByRole('link').map((link) => link.textContent?.trim())).toEqual([
      'Examples',
      'Button',
      'Dialog',
      'Dropdown Menu',
      'Select',
      'Tabs',
      'Tooltip',
    ]);
    expect(tabs().getByRole('link', { current: 'page' }).textContent?.trim()).toBe('Tabs');
    expect(frame(harness.fixture.nativeElement)?.querySelector('t0-tabs-example')).not.toBeNull();
  }, LOAD_TIMEOUT_MS);

  it('switches the example from its tab', async () => {
    const harness = await open('/examples/tabs-example');
    await userEvent.click(tabs().getByRole('link', { name: 'Tooltip' }));
    await harness.fixture.whenStable();
    expect(tabs().getByRole('link', { current: 'page' }).textContent?.trim()).toBe('Tooltip');
    expect(frame(harness.fixture.nativeElement)?.querySelector('t0-tooltip-example')).not.toBeNull();
  }, LOAD_TIMEOUT_MS);

  it('shows the first example for a name it does not ship, such as dashboard', async () => {
    const harness = await open('/examples/dashboard');
    expect(screen.getByRole('heading', { level: 1, name: 'The Foundation for your Design System' })).toBeTruthy();
    expect(tabs().getByRole('link', { current: 'page' }).textContent?.trim()).toBe('Button');
    expect(frame(harness.fixture.nativeElement)?.querySelector('t0-button-example')).not.toBeNull();
  }, LOAD_TIMEOUT_MS);

  it('puts the chosen theme on <body> while the page is shown', async () => {
    const harness = await open('/examples/button-example');
    const trigger = screen.getByRole('combobox', { name: 'Theme' });
    expect(trigger.textContent?.trim()).toBe('Neutral');
    expect(bodyThemes()).toEqual(['theme-default']);

    const user = userEvent.setup();
    await user.click(trigger);
    await settle();
    harness.fixture.detectChanges();
    expect(screen.getAllByRole('option').map((option) => option.textContent?.trim())).toEqual([
      'Blue',
      'Green',
      'Neutral',
      'Orange',
      'Red',
      'Rose',
      'Violet',
      'Yellow',
    ]);
    await user.click(screen.getByRole('option', { name: 'Violet' }));
    await settle();
    await harness.fixture.whenStable();
    expect(trigger.textContent?.trim()).toBe('Violet');
    expect(bodyThemes()).toEqual(['theme-violet']);

    await harness.navigateByUrl('/examples/dialog-example');
    expect(bodyThemes()).toEqual(['theme-violet']);

    await harness.navigateByUrl('/sink');
    expect(bodyThemes()).toEqual([]);
  }, LOAD_TIMEOUT_MS);
});
