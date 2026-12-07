// `stubChartLayout` gives every element a box, so Unovis draws.
// Not covered: how tall a bar is, where a tick
// sits, the tooltip under the pointer (jsdom has no hit testing), colors, and the dashed grid.
import { signal } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { screen, waitFor, within } from '@testing-library/angular';
import { DEFAULT_PREVIEW_CONTEXT, PREVIEW_CONTEXT } from '@/blocks/preview-context';
import { agentEntries, checkAgentReady, probeBridge, unnamedEntries } from '../../../../testing/agent';
import { stubChartLayout } from '../../../../testing/chart-layout';
import { BarChartCard } from './bar-chart-card';

const bridge = probeBridge();

stubChartLayout();

let fixture: ComponentFixture<BarChartCard>;

async function render(rounded = true) {
  TestBed.configureTestingModule({
    providers: [{ provide: PREVIEW_CONTEXT, useValue: signal({ ...DEFAULT_PREVIEW_CONTEXT, rounded }) }],
  });
  fixture = TestBed.createComponent(BarChartCard);
  fixture.detectChanges();
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

afterEach(() => fixture.destroy());

const bars = (card: HTMLElement) =>
  [...card.querySelectorAll<SVGPathElement>('[data-slot="chart-plot"] svg path')].filter((path) =>
    path.style.fill.startsWith('var(--color-'),
  );

const numbers = (card: HTMLElement, command: RegExp) =>
  bars(card).flatMap((path) =>
    [...(path.getAttribute('d') ?? '').matchAll(command)].map((match) => Math.abs(Number(match[1]))),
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

const cornerRadii = (card: HTMLElement) => numbers(card, /a([\d.e-]+),/g);
const sideLengths = (card: HTMLElement) => numbers(card, /v(-?[\d.e-]+)/g);

describe('BarChartCard', () => {
  it('shows the title, the description and the totals computed from the data', async () => {
    const card = await render();
    expect(card).toHaveTextContent('Traffic channels');
    expect(card).toHaveTextContent(
      'Monthly desktop and mobile traffic for the last six months—compare volume and mix across platforms and devices at a glance.',
    );
    const stats = [...card.querySelectorAll('.grid-cols-3 > div')].map((cell) =>
      [...cell.children].map((line) => line.textContent?.trim()),
    );
    expect(stats).toEqual([
      ['Desktop', '1,224'],
      ['Mobile', '860'],
      ['Mix Delta', '+42%'],
    ]);
  });

  it('names its one control, and the bridge finds it by that name', async () => {
    await render();
    const entries = agentEntries(bridge.agent);
    expect(unnamedEntries(entries)).toEqual([]);
    expect(entries.map((entry) => entry.label)).toEqual(['View report']);
    expect(screen.getByRole('button', { name: 'View report' })).toBeInTheDocument();
  });

  it('is agent-ready', async () => {
    await render();
    const ready = await checkAgentReady(bridge, fixture, 'bar-chart-card');
    expect(ready.failures).toEqual([]);
    expect(ready.entries).toBe(1);
  });

  it('lets an agent press View report', async () => {
    await render();
    const result = await bridge.agent.act({ steps: [{ ref: 'View report', action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
  });

  it('draws two bars a month in the series colors, as one named image with a legend and a data table', async () => {
    const card = await render();
    await waitFor(() => expect(bars(card)).toHaveLength(12));
    expect(new Set(bars(card).map((path) => path.style.fill))).toEqual(
      new Set(['var(--color-desktop)', 'var(--color-mobile)']),
    );
    const plot = screen.getByRole('img', {
      name: 'Desktop and mobile traffic per month, January to June, bar chart',
    });
    expect(plot.querySelectorAll('[tabindex], a[href], button')).toHaveLength(0);
    await waitFor(() => expect(plot).toHaveTextContent('JanFebMarAprMayJun'));

    const legend = card.querySelector('[data-slot="chart-legend-content"]')!;
    expect([...legend.children].map((row) => row.textContent?.trim())).toEqual(['Desktop', 'Mobile']);

    const rows = within(screen.getByRole('table')).getAllByRole('row');
    expect(rows.map((row) => [...row.children].map((cell) => cell.textContent))).toEqual([
      ['Month', 'Desktop', 'Mobile'],
      ['January', '186', '80'],
      ['February', '305', '200'],
      ['March', '237', '120'],
      ['April', '73', '190'],
      ['May', '209', '130'],
      ['June', '214', '140'],
    ]);
  });

  it('shows only the tooltip on a hovered bar, with no circle and no hover line, as shadcn sets cursor={false}', async () => {
    const card = await render();
    await waitFor(() => expect(bars(card)).toHaveLength(12));
    const plot = card.querySelector<HTMLElement>('[data-slot="chart-plot"]')!;
    expect(await hover(plot)).toHaveTextContent('Desktop');
    expect(plot.querySelectorAll('svg circle')).toHaveLength(0);
    expect(plot.style.getPropertyValue('--vis-crosshair-line-stroke-color')).toBe('transparent');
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

  // Unovis moves each group of bars to its middle, and `stubChartLayout` makes the drawing 400px wide.
  it('stands the first and the last bar half a band off the edges, so the pointer reaches all of both', async () => {
    const card = await render();
    const middles = () =>
      bars(card).map((path) => Number(/translate\(([\d.]+)/.exec(path.parentElement?.getAttribute('transform') ?? '')?.[1]));
    const band = 400 / 6;
    await waitFor(() => expect(Math.min(...middles())).toBeCloseTo(band / 2, 3));
    expect(Math.max(...middles())).toBeCloseTo(400 - band / 2, 3);
  });

  it('draws three grid lines, at 0, 160 and the round tick of 320 above the tallest bar of 305', async () => {
    const card = await render();
    const plot = card.querySelector('[data-slot="chart-plot"]')!;
    await waitFor(() => expect(plot.querySelectorAll('svg line[x2="400"]')).toHaveLength(3));
  });
});
