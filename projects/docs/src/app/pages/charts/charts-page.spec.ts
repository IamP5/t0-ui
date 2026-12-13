import '../../../testing/jsdom';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { screen, waitFor, within } from '@testing-library/angular';
import { userEvent } from '@testing-library/user-event';
import { routes } from '../../app.routes';
import { CHART_GROUPS, findChartGroup } from './charts';
import { scaled } from '../../../../../registry/testing/timeouts';

// A lazy import takes over 5s when other suites run beside it.
const LOAD_TIMEOUT_MS = scaled(30_000);

async function open(url: string): Promise<HTMLElement> {
  TestBed.configureTestingModule({ providers: [provideRouter(routes, withComponentInputBinding())] });
  const harness = await RouterTestingHarness.create(url);
  await harness.fixture.whenStable();
  return harness.fixture.nativeElement;
}

const cards = CHART_GROUPS.flatMap((group) => group.cards.map((card) => [card.name, card] as const));

describe('the charts page', () => {
  it.each(cards)('loads the card %s and its source', async (name, card) => {
    expect(typeof (await card.load())).toBe('function');
    expect(await card.source()).toMatch(/^import .*\n[\s\S]*@Component\(/);
  }, LOAD_TIMEOUT_MS);

  it("lists upstream's seven types in upstream's order and marks the current one", async () => {
    await open('/charts/bar');
    const nav = screen.getByRole('navigation', { name: 'Chart types' });
    const links = within(nav).getAllByRole('link');
    expect(links.map((link) => link.textContent?.trim())).toEqual([
      'Area Charts',
      'Bar Charts',
      'Line Charts',
      'Pie Charts',
      'Radar Charts',
      'Radial Charts',
      'Tooltips',
    ]);
    expect(links.map((link) => link.getAttribute('href'))).toEqual(
      ['area', 'bar', 'line', 'pie', 'radar', 'radial', 'tooltip'].map((type) => `/charts/${type}#charts`),
    );
    expect(within(nav).getByRole('link', { current: 'page' }).textContent?.trim()).toBe('Bar Charts');
  }, LOAD_TIMEOUT_MS);

  it("lists upstream's area charts in upstream's order, the interactive one across the row", () => {
    const area = findChartGroup('area')!.cards;
    expect(area.map((card) => card.name)).toEqual([
      'chart-area-interactive',
      'chart-area-default',
      'chart-area-linear',
      'chart-area-step',
      'chart-area-legend',
      'chart-area-stacked',
      'chart-area-stacked-expand',
      'chart-area-icons',
      'chart-area-gradient',
      'chart-area-axes',
    ]);
    expect(area.filter((card) => card.fullWidth).map((card) => card.name)).toEqual(['chart-area-interactive']);
  });

  it("lists upstream's radial charts and tooltips in upstream's order", () => {
    expect(findChartGroup('radial')!.cards.map((card) => card.name)).toEqual([
      'chart-radial-simple',
      'chart-radial-label',
      'chart-radial-grid',
      'chart-radial-text',
      'chart-radial-shape',
      'chart-radial-stacked',
    ]);
    expect(findChartGroup('tooltip')!.cards.map((card) => card.name)).toEqual([
      'chart-tooltip-default',
      'chart-tooltip-indicator-line',
      'chart-tooltip-indicator-none',
      'chart-tooltip-label-custom',
      'chart-tooltip-label-formatter',
      'chart-tooltip-label-none',
      'chart-tooltip-formatter',
      'chart-tooltip-icons',
      'chart-tooltip-advanced',
    ]);
  });

  it('names every chart after its type', () => {
    for (const group of CHART_GROUPS) {
      for (const card of group.cards) expect(card.name).toMatch(new RegExp(`^chart-${group.type}-[a-z-]+$`));
    }
  });

  it('draws one display for each card of the type, under the name of the type', async () => {
    const page = await open('/charts/area');
    const displays = [...page.querySelectorAll<HTMLElement>('docs-chart-display')];
    expect(displays.map((display) => display.dataset['chartName'])).toEqual(findChartGroup('area')!.cards.map((card) => card.name));
    for (const display of displays) expect(display.textContent).toContain('Area Chart');
    expect(displays.map((display) => display.classList.contains('md:col-span-2'))).toEqual([true, ...Array(9).fill(false)]);
    await waitFor(() => expect(page.querySelector('docs-chart-area-default [data-slot="card"]')).not.toBeNull(), { timeout: LOAD_TIMEOUT_MS });
  }, LOAD_TIMEOUT_MS);

  it.each(CHART_GROUPS.map((group) => [group.type, group] as const))('fills the twelve slots of %s with charts and dashed boxes', async (type, group) => {
    const page = await open(`/charts/${type}`);
    const displays = page.querySelectorAll('docs-chart-display').length;
    // Upstream's page stops at twelve: two of its fourteen radar charts are not on it.
    expect(displays).toBe(Math.min(12, group.cards.length));
    expect(displays + page.querySelectorAll('.theme-container .border-dashed').length).toBe(12);
    expect(page.querySelector('h2')?.textContent).toBe(`${type.charAt(0).toUpperCase()}${type.slice(1)} Charts`);
  }, LOAD_TIMEOUT_MS);

  it('carries the id the hero button scrolls to, on the nav', async () => {
    const page = await open('/charts/pie');
    expect(page.querySelector('#charts')?.contains(screen.getByRole('navigation', { name: 'Chart types' }))).toBe(true);
    expect(screen.getByRole('link', { name: 'Browse Charts' }).getAttribute('href')).toBe('/charts/pie#charts');
  }, LOAD_TIMEOUT_MS);

  it('copies the source of a card', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    await open('/charts/area');
    const source = await findChartGroup('area')!.cards[1].source();
    const copy = screen.getByRole('button', { name: 'Copy the code of chart-area-default' });
    // The source arrives after the page draws, so click until the copy holds it.
    for (let attempt = 0; attempt < 100 && writeText.mock.lastCall?.at(0) !== source; attempt++) {
      await userEvent.click(copy);
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    expect(writeText).toHaveBeenLastCalledWith(source);
  }, LOAD_TIMEOUT_MS);

  it('opens the code of a card in a panel', async () => {
    await open('/charts/area');
    await userEvent.click(screen.getByRole('button', { name: 'View the code of chart-area-default' }));
    // A role query over the whole page, charts included, is too slow in jsdom: look up the panel by its role attribute.
    const dialog = await waitFor(
      () => {
        const panel = document.querySelector<HTMLElement>('[role="dialog"]:not([hidden])');
        if (!panel) throw new Error('The code panel is not open.');
        return panel;
      },
      { timeout: LOAD_TIMEOUT_MS },
    );
    expect(dialog.getAttribute('aria-labelledby') && document.getElementById(dialog.getAttribute('aria-labelledby')!)?.textContent).toBe('Code');
    await waitFor(() => expect(dialog.querySelector('figcaption')?.textContent?.trim()).toMatch(/^chart-area-default\b/), { timeout: LOAD_TIMEOUT_MS });
    // Upstream's Open in v0 button. These charts are Angular, so it opens v0 itself and nothing of this chart.
    const v0 = dialog.querySelector<HTMLAnchorElement>('figcaption a[target=_blank]');
    expect(v0?.getAttribute('href')).toBe('https://v0.dev');
    expect(v0?.getAttribute('aria-label')).toBe('Open in v0 for chart-area-default, in a new tab');
    await waitFor(() => expect(dialog.textContent).toContain('export class ChartAreaDefault'), { timeout: LOAD_TIMEOUT_MS });
  }, LOAD_TIMEOUT_MS);

  it('says so for a type upstream does not have', async () => {
    const page = await open('/charts/scatter');
    expect(screen.getByText('There are no scatter charts yet.')).toBeTruthy();
    expect(page.querySelector('docs-chart-display')).toBeNull();
    expect(page.querySelector('.theme-container .border-dashed')).toBeNull();
  }, LOAD_TIMEOUT_MS);

  // Passes with nothing to check once every type has a chart.
  it('says so for a type with no chart yet, over its dashed boxes', async () => {
    for (const group of CHART_GROUPS.filter((group) => group.cards.length === 0).slice(0, 1)) {
      const page = await open(`/charts/${group.type}`);
      expect(screen.getByText(`There are no ${group.type} charts yet.`)).toBeTruthy();
      expect(page.querySelectorAll('.theme-container .border-dashed')).toHaveLength(12);
    }
  }, LOAD_TIMEOUT_MS);
});
