import { render, screen, waitFor } from '@testing-library/angular';
import { LucideMonitor } from '@lucide/angular';
import { Axis } from '@unovis/ts/components/axis';
import { Crosshair } from '@unovis/ts/components/crosshair';
import { Donut } from '@unovis/ts/components/donut';
import { GroupedBar } from '@unovis/ts/components/grouped-bar';
import { RadialBar } from '@unovis/ts/components/radial-bar';
import { SingleContainer } from '@unovis/ts/containers/single-container';
import { XYContainer } from '@unovis/ts/containers/xy-container';
import { stubChartLayout } from '../../../testing/chart-layout';
import {
  ChartContainer,
  ChartLegendContent,
  ChartStyle,
  ChartTooltip,
  ChartTooltipContent,
  chartBands,
  chartFrame,
  chartGrid,
  chartPayload,
  chartStyle,
  chartTicks,
  chartXAxis,
  chartYAxis,
  type ChartConfig,
  type ChartContext,
  type ChartFactory,
} from './chart';
import { MOTION_CHANGE } from '@/lib/motion-policy';

const imports = [ChartContainer, ChartLegendContent, ChartStyle, ChartTooltipContent];

const config: ChartConfig = {
  views: { label: 'Page Views' },
  desktop: { label: 'Desktop', color: 'var(--chart-1)' },
  mobile: { label: 'Mobile', theme: { light: 'blue', dark: 'navy' } },
};

interface Row {
  month: string;
  desktop: number;
  mobile: number;
}
const rows: Row[] = [
  { month: 'January', desktop: 186, mobile: 80 },
  { month: 'February', desktop: 1305, mobile: 200 },
];
const payload = [
  { dataKey: 'desktop', name: 'desktop', value: 1305, color: 'var(--color-desktop)', payload: rows[1] },
  { dataKey: 'mobile', name: 'mobile', value: 200, color: 'var(--color-mobile)', payload: rows[1] },
];

