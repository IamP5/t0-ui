// The variant demos of the chart page, as a reader sees them: each drawing named as an image with its
// data in a table, the grid, axis, tooltip and legend each step adds, the four tooltip styles, the
// RTL chart in the language of its frame, and each demo clean through ui-sdk's bridge (K5).
// jsdom lays nothing out and has no hit testing, so a tooltip is read from the crosshair's template,
// with the content the container renders. The Chromium pass hovers the real thing.
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { render, screen, waitFor, within } from '@testing-library/angular';
import type { XYContainer } from '@unovis/ts/containers/xy-container';
import type { CrosshairConfigInterface } from '@unovis/ts/components/crosshair/config';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { stubChartLayout } from '../../../../../registry/testing/chart-layout';
import { ChartContainer } from '@/components/ui/chart/chart';
import { PreviewLanguage } from '../../docs/preview/language';
import { ChartEnterDemo } from './enter-demo';
import { ChartExampleAxisDemo } from './example-axis-demo';
import { ChartExampleDemo } from './example-demo';
import { ChartExampleGridDemo } from './example-grid-demo';
import { ChartExampleLegendDemo } from './example-legend-demo';
import { ChartExampleTooltipDemo } from './example-tooltip-demo';
import { ChartRtlDemo } from './rtl-demo';
import { ChartTooltipDemo } from './tooltip-demo';

stubChartLayout();

const NAME = 'Desktop and mobile users per month, January to June, bar chart';

const DEMOS: readonly (readonly [key: string, demo: Type<unknown>])[] = [
  ['chart-example', ChartExampleDemo],
  ['chart-example-grid', ChartExampleGridDemo],
  ['chart-example-axis', ChartExampleAxisDemo],
  ['chart-example-tooltip', ChartExampleTooltipDemo],
  ['chart-example-legend', ChartExampleLegendDemo],
  ['chart-tooltip', ChartTooltipDemo],
  ['chart-enter', ChartEnterDemo],
  ['chart-rtl', ChartRtlDemo],
];

const STEPS = DEMOS.slice(0, 5);

const bars = (container: Element) =>
  [...container.querySelectorAll<SVGPathElement>('[data-slot="chart-plot"] svg path')].filter((path) =>
    path.style.fill.startsWith('var(--color-'),
  );
const ticks = (container: Element) =>
  [...container.querySelectorAll('[data-slot="chart-plot"] svg text')].map((text) => text.textContent).filter(Boolean);
const text = (element: Element) => element.textContent!.trim();

/** The Unovis container the part drew, and the template of its crosshair. */
function drawn(fixture: ComponentFixture<unknown>) {
  const part = fixture.debugElement.query(By.directive(ChartContainer)).componentInstance as ChartContainer;
  const chart = part['drawn'] as XYContainer<unknown>;
  const crosshair = chart.config.crosshair?.config as CrosshairConfigInterface<unknown> | undefined;
  return { chart, template: crosshair?.template };
}

