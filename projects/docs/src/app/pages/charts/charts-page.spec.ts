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

  it('lists the types the base has cards for, in upstream order, and marks the current one', async () => {
    await open('/charts/bar');
    const nav = screen.getByRole('navigation', { name: 'Chart types' });
    const links = within(nav).getAllByRole('link');
    expect(links.map((link) => link.textContent?.trim())).toEqual(['Area Charts', 'Bar Charts', 'Pie Charts']);
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['/charts/area#charts', '/charts/bar#charts', '/charts/pie#charts']);
    expect(within(nav).getByRole('link', { current: 'page' }).textContent?.trim()).toBe('Bar Charts');
  }, LOAD_TIMEOUT_MS);

  it('draws one display for each card of the type, under the name of the type', async () => {
    const page = await open('/charts/area');
    const displays = [...page.querySelectorAll<HTMLElement>('docs-chart-display')];
    expect(displays.map((display) => display.dataset['chartName'])).toEqual(findChartGroup('area')!.cards.map((card) => card.name));
    for (const display of displays) expect(display.textContent).toContain('Area Chart');
    await waitFor(() => expect(page.querySelector('t0-visitors [data-slot="card"]')).not.toBeNull(), { timeout: LOAD_TIMEOUT_MS });
  }, LOAD_TIMEOUT_MS);

  it('carries the id the hero button scrolls to, on the nav', async () => {
    const page = await open('/charts/pie');
    expect(page.querySelector('#charts')?.contains(screen.getByRole('navigation', { name: 'Chart types' }))).toBe(true);
    expect(screen.getByRole('link', { name: 'Browse Charts' }).getAttribute('href')).toBe('/charts/pie#charts');
  }, LOAD_TIMEOUT_MS);

  it('copies the source of a card', async () => {
    const writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    await open('/charts/pie');
    const source = await findChartGroup('pie')!.cards[1].source();
    const copy = screen.getByRole('button', { name: 'Copy the code of savings-progress' });
    // The source arrives after the page draws, so click until the copy holds it.
    for (let attempt = 0; attempt < 100 && writeText.mock.lastCall?.at(0) !== source; attempt++) {
      await userEvent.click(copy);
      await new Promise((resolve) => setTimeout(resolve, 100));
    }
    expect(writeText).toHaveBeenLastCalledWith(source);
  }, LOAD_TIMEOUT_MS);

  it('opens the code of a card in a panel', async () => {
    await open('/charts/area');
    await userEvent.click(screen.getByRole('button', { name: 'View the code of visitors' }));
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
    await waitFor(() => expect(dialog.querySelector('figcaption')?.textContent?.trim()).toBe('visitors'), { timeout: LOAD_TIMEOUT_MS });
    await waitFor(() => expect(dialog.textContent).toContain('export class Visitors'), { timeout: LOAD_TIMEOUT_MS });
  }, LOAD_TIMEOUT_MS);

  it('says so for a type with no cards', async () => {
    const page = await open('/charts/line');
    expect(screen.getByText('There are no line charts yet.')).toBeTruthy();
    expect(page.querySelector('docs-chart-display')).toBeNull();
  }, LOAD_TIMEOUT_MS);
});
