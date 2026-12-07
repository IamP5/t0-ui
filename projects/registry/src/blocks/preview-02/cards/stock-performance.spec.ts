// `stubChartLayout` gives every element a box, so Unovis draws.
// Not covered: where a mark sits, the tooltip under the pointer (jsdom has no hit testing), the
// gradient and the dashed grid as painted, and where the list opens.
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { screen, waitFor, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { agentEntries, checkAgentReady, probeBridge, unnamedEntries } from '../../../../testing/agent';
import { stubChartLayout } from '../../../../testing/chart-layout';
import { StockPerformance } from './stock-performance';

const bridge = probeBridge();

stubChartLayout();

let fixture: ComponentFixture<StockPerformance>;

async function render() {
  fixture = TestBed.createComponent(StockPerformance);
  fixture.detectChanges();
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

afterEach(() => fixture.destroy());

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];

const prices = () =>
  within(screen.getByRole('table'))
    .getAllByRole('row')
    .slice(1)
    .map((row) => [...row.children].map((cell) => cell.textContent));

const table = (values: number[]) => values.map((price, index) => [MONTHS[index], String(price)]);

// The Crosshair draws its circles on a mousemove over the chart's svg. d3 reads the pointer
// against jsdom's empty client rect, so clientX is the x in the plot.
async function hoverCircleColors(plot: HTMLElement) {
  plot.querySelector('svg')!.dispatchEvent(new MouseEvent('mousemove', { clientX: 200, clientY: 100 }));
  let circles: SVGCircleElement[] = [];
  await waitFor(() => expect((circles = [...plot.querySelectorAll<SVGCircleElement>('svg circle')])).not.toEqual([]));
  return circles.map((circle) => circle.style.fill);
}

const areas = (card: HTMLElement) =>
  [...card.querySelectorAll<SVGPathElement>('[data-slot="chart-plot"] svg path')].filter(
    (path) => path.style.fill.includes('fillPrice') || (path.getAttribute('fill') ?? '').includes('fillPrice'),
  );

const tickerInput = () => screen.getByRole<HTMLInputElement>('combobox', { name: 'Ticker' });

describe('StockPerformance', () => {
  it('shows the title, the description and VOO as the ticker', async () => {
    const card = await render();
    expect(card.querySelector('[data-slot="card-title"]')).toHaveTextContent(/^Stock Performance$/);
    expect(card.querySelector('[data-slot="card-description"]')).toHaveTextContent(/^6-month price history\.$/);
    expect(tickerInput().value).toBe('VOO');
    expect(tickerInput()).toHaveAttribute('placeholder', 'Search ticker...');
    expect(card.querySelectorAll('[data-slot="separator"]')).toHaveLength(1);
  });

  it('names its one control, and the bridge lists it as Ticker with VOO chosen', async () => {
    await render();
    const entries = agentEntries(bridge.agent);
    expect(unnamedEntries(entries)).toEqual([]);
    const ticker = entries.find((entry) => entry.component === 'combobox');
    expect(ticker?.label).toBe('Ticker');
    expect(ticker?.['value']).toBe('VOO');
  });

  it('is agent-ready', async () => {
    await render();
    const ready = await checkAgentReady(bridge, fixture, 'stock-performance');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes]).toEqual([1, 4]);
  });

  it('draws the VOO prices as one area under a line, as one named image with a data table', async () => {
    const card = await render();
    await waitFor(() => expect(areas(card)).toHaveLength(1));
    const plot = screen.getByRole('img', { name: 'VOO price per month, January to June, area chart' });
    expect(plot.querySelectorAll('[tabindex], a[href], button')).toHaveLength(0);
    const stops = [...plot.querySelectorAll('linearGradient#fillPrice stop')].map((stop) => [
      stop.getAttribute('stop-color'),
      stop.getAttribute('stop-opacity'),
    ]);
    expect(stops).toEqual([
      ['var(--color-price)', '0.3'],
      ['var(--color-price)', '0.05'],
    ]);
    expect(prices()).toEqual(table([412, 438, 395, 450, 420, 462]));
  });

  it('lets an agent pick a ticker, and the chart and its table follow', async () => {
    const card = await render();
    const picked = await bridge.agent.act({ steps: [{ ref: 'Ticker', action: 'setValue', args: ['AAPL'] }] });
    expect(picked.ok, picked.error?.message).toBe(true);
    await fixture.whenStable();
    expect(tickerInput().value).toBe('AAPL');
    expect(prices()).toEqual(table([185, 210, 172, 198, 178, 215]));
    expect(
      await screen.findByRole('img', { name: 'AAPL price per month, January to June, area chart' }),
    ).toBeInTheDocument();
    await waitFor(() => expect(areas(card)).toHaveLength(1));
  });

  it('shows the default prices for a ticker with no data of its own', async () => {
    await render();
    const picked = await bridge.agent.act({ steps: [{ ref: 'Ticker', action: 'setValue', args: ['MSFT'] }] });
    expect(picked.ok, picked.error?.message).toBe(true);
    await fixture.whenStable();
    expect(prices()).toEqual(table([100, 118, 95, 125, 108, 130]));
  });

  it('lets a person search the list from the keyboard and choose with Enter', async () => {
    await render();
    const user = userEvent.setup();
    await user.click(tickerInput());
    await user.clear(tickerInput());
    await user.keyboard('aa');
    await waitFor(() =>
      expect(screen.getAllByRole('option').map((option) => option.textContent?.trim())).toEqual(['AAPL']),
    );
    await user.keyboard('{ArrowDown}{Enter}');
    await fixture.whenStable();
    expect(tickerInput().value).toBe('AAPL');
    expect(prices()).toEqual(table([185, 210, 172, 198, 178, 215]));
  });

  it('says so when no ticker matches, and keeps the prices it had', async () => {
    await render();
    const user = userEvent.setup();
    await user.click(tickerInput());
    await user.clear(tickerInput());
    await user.keyboard('zz');
    expect(await screen.findByText('No tickers found.')).toBeInTheDocument();
    expect(prices()).toEqual(table([412, 438, 395, 450, 420, 462]));
  });

  it('paints the hover circles in the series colors and draws no hover line, as shadcn sets cursor={false}', async () => {
    const card = await render();
    await waitFor(() => expect(areas(card)).toHaveLength(1));
    const plot = card.querySelector<HTMLElement>('[data-slot="chart-plot"]')!;
    expect(await hoverCircleColors(plot)).toEqual(['var(--color-price)']);
    expect(plot.style.getPropertyValue('--vis-crosshair-line-stroke-color')).toBe('transparent');
  });

  it('draws five grid lines, from 0 to the round tick of 600 above the highest price', async () => {
    const card = await render();
    const plot = card.querySelector('[data-slot="chart-plot"]')!;
    await waitFor(() => expect(plot.querySelectorAll('svg line[x2="400"]')).toHaveLength(5));
  });
});
