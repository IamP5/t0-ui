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
const components = () => within(screen.getByRole('navigation', { name: 'Component examples' }));
const bodyThemes = () => [...document.body.classList].filter((name) => name.startsWith('theme-'));
const labels = (links: HTMLElement[]) => links.map((link) => link.textContent?.trim());

describe('/examples/:name', () => {
  it("lists upstream's apps in upstream's order, each at /examples/<name>", async () => {
    await open('/examples/tabs-example');
    const links = tabs().getAllByRole('link');
    expect(labels(links)).toEqual(['Examples', 'Dashboard', 'Tasks', 'Playground', 'Authentication', 'RTL']);
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/examples/button-example',
      '/examples/dashboard',
      '/examples/tasks',
      '/examples/playground',
      '/examples/authentication',
      '/examples/rtl',
    ]);
    expect(links[5]!.querySelector('[title="New"]')).not.toBeNull();
  }, LOAD_TIMEOUT_MS);

  it('keeps the six component examples under Examples, and draws the chosen one in the frame', async () => {
    const harness = await open('/examples/tabs-example');
    expect(tabs().getByRole('link', { current: 'page' }).textContent?.trim()).toBe('Examples');
    expect(labels(components().getAllByRole('link'))).toEqual(['Button', 'Dialog', 'Dropdown Menu', 'Select', 'Tabs', 'Tooltip']);
    expect(components().getByRole('link', { current: 'page' }).textContent?.trim()).toBe('Tabs');
    expect(frame(harness.fixture.nativeElement)?.querySelector('t0-tabs-example')).not.toBeNull();
  }, LOAD_TIMEOUT_MS);

  it('switches the component example from its link', async () => {
    const harness = await open('/examples/tabs-example');
    await userEvent.click(components().getByRole('link', { name: 'Tooltip' }));
    await harness.fixture.whenStable();
    expect(components().getByRole('link', { current: 'page' }).textContent?.trim()).toBe('Tooltip');
    expect(frame(harness.fixture.nativeElement)?.querySelector('t0-tooltip-example')).not.toBeNull();
  }, LOAD_TIMEOUT_MS);

  it('shows the first component example for a name nobody ships', async () => {
    const harness = await open('/examples/nothing');
    expect(screen.getByRole('heading', { level: 1, name: 'The Foundation for your Design System' })).toBeTruthy();
    expect(tabs().getByRole('link', { current: 'page' }).textContent?.trim()).toBe('Examples');
    expect(components().getByRole('link', { current: 'page' }).textContent?.trim()).toBe('Button');
    expect(frame(harness.fixture.nativeElement)?.querySelector('t0-button-example')).not.toBeNull();
  }, LOAD_TIMEOUT_MS);

  it('draws the dashboard app in the frame, with a picture of it under md', async () => {
    const harness = await open('/examples/dashboard');
    const page: HTMLElement = harness.fixture.nativeElement;
    await vi.waitFor(() => expect(page.querySelector('.theme-container docs-dashboard-example')).not.toBeNull(), { timeout: LOAD_TIMEOUT_MS });
    await harness.fixture.whenStable();
    expect(tabs().getByRole('link', { current: 'page' }).textContent?.trim()).toBe('Dashboard');
    expect(screen.queryByRole('navigation', { name: 'Component examples' })).toBeNull();
    expect(frame(page)).toBeNull();

    const app = page.querySelector('docs-dashboard-example')!;
    expect([...app.querySelectorAll('img[alt="Dashboard"]')].map((image) => image.getAttribute('src'))).toEqual([
      '/images/examples/dashboard-light.png',
      '/images/examples/dashboard-dark.png',
    ]);
    const sidebar = app.querySelector('[t0Sidebar]')!;
    expect(sidebar.nextElementSibling).toBe(app.querySelector('[data-slot="sidebar-inset"]'));
    expect([...sidebar.querySelectorAll('[data-slot="sidebar-group-label"]')].map((label) => label.textContent?.trim())).toEqual(['Home', 'Documents']);
    // Quick Create is in the header here, and not in the sidebar as in the block.
    expect(within(sidebar as HTMLElement).queryByRole('button', { name: 'Quick Create' })).toBeNull();
    expect(within(app.querySelector('header')!).getByRole('button', { name: 'Quick Create' })).toBeTruthy();
    expect(app.querySelectorAll('t0-section-cards [data-slot="card"]')).toHaveLength(4);
    expect(app.querySelector('t0-chart-area-interactive')).not.toBeNull();
    expect(app.querySelectorAll('t0-data-table tbody[t0TableBody] tr')).toHaveLength(10);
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
