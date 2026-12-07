// `stubChartLayout` gives every element a box, so Unovis draws.
// Not covered: where a mark sits, the
// tooltip under the pointer (jsdom has no hit testing), and colors.
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { screen, waitFor, within } from '@testing-library/angular';
import { agentEntries, checkAgentReady, probeBridge, unnamedEntries } from '../../../../testing/agent';
import { stubChartLayout } from '../../../../testing/chart-layout';
import { SleepReport } from './sleep-report';

const bridge = probeBridge();

stubChartLayout();

let fixture: ComponentFixture<SleepReport>;

async function render() {
  fixture = TestBed.createComponent(SleepReport);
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

describe('SleepReport', () => {
  it('shows the title, the night, the four figures and the rating', async () => {
    const card = await render();
    expect(card.querySelector('[data-slot="card-title"]')).toHaveTextContent(/^Sleep Report$/);
    expect(card.querySelector('[data-slot="card-description"]')).toHaveTextContent(/^Last night · 7h 24m$/);
    const stats = [...card.querySelectorAll('.grid-cols-4 > div')].map((cell) =>
      [...cell.children].map((line) => line.textContent),
    );
    expect(stats).toEqual([
      ['2h 10m', 'Deep'],
      ['3h 48m', 'Light'],
      ['1h 26m', 'REM'],
      ['84', 'Score'],
    ]);
    const badge = card.querySelector('[data-slot="badge"]');
    expect(badge).toHaveTextContent(/^Good$/);
    expect(badge).toHaveAttribute('data-variant', 'outline');
  });

  it('names its one control, and the bridge finds it by that name', async () => {
    await render();
    const entries = agentEntries(bridge.agent);
    expect(unnamedEntries(entries)).toEqual([]);
    expect(entries.map((entry) => entry.label)).toEqual(['Sleep details']);
    const details = screen.getByRole('button', { name: 'Sleep details' });
    expect(details).toHaveTextContent(/^Details$/);
    expect(details).toHaveAttribute('data-variant', 'outline');
  });

  it('is agent-ready', async () => {
    await render();
    const ready = await checkAgentReady(bridge, fixture, 'sleep-report');
    expect(ready.failures).toEqual([]);
    expect(ready.entries).toBe(1);
  });

  it('lets an agent press Sleep details', async () => {
    await render();
    const result = await bridge.agent.act({ steps: [{ ref: 'Sleep details', action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
  });

  it('draws one bar for each stage with minutes in an hour, as one named image with a data table', async () => {
    const card = await render();
    // 27 cells of the table, less the five that hold 0 minutes.
    await waitFor(() => expect(marks(card)).toHaveLength(22));
    expect(new Set(marks(card).map((path) => path.style.fill))).toEqual(
      new Set(['var(--color-deep)', 'var(--color-light)', 'var(--color-rem)']),
    );
    const plot = screen.getByRole('img', {
      name: 'Minutes of deep, light and REM sleep per hour, 10pm to 6am, stacked bar chart',
    });
    expect(plot.querySelectorAll('[tabindex], a[href], button')).toHaveLength(0);
    expect(tableRows()).toEqual([
      ['Hour', 'Deep', 'Light', 'REM'],
      ['10pm', '0', '30', '0'],
      ['11pm', '20', '10', '0'],
      ['12am', '40', '0', '10'],
      ['1am', '30', '5', '15'],
      ['2am', '10', '20', '30'],
      ['3am', '25', '10', '20'],
      ['4am', '15', '25', '10'],
      ['5am', '5', '35', '15'],
      ['6am', '0', '20', '25'],
    ]);
  });

  // Unovis moves each group of bars to its middle, and `stubChartLayout` makes the drawing 400px wide.
  it('stands the first and the last bar half a band off the edges, so the pointer reaches all of both', async () => {
    const card = await render();
    const middles = () =>
      marks(card).map((path) => Number(/translate\(([\d.]+)/.exec(path.parentElement?.getAttribute('transform') ?? '')?.[1]));
    const band = 400 / 9;
    await waitFor(() => expect(Math.min(...middles())).toBeCloseTo(band / 2, 3));
    expect(Math.max(...middles())).toBeCloseTo(400 - band / 2, 3);
  });
});
