// `stubChartLayout` gives every element a box, so Unovis draws.
// Not covered: where a mark sits, the
// tooltip under the pointer (jsdom has no hit testing), and colors.
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { screen, waitFor, within } from '@testing-library/angular';
import { agentEntries, checkAgentReady, probeBridge, unnamedEntries } from '../../../../testing/agent';
import { stubChartLayout } from '../../../../testing/chart-layout';
import { PieChartCard } from './pie-chart-card';

const bridge = probeBridge();

stubChartLayout();

let fixture: ComponentFixture<PieChartCard>;

async function render() {
  fixture = TestBed.createComponent(PieChartCard);
  fixture.detectChanges();
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

afterEach(() => fixture.destroy());

const marks = (card: HTMLElement) =>
  [...card.querySelectorAll<SVGPathElement>('[data-slot="chart-plot"] svg path')].filter((path) =>
    path.style.fill.startsWith('var(--color-'),
  );

const tableRows = () =>
  within(screen.getByRole('table'))
    .getAllByRole('row')
    .map((row) => [...row.children].map((cell) => cell.textContent));

describe('PieChartCard', () => {
  it('shows the title, the period, and the top browser with its share of the total', async () => {
    const card = await render();
    expect(card.querySelector('[data-slot="card-title"]')).toHaveTextContent(/^Browser Share$/);
    expect(card.querySelector('[data-slot="card-description"]')).toHaveTextContent(/^January - June 2026$/);
    const badge = card.querySelector('[data-slot="badge"]');
    expect(badge).toHaveTextContent(/^Firefox$/);
    expect(badge).toHaveAttribute('data-variant', 'outline');
    expect(card.querySelector('[data-slot="card-footer"]')).toHaveTextContent(/^Firefox\s*31%$/);
  });

  it('names its progress bar, and the bridge finds it by that name with the share as its value', async () => {
    await render();
    const entries = agentEntries(bridge.agent);
    expect(unnamedEntries(entries)).toEqual([]);
    expect(entries.map((entry) => [entry.component, entry.label])).toEqual([
      ['progress', 'Firefox share of visitors'],
    ]);
    const bar = screen.getByRole('progressbar', { name: 'Firefox share of visitors' });
    expect(bar).toHaveAttribute('aria-valuenow', '31');
    expect(bar.querySelector('[data-slot="progress-indicator"]')).not.toBeNull();
  });

  it('is agent-ready', async () => {
    await render();
    const ready = await checkAgentReady(bridge, fixture, 'pie-chart-card');
    expect(ready.failures).toEqual([]);
    expect(ready.entries).toBe(1);
  });

  it('draws one segment for each browser around the total, as one named image with a legend and a data table', async () => {
    const card = await render();
    await waitFor(() => expect(marks(card)).toHaveLength(4));
    expect(new Set(marks(card).map((path) => path.style.fill))).toEqual(
      new Set(['var(--color-chrome)', 'var(--color-safari)', 'var(--color-firefox)', 'var(--color-edge)']),
    );
    const plot = screen.getByRole('img', { name: 'Visitors by browser, January to June 2026, donut chart' });
    await waitFor(() => expect(plot.querySelector('svg')).toHaveTextContent('935Visitors'));
    expect(plot.querySelectorAll('[tabindex], a[href], button')).toHaveLength(0);

    const legend = card.querySelector('[data-slot="chart-legend-content"]')!;
    expect([...legend.children].map((row) => row.textContent?.trim())).toEqual([
      'Chrome',
      'Edge',
      'Firefox',
      'Safari',
    ]);
    const colors = [...legend.querySelectorAll<HTMLElement>('[data-slot="chart-legend-indicator"]')].map(
      (indicator) => indicator.style.backgroundColor,
    );
    expect(colors).toEqual([
      'var(--color-chrome)',
      'var(--color-edge)',
      'var(--color-firefox)',
      'var(--color-safari)',
    ]);

    expect(tableRows()).toEqual([
      ['Browser', 'Visitors'],
      ['Chrome', '275'],
      ['Safari', '200'],
      ['Firefox', '287'],
      ['Edge', '173'],
    ]);
  });

  // Recharts starts a pie at 3 o'clock and runs it counterclockwise, in the order of the data.
  it('starts the ring at 3 o\'clock with the first browser and runs it counterclockwise', async () => {
    const card = await render();
    await waitFor(() => expect(marks(card)).toHaveLength(4));
    const chrome = marks(card).find((path) => path.style.fill === 'var(--color-chrome)')!;
    // The arc leaves the point right of the centre and ends above it. A y below zero is up.
    await waitFor(() => expect(chrome.getAttribute('d')).toMatch(/^M60\.8,0A60\.8,60\.8,0,0,0,-[\d.]+,-[\d.]+L/));
  });
});