describe('ChartContainer', () => {
  it('names the chart and gives each config key its color for light and dark', async () => {
    const { container } = await render(`<div t0ChartContainer [config]="config" id="visits"></div>`, {
      imports,
      componentProperties: { config },
    });
    const chart = container.querySelector('[data-slot="chart"]')!;
    expect(chart).toHaveAttribute('data-chart', 'chart-visits');
    const css = chart.querySelector('style')!.textContent!;
    expect(css).toContain(' [data-chart=chart-visits] {\n  --color-desktop: var(--chart-1);\n  --color-mobile: blue;\n}');
    expect(css).toContain('.dark [data-chart=chart-visits] {\n  --color-desktop: var(--chart-1);\n  --color-mobile: navy;\n}');
    expect(css).not.toContain('--color-views');
  });

  it('gives two charts different ids, and writes no style for a config with no color', async () => {
    const { container } = await render(
      `<div t0ChartContainer [config]="config"></div><div t0ChartContainer [config]="plain"></div>`,
      { imports, componentProperties: { config, plain: { views: { label: 'Page Views' } } } },
    );
    const [first, second] = container.querySelectorAll('[data-slot="chart"]');
    expect(first.getAttribute('data-chart')).toMatch(/^chart-t0-\d+$/);
    expect(second.getAttribute('data-chart')).not.toBe(first.getAttribute('data-chart'));
    expect(first.querySelector('style')).not.toBeNull();
    expect(second.querySelector('style')).toBeNull();
  });

  it('presents the drawing as one named image, hides it when it has no name, and leaves it out when there is no chart', async () => {
    const { container } = await render(
      `<div t0ChartContainer [config]="config" [chart]="chart" label="Visitors by month, bar chart"></div>
       <div t0ChartContainer [config]="config" [chart]="chart"></div>
       <div t0ChartContainer [config]="config"></div>`,
      { imports, componentProperties: { config, chart: () => ({ destroy() {} }) } },
    );
    expect(screen.getByRole('img', { name: 'Visitors by month, bar chart' })).toHaveAttribute('data-slot', 'chart-plot');
    const plots = container.querySelectorAll('[data-slot="chart-plot"]');
    expect(plots).toHaveLength(2);
    expect(plots[1]).toHaveAttribute('aria-hidden', 'true');
    expect(plots[1]).not.toHaveAttribute('aria-label');
  });

  it('draws the Crosshair line in the border color, and hides it when cursor is false', async () => {
    const { container } = await render(
      `<div t0ChartContainer [config]="config" [chart]="chart"></div>
       <div t0ChartContainer [config]="config" [chart]="chart" [cursor]="false"></div>`,
      { imports, componentProperties: { config, chart: () => ({ destroy() {} }) } },
    );
    const [withCursor, withoutCursor] = container.querySelectorAll<HTMLElement>('[data-slot="chart-plot"]');
    expect(withCursor).toHaveClass('[--vis-crosshair-line-stroke-color:var(--border)]');
    expect(withCursor.style.getPropertyValue('--vis-crosshair-line-stroke-color')).toBe('');
    expect(withoutCursor.style.getPropertyValue('--vis-crosshair-line-stroke-color')).toBe('transparent');
  });

  // jsdom has no layout, so this reads the classes. The small fixed size case of the lab shows the box.
  it('gives the drawing the height of the container when a class sets it to block, as md:block does', async () => {
    const { container } = await render(
      `<div t0ChartContainer [config]="config" [chart]="chart" class="hidden h-8 w-24 md:block"></div>`,
      { imports, componentProperties: { config, chart: () => ({ destroy() {} }) } },
    );
    const chart = container.querySelector('[data-slot="chart"]')!;
    expect(chart).toHaveClass('h-8', 'w-24', 'md:block');
    expect(chart).not.toHaveClass('flex');
    expect(chart.querySelector('[data-slot="chart-plot"]')).toHaveClass('h-full');
  });

  it('does not draw while the element has no width', async () => {
    const chart = vi.fn<ChartFactory>(() => ({ destroy() {} }));
    await render(`<div t0ChartContainer [config]="config" [chart]="chart"></div>`, {
      imports,
      componentProperties: { config, chart },
    });
    expect(chart).not.toHaveBeenCalled();
  });
});

describe('chartStyle', () => {
  it('is empty when no key has a color', () => {
    expect(chartStyle('chart-a', { views: { label: 'Page Views' } })).toBe('');
  });
});

describe('chartTicks', () => {
  it('returns the five round ticks Recharts draws, the last at or above the largest value', () => {
    expect(chartTicks(0, 305)).toEqual([0, 80, 160, 240, 320]);
    expect(chartTicks(0, 480)).toEqual([0, 150, 300, 450, 600]);
    expect(chartTicks(0, 1400)).toEqual([0, 350, 700, 1050, 1400]);
    expect(chartTicks(0, 3.2)).toEqual([0, 0.8, 1.6, 2.4, 3.2]);
    expect(chartTicks(0, 8)).toEqual([0, 2, 4, 6, 8]);
  });

  it('covers a range that does not start at zero, and one below zero', () => {
    expect(chartTicks(412, 462)).toEqual([405, 420, 435, 450, 465]);
    expect(chartTicks(-305, 0)).toEqual([-320, -240, -160, -80, 0]);
    expect(chartTicks(-50, 100)).toEqual([-50, 0, 50, 100, 150]);
  });

  it('returns as many ticks as it is asked for, and one for a range with no extent', () => {
    expect(chartTicks(0, 305, 3)).toEqual([0, 200, 400]);
    expect(chartTicks(7, 7)).toEqual([7]);
  });
});

