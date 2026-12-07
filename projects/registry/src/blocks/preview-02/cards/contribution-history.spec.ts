// `stubChartLayout` gives every element a box, so Unovis draws.
// Not covered: where a bar or a tick sits, the 40px cap on a bar's width, the tooltip under the
// pointer (jsdom has no hit testing), colors, and the two-column grid at `md`.
import { signal } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { screen, waitFor, within } from '@testing-library/angular';
import { DEFAULT_PREVIEW_CONTEXT, PREVIEW_CONTEXT } from '@/blocks/preview-context';
import { agentEntries, checkAgentReady, probeBridge, unnamedEntries } from '../../../../testing/agent';
import { stubChartLayout } from '../../../../testing/chart-layout';
import { ContributionHistory } from './contribution-history';

const bridge = probeBridge();

stubChartLayout();

let fixture: ComponentFixture<ContributionHistory>;

async function render(rounded = true) {
  TestBed.configureTestingModule({
    providers: [{ provide: PREVIEW_CONTEXT, useValue: signal({ ...DEFAULT_PREVIEW_CONTEXT, rounded }) }],
  });
  fixture = TestBed.createComponent(ContributionHistory);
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

describe('ContributionHistory', () => {
  it('shows the title, the description and the two summary items', async () => {
    const card = await render();
    expect(card.querySelector('[data-slot="card-title"]')).toHaveTextContent('Contribution History');
    expect(card.querySelector('[data-slot="card-description"]')).toHaveTextContent('Last 6 months of activity');
    const items = [...card.querySelectorAll('[data-slot="item-content"]')].map((item) =>
      [...item.children].map((line) => line.textContent?.trim()),
    );
    expect(items).toEqual([
      ['Upcoming', 'May 25, 2024', '$1,000 scheduled'],
      ['Auto-Save Plan', 'Accelerated', 'Recurring weekly'],
    ]);
  });

  it('names its one control, and the bridge finds it by that name', async () => {
    await render();
    const entries = agentEntries(bridge.agent);
    expect(unnamedEntries(entries)).toEqual([]);
    expect(entries.map((entry) => entry.label)).toEqual(['View Full Report']);
    expect(screen.getByRole('button', { name: 'View Full Report' })).toBeInTheDocument();
  });

  it('is agent-ready', async () => {
    await render();
    const ready = await checkAgentReady(bridge, fixture, 'contribution-history');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes]).toEqual([1, 1]);
  });

  it('lets an agent press View Full Report', async () => {
    await render();
    const result = await bridge.agent.act({ steps: [{ ref: 'View Full Report', action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
  });

  it('draws one bar a month as one named image with month ticks and a data table', async () => {
    const card = await render();
    await waitFor(() => expect(bars(card)).toHaveLength(6));
    expect(new Set(bars(card).map((path) => path.style.fill))).toEqual(new Set(['var(--color-amount)']));
    const plot = screen.getByRole('img', { name: 'Contributions per month, Dec to May, bar chart' });
    expect(plot.querySelectorAll('[tabindex], a[href], button')).toHaveLength(0);
    await waitFor(() => expect(plot).toHaveTextContent('DecJanFebMarAprMay'));

    const rows = within(screen.getByRole('table')).getAllByRole('row');
    expect(rows.map((row) => [...row.children].map((cell) => cell.textContent))).toEqual([
      ['Month', 'Contribution'],
      ['Dec', '800'],
      ['Jan', '1100'],
      ['Feb', '900'],
      ['Mar', '1300'],
      ['Apr', '750'],
      ['May', '1400'],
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
    expect(await hover(plot)).toHaveTextContent('Contribution');
    expect(plot.querySelectorAll('svg circle')).toHaveLength(0);
    expect(plot.style.getPropertyValue('--vis-crosshair-line-stroke-color')).toBe('transparent');
  });

  // Unovis moves each group of bars to its middle, and `stubChartLayout` makes the drawing 400px wide.
  it('stands the first and the last bar half a band off the edges, so the pointer reaches all of both', async () => {
    const card = await render();
    const middles = () =>
      bars(card).map((path) => Number(/translate\(([\d.]+)/.exec(path.parentElement?.getAttribute('transform') ?? '')?.[1]));
    const band = 400 / 6;
    await waitFor(() => expect(Math.min(...middles())).toBeCloseTo(band / 2, 3));
    expect(Math.max(...middles())).toBeCloseTo(400 - band / 2, 3);
  });
});
