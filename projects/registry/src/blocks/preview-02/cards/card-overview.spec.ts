// `stubChartLayout` gives every element a box, so Unovis draws.
// Not covered: where a bar or a tick sits, the 10px tick text, the tooltip under the pointer
// (jsdom has no hit testing), colors, and the two-column grid.
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { screen, waitFor, within } from '@testing-library/angular';
import { agentEntries, checkAgentReady, probeBridge, unnamedEntries } from '../../../../testing/agent';
import { stubChartLayout } from '../../../../testing/chart-layout';
import { CardOverview } from './card-overview';

const bridge = probeBridge();
const CONFIRM = 'Pays the card balance of US$12.94 before it is due on 1 Apr';

stubChartLayout();

let fixture: ComponentFixture<CardOverview>;

async function render() {
  fixture = TestBed.createComponent(CardOverview);
  fixture.detectChanges();
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

afterEach(() => fixture.destroy());

// The Crosshair draws its circles on a mousemove over the chart's svg. d3 reads the pointer
// against jsdom's empty client rect, so clientX is the x in the plot.
async function hoverCircleColors(plot: HTMLElement) {
  plot.querySelector('svg')!.dispatchEvent(new MouseEvent('mousemove', { clientX: 200, clientY: 100 }));
  let circles: SVGCircleElement[] = [];
  await waitFor(() => expect((circles = [...plot.querySelectorAll<SVGCircleElement>('svg circle')])).not.toEqual([]));
  return circles.map((circle) => circle.style.fill);
}

const bars = (card: HTMLElement) =>
  [...card.querySelectorAll<SVGPathElement>('[data-slot="chart-plot"] svg path')].filter((path) =>
    path.style.fill.startsWith('var(--color-'),
  );

describe('CardOverview', () => {
  it('shows the balance, the due date and the activity heading in three cards', async () => {
    const card = await render();
    const cards = [...card.querySelectorAll('[data-slot="card"]')].map((element) =>
      [...element.querySelectorAll('[data-slot="card-description"], [data-slot="card-title"], [data-slot="badge"]')].map(
        (line) => line.textContent?.trim(),
      ),
    );
    expect(cards).toEqual([
      ['Card Balance', 'US$12.94', 'US$11,337.06 Available'],
      ['Payment Due', '1 Apr'],
      ['Yearly Activity', '+US$0.25 Daily Cash'],
    ]);
  });

  it('names its one control, and the bridge finds it by that name', async () => {
    await render();
    const entries = agentEntries(bridge.agent);
    expect(unnamedEntries(entries)).toEqual([]);
    expect(entries.map((entry) => [entry.label, entry['confirm']])).toEqual([['Pay Early', CONFIRM]]);
    expect(screen.getByRole('button', { name: 'Pay Early' })).toBeInTheDocument();
  });

  it('is agent-ready', async () => {
    await render();
    const ready = await checkAgentReady(bridge, fixture, 'card-overview');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes]).toEqual([1, 1]);
  });

  it('lets an agent press Pay Early once a person allows it', async () => {
    await render();
    const result = await bridge.agent.act({ steps: [{ ref: 'Pay Early', action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
  });

  it('draws one bar a month as one named image with first-letter ticks and a data table', async () => {
    const card = await render();
    await waitFor(() => expect(bars(card)).toHaveLength(12));
    expect(new Set(bars(card).map((path) => path.style.fill))).toEqual(new Set(['var(--color-amount)']));
    const plot = screen.getByRole('img', { name: 'Card activity per month, Jan to Dec, bar chart' });
    expect(plot.querySelectorAll('[tabindex], a[href], button')).toHaveLength(0);
    await waitFor(() => expect(plot).toHaveTextContent('JFMAMJJASOND'));

    const rows = within(screen.getByRole('table')).getAllByRole('row');
    expect(rows.map((row) => [...row.children].map((cell) => cell.textContent))).toEqual([
      ['Month', 'Activity'],
      ['Jan', '40'],
      ['Feb', '55'],
      ['Mar', '35'],
      ['Apr', '60'],
      ['May', '45'],
      ['Jun', '50'],
      ['Jul', '65'],
      ['Aug', '40'],
      ['Sep', '55'],
      ['Oct', '70'],
      ['Nov', '45'],
      ['Dec', '80'],
    ]);
  });

  it('paints the hover circles in the series colors and draws no hover line, as shadcn sets cursor={false}', async () => {
    const card = await render();
    await waitFor(() => expect(bars(card)).toHaveLength(12));
    const plot = card.querySelector<HTMLElement>('[data-slot="chart-plot"]')!;
    expect(await hoverCircleColors(plot)).toEqual(['var(--color-amount)']);
    expect(plot.style.getPropertyValue('--vis-crosshair-line-stroke-color')).toBe('transparent');
  });
});
