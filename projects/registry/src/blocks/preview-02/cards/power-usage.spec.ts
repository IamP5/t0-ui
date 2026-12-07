// `stubChartLayout` gives every element a box, so Unovis draws.
// Not covered: where a bar or a tick sits, the tooltip under the pointer (jsdom has no hit
// testing), and colors.
import { signal } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { screen, waitFor, within } from '@testing-library/angular';
import { DEFAULT_PREVIEW_CONTEXT, PREVIEW_CONTEXT } from '@/blocks/preview-context';
import { agentEntries, checkAgentReady, probeBridge, unnamedEntries } from '../../../../testing/agent';
import { stubChartLayout } from '../../../../testing/chart-layout';
import { PowerUsage } from './power-usage';

const bridge = probeBridge();

stubChartLayout();

let fixture: ComponentFixture<PowerUsage>;

async function render(rounded = true) {
  TestBed.configureTestingModule({
    providers: [{ provide: PREVIEW_CONTEXT, useValue: signal({ ...DEFAULT_PREVIEW_CONTEXT, rounded }) }],
  });
  fixture = TestBed.createComponent(PowerUsage);
  fixture.detectChanges();
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

afterEach(() => fixture.destroy());

const bars = (card: HTMLElement) =>
  [...card.querySelectorAll<SVGPathElement>('[data-slot="chart-plot"] svg path')].filter((path) =>
    path.style.fill.startsWith('var(--color-'),
  );

// The Crosshair answers a mousemove over the chart's svg, and shows its tooltip only for a chart
// inside the viewport, so the svg gets the box jsdom does not give it. clientX is the x in the plot.
async function hover(plot: HTMLElement) {
  const svg = plot.querySelector('svg')!;
  svg.getBoundingClientRect = () => new DOMRect(0, 0, 400, 250);
  svg.dispatchEvent(new MouseEvent('mousemove', { clientX: 200, clientY: 100 }));
  let tooltip: HTMLElement | null = null;
  await waitFor(() => expect((tooltip = plot.querySelector('[data-slot="chart-tooltip-content"]'))).not.toBeNull());
  return tooltip!;
}

const numbers = (card: HTMLElement, command: RegExp) =>
  bars(card).flatMap((path) =>
    [...(path.getAttribute('d') ?? '').matchAll(command)].map((match) => Math.abs(Number(match[1]))),
  );
const cornerRadii = (card: HTMLElement) => numbers(card, /a([\d.e-]+),/g);
const sideLengths = (card: HTMLElement) => numbers(card, /v(-?[\d.e-]+)/g);

describe('PowerUsage', () => {
  it('shows the title, the place, the two readings and the battery level', async () => {
    const card = await render();
    expect(card.querySelector('[data-slot="card-title"]')).toHaveTextContent(/^Power Usage$/);
    expect(card.querySelector('[data-slot="card-description"]')).toHaveTextContent(/^Whole Home$/);
    const readings = [...card.querySelectorAll('.grid-cols-2 > div')].map((cell) =>
      [...cell.children].map((line) => line.textContent?.trim()),
    );
    expect(readings).toEqual([
      ['Currently Using', '3.4 kW'],
      ['Solar Gen', '+1.2 kW'],
    ]);
    expect(card.querySelector('[data-slot="card-footer"]')).toHaveTextContent(/^Battery Level\s*85%$/);
    expect(card.querySelectorAll('[data-slot="separator"]')).toHaveLength(1);
  });

  it('names its progress bar, and the bridge finds it by that name with the level as its value', async () => {
    await render();
    const entries = agentEntries(bridge.agent);
    expect(unnamedEntries(entries)).toEqual([]);
    expect(entries.map((entry) => [entry.component, entry.label])).toEqual([['progress', 'Battery Level']]);
    expect(screen.getByRole('progressbar', { name: 'Battery Level' })).toHaveAttribute('aria-valuenow', '85');
  });

  it('is agent-ready', async () => {
    await render();
    const ready = await checkAgentReady(bridge, fixture, 'power-usage');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes]).toEqual([1, 0]);
  });

  it('draws one bar an hour in the series color, as one named image with hour ticks and a data table', async () => {
    const card = await render();
    await waitFor(() => expect(bars(card)).toHaveLength(8));
    expect(new Set(bars(card).map((path) => path.style.fill))).toEqual(new Set(['var(--color-usage)']));
    const plot = screen.getByRole('img', {
      name: 'Whole home power usage in kilowatts by hour, 6 a.m. to 8 p.m., bar chart',
    });
    expect(plot.querySelectorAll('[tabindex], a[href], button')).toHaveLength(0);
    await waitFor(() => expect(plot).toHaveTextContent('6a8a10a12p2p4p6p8p'));

    const rows = within(screen.getByRole('table')).getAllByRole('row');
    expect(rows.map((row) => [...row.children].map((cell) => cell.textContent))).toEqual([
      ['Hour', 'Usage (kW)'],
      ['6a', '1.2'],
      ['8a', '2.8'],
      ['10a', '3.1'],
      ['12p', '2.4'],
      ['2p', '3.4'],
      ['4p', '2.9'],
      ['6p', '3.8'],
      ['8p', '3.2'],
    ]);
  });

  it('rounds the bars for a rounded style and squares them for a square one', async () => {
    const rounded = await render(true);
    await waitFor(() => expect(Math.max(...cornerRadii(rounded))).toBeGreaterThan(0));

    fixture.destroy();
    TestBed.resetTestingModule();
    const square = await render(false);
    // The bars grow from nothing, and a bar with no height has no corner to round in either style.
    await waitFor(() => expect(Math.max(...sideLengths(square))).toBeGreaterThan(1));
    expect(Math.max(...cornerRadii(square))).toBe(0);
  });

  it('shows only the tooltip on a hovered bar, with no circle and no hover line, as shadcn sets cursor={false}', async () => {
    const card = await render();
    await waitFor(() => expect(bars(card).length).toBeGreaterThan(0));
    const plot = card.querySelector<HTMLElement>('[data-slot="chart-plot"]')!;
    expect(await hover(plot)).toHaveTextContent('Usage (kW)');
    expect(plot.querySelectorAll('svg circle')).toHaveLength(0);
    expect(plot.style.getPropertyValue('--vis-crosshair-line-stroke-color')).toBe('transparent');
  });

  // Unovis moves each group of bars to its middle, and `stubChartLayout` makes the drawing 400px wide.
  it('stands the first and the last bar half a band off the edges, so the pointer reaches all of both', async () => {
    const card = await render();
    const middles = () =>
      bars(card).map((path) => Number(/translate\(([\d.]+)/.exec(path.parentElement?.getAttribute('transform') ?? '')?.[1]));
    const band = 400 / 8;
    await waitFor(() => expect(Math.min(...middles())).toBeCloseTo(band / 2, 3));
    expect(Math.max(...middles())).toBeCloseTo(400 - band / 2, 3);
  });
});