describe('chartFrame', () => {
  it("adds Recharts' 30px for an x axis and 60px for a y axis to the margin, and takes the margins from Unovis", () => {
    expect(chartFrame({ left: 12, right: 12 })).toEqual({
      autoMargin: false,
      margin: { top: 0, right: 12, bottom: 30, left: 12 },
      bleed: { top: 0, right: 0, bottom: 0, left: 0 },
    });
    expect(chartFrame({ left: -20, right: 12 }, { x: true, y: true }).margin).toEqual({ top: 0, right: 12, bottom: 30, left: 40 });
    expect(chartFrame({ top: 20 }, {}).margin).toEqual({ top: 20, right: 0, bottom: 0, left: 0 });
  });

  it("has Recharts' 5px on each side for a chart with no margin", () => {
    expect(chartFrame().margin).toEqual({ top: 5, right: 5, bottom: 35, left: 5 });
  });
});

describe('chartXAxis, chartYAxis and chartGrid', () => {
  it('draws the labels of an x axis alone, and takes what a chart adds', () => {
    const axis = chartXAxis<object>({ numTicks: 6, tickPadding: 10 });
    expect(axis).toBeInstanceOf(Axis);
    expect(axis.config).toMatchObject({ type: 'x', gridLine: false, domainLine: false, tickLine: false, numTicks: 6, tickPadding: 10 });
    expect(chartXAxis<object>().config).toMatchObject({ tickPadding: 6.5, minMaxTicksOnlyWhenWidthIsLess: 0 });
  });

  it('draws a grid line and a label at each tick of a y axis, and no label for a grid', () => {
    const axis = chartYAxis<object>([0, 300, 600]);
    expect(axis.config).toMatchObject({ type: 'y', gridLine: true, domainLine: false, tickLine: false, tickPadding: 8, tickValues: [0, 300, 600] });
    expect(axis.config.tickFormat).toBeUndefined();
    const grid = chartGrid<object>([0, 300, 600]);
    expect(grid.config.tickValues).toEqual([0, 300, 600]);
    expect(grid.config.tickFormat?.(300, 1, [0, 300, 600])).toBe('');
  });
});

describe('chartPayload', () => {
  const row = { month: 'March', desktop: 237, mobile: 120 };

  it('has an item for each key in the order given, with the value of the row', () => {
    expect(chartPayload<typeof row>(['mobile', 'desktop'], row)).toEqual([
      { dataKey: 'mobile', name: 'mobile', value: 120, color: 'var(--color-mobile)', payload: row },
      { dataKey: 'desktop', name: 'desktop', value: 237, color: 'var(--color-desktop)', payload: row },
    ]);
  });

  it('has no value without a row, which is the payload of a legend', () => {
    expect(chartPayload<typeof row>(['desktop'])).toEqual([
      { dataKey: 'desktop', name: 'desktop', value: undefined, color: 'var(--color-desktop)', payload: undefined },
    ]);
  });
});

describe('chartBands', () => {
  it('puts half a band before the first bar and after the last', () => {
    expect(chartBands(6).xDomain).toEqual([-0.5, 5.5]);
    expect(chartBands(1).xDomain).toEqual([-0.5, 0.5]);
  });

  // Unovis draws a group at width / (count + 1) * (1 - groupPadding). Recharts draws it at 80% of width / count.
  it.each([4, 6, 8, 12])('leaves %i bars 80% of a band each', (count) => {
    const { groupPadding } = chartBands(count);
    expect((1 / (count + 1)) * (1 - groupPadding)).toBeCloseTo(0.8 / count, 10);
  });

  it('never returns a padding below zero, which Unovis does not take', () => {
    expect(chartBands(2).groupPadding).toBe(0);
  });
});

