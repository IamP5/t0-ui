// `stubChartLayout` gives every element a box, so Unovis draws.
// Not covered: where a mark sits, the
// tooltip under the pointer (jsdom has no hit testing), and colors.
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { screen, waitFor, within } from '@testing-library/angular';
import { agentEntries, checkAgentReady, probeBridge, unnamedEntries } from '../../../../testing/agent';
import { stubChartLayout } from '../../../../testing/chart-layout';
import { Visitors } from './visitors';

const bridge = probeBridge();

stubChartLayout();

let fixture: ComponentFixture<Visitors>;

async function render() {
  fixture = TestBed.createComponent(Visitors);
  fixture.detectChanges();
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

afterEach(() => fixture.destroy());

const marks = (card: HTMLElement) =>
  [...card.querySelectorAll<SVGPathElement>('[data-slot="chart-plot"] svg path')].filter((path) =>
    path.style.fill.startsWith('var(--color-'),
  );

// The Crosshair draws its circles on a mousemove over the chart's svg. d3 reads the pointer
// against jsdom's empty client rect, so clientX is the x in the plot.
async function hoverCircleColors(plot: HTMLElement) {
  plot.querySelector('svg')!.dispatchEvent(new MouseEvent('mousemove', { clientX: 200, clientY: 100 }));
  let circles: SVGCircleElement[] = [];
  await waitFor(() => expect((circles = [...plot.querySelectorAll<SVGCircleElement>('svg circle')])).not.toEqual([]));
  return circles.map((circle) => circle.style.fill);
}

const tableRows = () =>
  within(screen.getByRole('table'))
    .getAllByRole('row')
    .map((row) => [...row.children].map((cell) => cell.textContent));

describe('Visitors', () => {
  it('shows the title, the period and the trend computed from the last two months', async () => {
    const card = await render();
    expect(card.querySelector('[data-slot="card-title"]')).toHaveTextContent(/^Visitors$/);
    expect(card.querySelector('[data-slot="card-description"]')).toHaveTextContent(/^Last 6 months$/);
    const badge = card.querySelector('[data-slot="badge"]');
    expect(badge).toHaveTextContent(/^\+2% vs last month$/);
    expect(badge).toHaveAttribute('data-variant', 'secondary');
  });

  it('has no control, so the bridge lists nothing and nothing takes focus', async () => {
    const card = await render();
    expect(agentEntries(bridge.agent)).toEqual([]);
    expect(card.querySelectorAll('button, a[href], input, select, textarea, [tabindex]')).toHaveLength(0);
  });

  it('is agent-ready', async () => {
    await render();
    const ready = await checkAgentReady(bridge, fixture, 'visitors');
    expect(ready.failures).toEqual([]);
    expect(unnamedEntries(agentEntries(bridge.agent))).toEqual([]);
  });

  it('draws one area in the series color, as one named image with a data table', async () => {
    const card = await render();
    await waitFor(() => expect(marks(card)).toHaveLength(1));
    expect(marks(card)[0].style.fill).toBe('var(--color-desktop)');
    const plot = screen.getByRole('img', { name: 'Desktop visitors per month, January to June, area chart' });
    expect(plot.querySelectorAll('[tabindex], a[href], button')).toHaveLength(0);
    expect(tableRows()).toEqual([
      ['Month', 'Desktop'],
      ['January', '186'],
      ['February', '305'],
      ['March', '237'],
      ['April', '73'],
      ['May', '209'],
      ['June', '214'],
    ]);
  });

  it('paints the hover circles in the series colors and draws no hover line, as shadcn sets cursor={false}', async () => {
    const card = await render();
    await waitFor(() => expect(marks(card)).toHaveLength(1));
    const plot = card.querySelector<HTMLElement>('[data-slot="chart-plot"]')!;
    expect(await hoverCircleColors(plot)).toEqual(['var(--color-desktop)']);
    expect(plot.style.getPropertyValue('--vis-crosshair-line-stroke-color')).toBe('transparent');
  });

  // Recharts ends the axis at a round tick above the data: 320 for a largest month of 305.
  it('leaves the room of a round top tick above the highest point', async () => {
    const card = await render();
    const ys = () =>
      [...(marks(card)[0]?.getAttribute('d') ?? '').matchAll(/[\d.]+,([\d.]+)/g)].map((pair) => Number(pair[1]));
    // February is the highest point, and the largest y of the path is the axis. Unovis keeps up to 1px for the line.
    await waitFor(() => expect(1 - ys()[3] / Math.max(...ys())).toBeCloseTo(305 / 320, 2));
  });
});