describe('chart variant demos', () => {
  it('draws two bars a month in each step and names the drawing, with its data in a table', async () => {
    // The demos are drawn one at a time, so each finds its own image.
    for (const [, demo] of STEPS) {
      TestBed.resetTestingModule();
      const { container, fixture } = await render(demo);
      await waitFor(() => expect(bars(container)).toHaveLength(12));
      expect(screen.getByRole('img', { name: NAME }).getAttribute('data-slot')).toBe('chart-plot');
      const table = within(container).getByRole('table', { name: 'Desktop and mobile users per month, January to June' });
      expect(within(table).getAllByRole('row')).toHaveLength(7);
      fixture.destroy();
    }
  });

  it('colors the series from the config, through --color-<key>', async () => {
    const { container } = await render(ChartExampleDemo);
    await waitFor(() => expect(bars(container)).toHaveLength(12));
    const css = container.querySelector('[data-slot="chart"] style')!.textContent!;
    expect(css).toContain('--color-desktop: #2563eb;');
    expect(css).toContain('--color-mobile: #60a5fa;');
    expect(new Set(bars(container).map((bar) => bar.style.fill))).toEqual(
      new Set(['var(--color-desktop)', 'var(--color-mobile)']),
    );
  });

  it('adds a grid, then month labels, in the steps that add them', async () => {
    const plain = await render(ChartExampleDemo);
    await waitFor(() => expect(bars(plain.container)).toHaveLength(12));
    expect(drawn(plain.fixture).chart.config.yAxis).toBeUndefined();
    plain.fixture.destroy();

    TestBed.resetTestingModule();
    const grid = await render(ChartExampleGridDemo);
    await waitFor(() => expect(bars(grid.container)).toHaveLength(12));
    const yAxis = drawn(grid.fixture).chart.config.yAxis!;
    expect(yAxis.config.gridLine).not.toBe(false);
    expect(yAxis.config.tickValues).toEqual([0, 80, 160, 240, 320]);
    expect(drawn(grid.fixture).chart.config.xAxis).toBeUndefined();
    expect(ticks(grid.container)).toEqual([]);
    grid.fixture.destroy();

    TestBed.resetTestingModule();
    const axis = await render(ChartExampleAxisDemo);
    await waitFor(() => expect(ticks(axis.container)).toEqual(['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun']));
    expect(drawn(axis.fixture).template).toBeUndefined();
  });

  it('labels every month on a chart as narrow as a phone draws it', async () => {
    // A 390 px page gives the chart 260 px. Unovis would keep only the two ends of an axis under 250 px.
    const width = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'clientWidth')!;
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', { configurable: true, get: () => 240 });
    try {
      const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
      const demos: [Type<unknown>, string[]][] = [
        [ChartExampleAxisDemo, months],
        [ChartExampleTooltipDemo, months],
        [ChartExampleLegendDemo, months],
        [ChartRtlDemo, ['يون', 'ماي', 'أبر', 'مار', 'فبر', 'ينا']],
      ];
      for (const [demo, labels] of demos) {
        TestBed.resetTestingModule();
        const { container, fixture } = await render(demo);
        await waitFor(() => expect(ticks(container)).toEqual(labels));
        fixture.destroy();
      }
    } finally {
      Object.defineProperty(HTMLElement.prototype, 'clientWidth', width);
    }
  });

  it('shows the month and both series in the tooltip of the tooltip step', async () => {
    const { container, fixture } = await render(ChartExampleTooltipDemo);
    await waitFor(() => expect(bars(container)).toHaveLength(12));
    const { template } = drawn(fixture);
    const tip = template!({ month: 'February', desktop: 305, mobile: 200 }, 1, []) as HTMLElement;
    expect(tip.getAttribute('data-slot')).toBe('chart-tooltip-content');
    expect(text(tip)).toBe('FebruaryDesktop305Mobile200');
    expect(tip.querySelectorAll('[data-slot="chart-tooltip-indicator"]')).toHaveLength(2);
  });

  it('lists both series in the legend of the legend step', async () => {
    const { container } = await render(ChartExampleLegendDemo);
    const legend = container.querySelector('[data-slot="chart-legend-content"]')!;
    expect([...legend.children].map(text)).toEqual(['Desktop', 'Mobile']);
    expect(legend.querySelectorAll('[data-slot="chart-legend-indicator"]')).toHaveLength(2);
  });

  it('draws the four tooltip styles: a label, dashed with no label, a nested label, and a dot', async () => {
    const { container } = await render(ChartTooltipDemo);
    const tips = [...container.querySelectorAll('[data-slot="chart-tooltip-content"]')];
    expect(tips.map(text)).toEqual([
      'Page ViewsDesktop186Mobile80',
      'Chrome1,286Firefox1,000',
      'Page ViewsDesktop12,486',
      'Chrome1,286',
    ]);
    const indicator = (tip: Element) => tip.querySelector('[data-slot="chart-tooltip-indicator"]')!.classList;
    expect(indicator(tips[0])).toContain('h-2.5');
    expect(indicator(tips[1])).toContain('border-dashed');
    expect(indicator(tips[2])).toContain('w-1');
    expect(indicator(tips[3])).toContain('h-2.5');
  });

  it('draws the line of the enter demo, named and with its data in a table', async () => {
    const { container, fixture } = await render(ChartEnterDemo);
    await waitFor(() => expect(ticks(container)).toEqual(['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun']));
    expect(screen.getByRole('img', { name: 'Visitors per month, January to June, line chart' })).toBeTruthy();
    expect(within(screen.getByRole('table')).getAllByRole('row')).toHaveLength(7);
    expect(text(drawn(fixture).template!({ month: 'March', visitors: 237 }, 2, []) as HTMLElement)).toBe('MarchVisitors237');
  });

  it('draws the RTL demo right to left in Arabic, January on the right', async () => {
    const { container, fixture } = await render(ChartRtlDemo);
    const chart = container.querySelector('[data-slot="chart"]')!;
    expect(chart.getAttribute('dir')).toBe('rtl');
    await waitFor(() => expect(ticks(container)).toEqual(['يون', 'ماي', 'أبر', 'مار', 'فبر', 'ينا']));
    expect([...chart.querySelector('[data-slot="chart-legend-content"]')!.children].map(text)).toEqual([
      'سطح المكتب',
      'الجوال',
    ]);
    const tip = drawn(fixture).template!({ month: 'january', desktop: 186, mobile: 80 }, 5, []) as HTMLElement;
    expect(text(tip)).toBe('ينايرسطح المكتب186الجوال80');
    expect(tip.firstElementChild!.className).toContain('w-32');
  });

  it('draws the RTL demo in the language of the frame around it, and follows a new choice', async () => {
    const preview = new PreviewLanguage();
    preview.language.set('he');
    const { container, fixture } = await render(ChartRtlDemo, {
      providers: [{ provide: PreviewLanguage, useValue: preview }],
    });
    const chart = container.querySelector('[data-slot="chart"]')!;
    expect(chart.getAttribute('dir')).toBe('rtl');
    await waitFor(() => expect(ticks(container)[5]).toBe('ינו'));

    preview.language.set('en');
    fixture.detectChanges();
    await fixture.whenStable();
    expect(chart.getAttribute('dir')).toBe('ltr');
    await waitFor(() => expect(ticks(container)).toEqual(['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun']));
    expect(screen.getByRole('img', { name: NAME })).toBeTruthy();
  });

  // One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
  const bridge = probeBridge();

  it.each(DEMOS)('%s is agent-ready', async (key, demo) => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(demo);
    fixture.detectChanges();
    await fixture.whenStable();
    try {
      const result = await checkAgentReady(bridge, fixture, key);
      expect(result.failures.join('\n')).toBe('');
      // A chart has no control: the reader hovers it, and an agent reads the table.
      expect(result.entries).toBe(0);
    } finally {
      fixture.destroy();
    }
  });
});