describe('ChartContainer with a size', () => {
  stubChartLayout();

  it('draws in the plot, draws again when the factory changes, and destroys what it drew', async () => {
    const destroyed: string[] = [];
    const factory = (name: string) =>
      vi.fn<ChartFactory>((element) => {
        element.setAttribute('data-drawn', name);
        return { destroy: () => destroyed.push(name) };
      });
    const first = factory('first');
    const second = factory('second');
    const view = await render(`<div t0ChartContainer [config]="config" [chart]="chart"></div>`, {
      imports,
      componentProperties: { config, chart: first },
    });
    const plot = view.container.querySelector('[data-slot="chart-plot"]')!;
    await waitFor(() => expect(plot.firstElementChild).toHaveAttribute('data-drawn', 'first'));
    expect(first.mock.calls[0][1].config).toBe(config);

    await view.rerender({ componentProperties: { config, chart: second } });
    await waitFor(() => expect(plot.firstElementChild).toHaveAttribute('data-drawn', 'second'));
    expect(destroyed).toEqual(['first']);

    view.fixture.destroy();
    expect(destroyed).toEqual(['first', 'second']);
  });

  it('draws a Unovis bar chart whose bars take the config colors, with nothing in the tab order', async () => {
    let context!: ChartContext;
    const chart: ChartFactory = (element, ctx) => {
      context = ctx;
      return new XYContainer<Row>(
        element,
        {
          duration: 0,
          components: [
            new GroupedBar<Row>({
              x: (_, index) => index,
              y: [(row) => row.desktop, (row) => row.mobile],
              color: ['var(--color-desktop)', 'var(--color-mobile)'],
            }),
          ],
          xAxis: new Axis<Row>({ type: 'x', tickFormat: (index) => rows[Number(index)]?.month ?? '' }),
          crosshair: new Crosshair<Row>({
            template: (row) => ctx.tooltipContent({ label: row.month, payload }),
          }),
        },
        rows,
      );
    };
    const { container } = await render(`<div t0ChartContainer [config]="config" [chart]="chart" label="Visitors by month"></div>`, {
      imports,
      componentProperties: { config, chart },
    });
    const plot = container.querySelector<HTMLElement>('[data-slot="chart-plot"]')!;
    await waitFor(() => expect(plot.querySelectorAll('svg path').length).toBeGreaterThanOrEqual(4));
    const fills = new Set([...plot.querySelectorAll<SVGPathElement>('svg path')].map((path) => path.style.fill));
    expect(fills).toContain('var(--color-desktop)');
    expect(fills).toContain('var(--color-mobile)');
    expect(plot.querySelectorAll('[tabindex], a[href], button')).toHaveLength(0);
    // Unovis writes role="figure" on the element it draws in. The named image around it stays.
    expect(plot).toHaveAttribute('role', 'img');
    expect(plot).toHaveAttribute('aria-label', 'Visitors by month');

    const tooltip = context.tooltipContent({ label: 'February', payload });
    expect(tooltip).toHaveAttribute('data-slot', 'chart-tooltip-content');
    expect(tooltip).toHaveTextContent('February');
    expect(tooltip).toHaveTextContent('Desktop1,305');
    expect(context.tooltipContent({ label: 'January', payload: payload.slice(0, 1) })).toBe(tooltip);
    expect(tooltip).toHaveTextContent('January');
    expect(tooltip).not.toHaveTextContent('Mobile');
  });

  // The speed of each level is in motion.css, which a spec does not load.
  it.each([
    ['speed 1', '', [400, 600, 100, 600]],
    ['speed 0.5', '--motion-speed: 0.5', [200, 300, 50, 300]],
    ['speed 0', '--motion-speed: 0', [0, 0, 0, 0]],
    ['reduced motion', '--motion-movement: 0', [0, 0, 0, 0]],
  ])('gives the parts of a Unovis chart the durations of %s', async (_name, style, expected) => {
    const bar = new GroupedBar<Row>({ x: (_, index) => index, y: (row) => row.desktop, duration: 400 });
    const xAxis = new Axis<Row>({ type: 'x' });
    // Without a config it shares the defaults of Unovis, which have to stay as they are.
    const crosshair = new Crosshair<Row>();
    const donut = new Donut<Row>({ value: (row) => row.desktop });
    const chart: ChartFactory = (element) => new XYContainer<Row>(element, { components: [bar], xAxis, crosshair }, rows);
    const pie: ChartFactory = (element) => new SingleContainer<Row[]>(element, { component: donut }, rows);
    await render(
      `<div t0ChartContainer style="${style}" [config]="config" [chart]="chart"></div>
       <div t0ChartContainer style="${style}" [config]="config" [chart]="pie"></div>`,
      { imports, componentProperties: { config, chart, pie } },
    );
    expect([bar, xAxis, crosshair, donut].map((part) => part.config.duration)).toEqual(expected);
    expect(new Crosshair<Row>().config.duration).toBe(100);
  });

  // A factory may draw with a part that is made once, outside it.
  it('takes each speed from the duration the app set, for a part that is drawn again and for a level that changes', async () => {
    const bar = new GroupedBar<Row>({ x: (_, index) => index, y: (row) => row.desktop, duration: 400 });
    const crosshair = new Crosshair<Row>({ duration: 80 });
    let drawn = 0;
    const factory = (): ChartFactory => (element) => {
      drawn++;
      return new XYContainer<Row>(element, { components: [bar], crosshair }, rows);
    };
    const { fixture, rerender, container } = await render(`<div t0ChartContainer [style.--motion-speed]="speed" [config]="config" [chart]="chart"></div>`, {
      imports,
      componentProperties: { config, chart: factory(), speed: 0.5 as number },
    });
    const durations = () => [bar.config.duration, crosshair.config.duration];
    expect(durations()).toEqual([200, 40]);
    await rerender({ componentProperties: { config, chart: factory(), speed: 0.5 } });
    await waitFor(() => expect(drawn).toBe(2));
    expect(durations()).toEqual([200, 40]);

    const root = container.querySelector<HTMLElement>('[t0ChartContainer]')!;
    for (const [speed, expected] of [['0', [0, 0]], ['1', [400, 80]], ['0.5', [200, 40]]] as const) {
      root.style.setProperty('--motion-speed', speed);
      document.documentElement.dispatchEvent(new Event(MOTION_CHANGE));
      await fixture.whenStable();
      expect(durations()).toEqual(expected);
    }
    // A change of the level draws nothing again.
    expect(drawn).toBe(2);
  });

  it('draws with the duration of the Unovis container at the speed of the page', async () => {
    const bar = new GroupedBar<Row>({ x: (_, index) => index, y: (row) => row.desktop });
    const drawn = vi.spyOn(bar, 'render');
    const chart: ChartFactory = (element) => new XYContainer<Row>(element, { duration: 300, components: [bar] }, rows);
    await render(`<div t0ChartContainer style="--motion-speed: 0.5" [config]="config" [chart]="chart"></div>`, {
      imports,
      componentProperties: { config, chart },
    });
    await waitFor(() => expect(drawn).toHaveBeenCalled());
    expect(drawn.mock.calls).toEqual([[150]]);
  });

  it.each([
    ['draws once when it is on the screen at load', 100, 1],
    ['draws again when it comes into view from below the screen', 5000, 2],
  ])('%s', async (_name, top, draws) => {
    const observers: { callback: IntersectionObserverCallback; target?: Element }[] = [];
    vi.stubGlobal(
      'IntersectionObserver',
      class {
        readonly own: (typeof observers)[number];
        constructor(callback: IntersectionObserverCallback) {
          observers.push((this.own = { callback }));
        }
        observe = (target: Element) => void (this.own.target = target);
        unobserve = () => undefined;
        disconnect = () => undefined;
      },
    );
    try {
      const chart = vi.fn<ChartFactory>(() => ({ destroy: () => undefined }));
      const view = await render(`<div t0ChartContainer [config]="config" [chart]="chart"></div>`, {
        imports,
        componentProperties: { config, chart },
      });
      const at = (y: number) => {
        for (const { callback, target } of [...observers]) {
          const entry = { target, isIntersecting: y < 600, boundingClientRect: { top: y, left: 0, right: 100 }, rootBounds: { bottom: 600 } };
          callback([entry as unknown as IntersectionObserverEntry], undefined as never);
        }
        return view.fixture.whenStable();
      };
      await at(top);
      expect(chart).toHaveBeenCalledTimes(1);
      await at(100);
      expect(chart).toHaveBeenCalledTimes(draws);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('draws a pie and a radial chart, whose Unovis tooltip is placed inside the plot', async () => {
    const pie: ChartFactory = (element, ctx) =>
      new SingleContainer<Row[]>(
        element,
        {
          duration: 0,
          component: new Donut<Row>({ value: (row) => row.desktop, color: 'var(--color-desktop)', arcWidth: 0 }),
          tooltip: new ChartTooltip({
            triggers: { [Donut.selectors.segment]: () => ctx.tooltipContent({ payload }) },
          }),
        },
        rows,
      );
    const radial: ChartFactory = (element) =>
      new SingleContainer<Row[]>(
        element,
        { duration: 0, component: new RadialBar<Row>({ value: (row) => row.desktop, centralLabel: '1,491' }) },
        rows,
      );
    const { container } = await render(
      `<div t0ChartContainer [config]="config" [chart]="pie"></div>
       <div t0ChartContainer [config]="config" [chart]="radial"></div>`,
      { imports, componentProperties: { config, pie, radial } },
    );
    const [first, second] = container.querySelectorAll<HTMLElement>('[data-slot="chart-plot"]');
    await waitFor(() => expect(first.querySelectorAll('svg path').length).toBeGreaterThanOrEqual(2));
    await waitFor(() => expect(second.querySelector('svg')).toHaveTextContent('1,491'));
    expect(first.querySelector('div[class*="tooltip"]')).not.toBeNull();
    expect(first.querySelectorAll('[tabindex]')).toHaveLength(0);
    expect(second.querySelectorAll('[tabindex]')).toHaveLength(0);
  });
});

describe('ChartTooltipContent', () => {
  const tooltip = (inputs: string, properties: Record<string, unknown> = {}) =>
    render(
      `<div t0ChartContainer [config]="config"><div t0ChartTooltipContent data-testid="tooltip" [payload]="payload" ${inputs}></div></div>`,
      { imports, componentProperties: { config, payload, ...properties } as Record<string, unknown> },
    );

  it('shows the label, then one row for each series with its config label and its value', async () => {
    await tooltip('label="February"');
    const content = screen.getByTestId('tooltip');
    expect(content.firstElementChild).toHaveTextContent('February');
    expect(content).toHaveTextContent('Desktop1,305');
    expect(content).toHaveTextContent('Mobile200');
    const [desktop, mobile] = content.querySelectorAll<HTMLElement>('[data-slot="chart-tooltip-indicator"]');
    expect(desktop.style.getPropertyValue('--color-bg')).toBe('var(--color-desktop)');
    expect(mobile.style.getPropertyValue('--color-border')).toBe('var(--color-mobile)');
  });

  it('takes the label from the config, from labelKey and from labelFormatter', async () => {
    const view = await tooltip('[label]="label" [labelKey]="labelKey" [labelFormatter]="format"', {
      label: 'views',
      labelKey: undefined,
      format: undefined,
    });
    const content = screen.getByTestId('tooltip');
    expect(content.firstElementChild).toHaveTextContent('Page Views');

    await view.rerender({ componentProperties: { config, payload, label: 'views', labelKey: 'month', format: undefined }, partialUpdate: true });
    expect(content.firstElementChild).not.toHaveTextContent('Page Views');

    await view.rerender({
      componentProperties: { label: 'views', labelKey: undefined, format: (value: unknown) => `${value} in 2024` },
      partialUpdate: true,
    });
    expect(content.firstElementChild).toHaveTextContent('Page Views in 2024');
  });

  it('names every row by nameKey, draws the config icon, and formats a row with formatter', async () => {
    const view = await tooltip('[nameKey]="nameKey" [formatter]="formatter"', { nameKey: 'views', formatter: undefined });
    const content = screen.getByTestId('tooltip');
    expect(content).toHaveTextContent('Page Views1,305');
    expect(content).toHaveTextContent('Page Views200');
    expect(content).not.toHaveTextContent('Mobile');

    await view.rerender({
      componentProperties: { config: { ...config, desktop: { label: 'Desktop', icon: LucideMonitor } }, nameKey: undefined },
      partialUpdate: true,
    });
    expect(content.querySelectorAll('svg')).toHaveLength(1);
    expect(content.querySelectorAll('[data-slot="chart-tooltip-indicator"]')).toHaveLength(1);

    await view.rerender({
      componentProperties: { formatter: (value: unknown, name: unknown) => `${name} had ${value}` },
      partialUpdate: true,
    });
    expect(content).toHaveTextContent('desktop had 1305');
    expect(content.querySelector('[data-slot="chart-tooltip-indicator"]')).toBeNull();
  });

  it('is hidden and empty when it is not active or has no payload', async () => {
    const view = await tooltip('[active]="active" label="February"', { active: false });
    const content = screen.getByTestId('tooltip');
    expect(content).toHaveAttribute('hidden');
    expect(content).toBeEmptyDOMElement();

    await view.rerender({ componentProperties: { active: true, payload: [] }, partialUpdate: true });
    expect(content).toHaveAttribute('hidden');

    await view.rerender({ componentProperties: { payload }, partialUpdate: true });
    expect(content).not.toHaveAttribute('hidden');
    expect(content).toHaveTextContent('February');
  });

  it('leaves out an item whose type is none', async () => {
    await tooltip('', { payload: [payload[0], { ...payload[1], type: 'none' }] });
    expect(screen.getByTestId('tooltip')).not.toHaveTextContent('Mobile');
  });

  it('cannot be used outside a chart container', async () => {
    await expect(render(`<div t0ChartTooltipContent></div>`, { imports })).rejects.toThrow(/ChartContainer/);
  });
});

describe('ChartLegendContent', () => {
  const legend = (inputs: string, properties: Record<string, unknown> = {}) =>
    render(
      `<div t0ChartContainer [config]="config"><div t0ChartLegendContent data-testid="legend" [payload]="payload" ${inputs}></div></div>`,
      { imports, componentProperties: { config, payload, ...properties } as Record<string, unknown> },
    );

  it('lists each series with its config label and its color', async () => {
    await legend('');
    const content = screen.getByTestId('legend');
    expect([...content.children].map((row) => row.textContent?.trim())).toEqual(['Desktop', 'Mobile']);
    const [desktop] = content.querySelectorAll<HTMLElement>('[data-slot="chart-legend-indicator"]');
    expect(desktop.style.backgroundColor).toBe('var(--color-desktop)');
  });

  it('draws the config icon unless hideIcon is set, and names rows by nameKey', async () => {
    const icons = { ...config, desktop: { label: 'Desktop', icon: LucideMonitor } };
    const view = await legend('[hideIcon]="hideIcon" [nameKey]="nameKey"', { config: icons, hideIcon: false, nameKey: undefined });
    const content = screen.getByTestId('legend');
    expect(content.querySelectorAll('svg')).toHaveLength(1);

    await view.rerender({ componentProperties: { hideIcon: true }, partialUpdate: true });
    expect(content.querySelectorAll('svg')).toHaveLength(0);
    expect(content.querySelectorAll('[data-slot="chart-legend-indicator"]')).toHaveLength(2);

    await view.rerender({ componentProperties: { nameKey: 'views' }, partialUpdate: true });
    expect([...content.children].map((row) => row.textContent?.trim())).toEqual(['Page Views', 'Page Views']);
  });

  it('is hidden when it has no payload', async () => {
    await legend('', { payload: [] });
    expect(screen.getByTestId('legend')).toHaveAttribute('hidden');
  });
});
