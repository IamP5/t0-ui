// `stubChartLayout` gives every element a box, so Unovis draws.
// Not covered: where a bar sits, the tooltip under the pointer (jsdom has no hit testing), colors,
// and that the charts and the amounts are hidden below `md` (jsdom loads no stylesheet).
import { signal } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { screen, waitFor, within } from '@testing-library/angular';
import { DEFAULT_PREVIEW_CONTEXT, PREVIEW_CONTEXT } from '@/blocks/preview-context';
import { agentEntries, checkAgentReady, probeBridge, unnamedEntries } from '../../../../testing/agent';
import { stubChartLayout } from '../../../../testing/chart-layout';
import { DividendIncome } from './dividend-income';

const bridge = probeBridge();

stubChartLayout();

let fixture: ComponentFixture<DividendIncome>;

async function render(rounded = true) {
  TestBed.configureTestingModule({
    providers: [{ provide: PREVIEW_CONTEXT, useValue: signal({ ...DEFAULT_PREVIEW_CONTEXT, rounded }) }],
  });
  fixture = TestBed.createComponent(DividendIncome);
  fixture.detectChanges();
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

afterEach(() => fixture.destroy());

const bars = (card: HTMLElement) =>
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

const numbers = (card: HTMLElement, command: RegExp) =>
  bars(card).flatMap((path) =>
    [...(path.getAttribute('d') ?? '').matchAll(command)].map((match) => Math.abs(Number(match[1]))),
  );
const cornerRadii = (card: HTMLElement) => numbers(card, /a([\d.e-]+),/g);
const sideLengths = (card: HTMLElement) => numbers(card, /v(-?[\d.e-]+)/g);

describe('DividendIncome', () => {
  it('shows the title, the description and one item per holding with its shares and amount', async () => {
    const card = await render();
    expect(card.querySelector('[data-slot="card-title"]')).toHaveTextContent('Q2 Dividend Income');
    expect(card.querySelector('[data-slot="card-description"]')).toHaveTextContent(
      'Quarterly dividend payouts across your portfolio holdings.',
    );
    const list = screen.getByRole('list');
    const items = [...list.querySelectorAll('[data-slot="item"]')].map((item) => [
      item.querySelector('[data-slot="item-title"]')?.textContent?.trim(),
      item.querySelector('[data-slot="item-description"]')?.textContent?.trim(),
      item.lastElementChild?.textContent?.trim(),
    ]);
    expect(items).toEqual([
      ['Vanguard VIG', '450 Shares', '$1,842.10'],
      ['S&P 500 VOO', '112 Shares', '$928.40'],
      ['Apple AAPL', '85 Shares', '$340.00'],
      ['Realty Income', '320 Shares', '$1,139.50'],
    ]);
  });

  it('names its one control, and the bridge finds it by that name', async () => {
    await render();
    const entries = agentEntries(bridge.agent);
    expect(unnamedEntries(entries)).toEqual([]);
    expect(entries.map((entry) => entry.label)).toEqual(['Close']);
    expect(screen.getByRole('button', { name: 'Close' })).toBeInTheDocument();
  });

  it('is agent-ready', async () => {
    await render();
    const ready = await checkAgentReady(bridge, fixture, 'dividend-income');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes]).toEqual([1, 1]);
  });

  it('lets an agent press Close', async () => {
    await render();
    const result = await bridge.agent.act({ steps: [{ ref: 'Close', action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
  });

  it('draws four bars per holding, each chart a named image with its data table', async () => {
    const card = await render();
    await waitFor(() => expect(bars(card)).toHaveLength(16));
    expect(new Set(bars(card).map((path) => path.style.fill))).toEqual(new Set(['var(--color-value)']));
    expect(screen.getAllByRole('img').map((plot) => plot.getAttribute('aria-label'))).toEqual([
      'Vanguard VIG dividend per quarter, Q1 to Q4, bar chart',
      'S&P 500 VOO dividend per quarter, Q1 to Q4, bar chart',
      'Apple AAPL dividend per quarter, Q1 to Q4, bar chart',
      'Realty Income dividend per quarter, Q1 to Q4, bar chart',
    ]);

    const tables = screen.getAllByRole('table').map((table) => [
      table.querySelector('caption')?.textContent?.trim(),
      ...within(table)
        .getAllByRole('row')
        .slice(1)
        .map((row) => [...row.children].map((cell) => cell.textContent).join(' ')),
    ]);
    expect(tables).toEqual([
      ['Vanguard VIG dividend per quarter, Q1 to Q4', 'Q1 380', 'Q2 420', 'Q3 390', 'Q4 652'],
      ['S&P 500 VOO dividend per quarter, Q1 to Q4', 'Q1 180', 'Q2 210', 'Q3 320', 'Q4 218'],
      ['Apple AAPL dividend per quarter, Q1 to Q4', 'Q1 60', 'Q2 70', 'Q3 120', 'Q4 90'],
      ['Realty Income dividend per quarter, Q1 to Q4', 'Q1 240', 'Q2 260', 'Q3 280', 'Q4 360'],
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

  it('paints the hover circles in the series colors and draws no hover line, as shadcn sets cursor={false}', async () => {
    const card = await render();
    await waitFor(() => expect(bars(card).length).toBeGreaterThan(0));
    const plot = card.querySelector<HTMLElement>('[data-slot="chart-plot"]')!;
    expect(await hoverCircleColors(plot)).toEqual(['var(--color-value)']);
    const plots = [...card.querySelectorAll<HTMLElement>('[data-slot="chart-plot"]')];
    expect(plots.map((each) => each.style.getPropertyValue('--vis-crosshair-line-stroke-color'))).toEqual(
      plots.map(() => 'transparent'),
    );
  });
});
