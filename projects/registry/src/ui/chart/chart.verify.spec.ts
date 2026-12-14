// K3 for chart. Property: for every kind of config, with and without an id, a user class, a label
// and a chart, the container writes its data-chart, its classes and a style element whose text gives
// each colored key its `--color-<key>` for light and for dark. For every indicator, hideLabel,
// hideIndicator, active and one or two series, the tooltip content shows the rows, the label and
// the indicators shadcn's shows, with their classes. For every verticalAlign, hideIcon, nameKey and
// payload, the legend content shows one entry per series with an icon or a square.
// Harm when it breaks: a series drawn with no color because `var(--color-<key>)` is not set, two
// charts on a page that share one set of colors, a tooltip that shows a square where the user asked
// for a line or no label where one was asked for, or a legend above the chart that draws below it.
// Not covered: what Unovis paints, layout, and the pointer. jsdom gives every element a width of 0,
// so the container draws no chart here. chart.spec.ts draws three with a stubbed layout.
import { Directive } from '@angular/core';
import { LucideMonitor } from '@lucide/angular';

import { attrs, forkPart, swap, withHost, withTemplate, type Mounted } from '../../../testing/mount';
import { catches, holds } from '../../../testing/rule';
import { allOf, checkVariants, type Combination, type PartContract } from '../../../testing/variants';
import {
  ChartContainer,
  ChartLegendContent,
  ChartStyle,
  ChartTooltipContent,
  type ChartConfig,
  type ChartFactory,
  type ChartIndicator,
  type ChartPayloadItem,
} from './chart';
import { scaled } from '../../../testing/timeouts';

const CONFIGS = {
  none: { desktop: { label: 'Desktop' }, mobile: { label: 'Mobile' } },
  color: { desktop: { label: 'Desktop', color: 'red' }, mobile: { label: 'Mobile', color: 'blue' } },
  theme: {
    desktop: { label: 'Desktop', theme: { light: 'red', dark: 'pink' } },
    mobile: { label: 'Mobile', theme: { light: 'blue', dark: 'navy' } },
  },
  mixed: {
    views: { label: 'Page Views' },
    desktop: { label: 'Desktop', color: 'red' },
    mobile: { label: 'Mobile', theme: { light: 'blue', dark: 'navy' } },
  },
  icons: {
    desktop: { label: 'Desktop', color: 'red', icon: LucideMonitor },
    mobile: { label: 'Mobile', color: 'blue' },
    chrome: { label: 'Chrome' },
    safari: { label: 'Safari' },
  },
} satisfies Record<string, ChartConfig>;

// The variables each config must set, per theme. Written out, not computed from the config.
const VARIABLES: Record<ConfigKind, { light: string; dark: string } | null> = {
  none: null,
  color: {
    light: '--color-desktop: red; --color-mobile: blue;',
    dark: '--color-desktop: red; --color-mobile: blue;',
  },
  theme: {
    light: '--color-desktop: red; --color-mobile: blue;',
    dark: '--color-desktop: pink; --color-mobile: navy;',
  },
  mixed: {
    light: '--color-desktop: red; --color-mobile: blue;',
    dark: '--color-desktop: red; --color-mobile: navy;',
  },
};
type ConfigKind = 'none' | 'color' | 'theme' | 'mixed';

const SERIES: readonly ChartPayloadItem[] = [
  { name: 'desktop', dataKey: 'desktop', value: 1860, color: 'red', payload: { browser: 'chrome' } },
  { name: 'mobile', dataKey: 'mobile', value: 80, color: 'blue', payload: { browser: 'safari' } },
];

// The template of a combination is a string, so the objects it binds come from this directive.
@Directive({ selector: '[chartFixture]', exportAs: 'fixture' })
class Fixture {
  readonly configs = CONFIGS;
  readonly series = SERIES;
  readonly draw: ChartFactory = () => ({ destroy: () => undefined });
}

const imports = [ChartContainer, ChartTooltipContent, ChartLegendContent, Fixture];
const fixture = '<ng-container chartFixture #f="fixture" />';

// The text of each text node, joined by one space: Angular drops the whitespace between elements.
const text = (element: Element | null) => {
  const found: string[] = [];
  const walk = (node: Node) => {
    if (node.nodeType === Node.TEXT_NODE) found.push((node.textContent ?? '').replace(/\s+/g, ' ').trim());
    node.childNodes.forEach(walk);
  };
  if (element) walk(element);
  return found.filter(Boolean).join(' ');
};
const expectText = (what: string, actual: string, expected: string) => {
  if (actual !== expected) throw new Error(`${what} is ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)}`);
};

// ---- ChartContainer and ChartStyle ---------------------------------------------------------

const containerAxes = {
  config: allOf<ConfigKind>()(['none', 'color', 'theme', 'mixed']),
  id: [undefined, 'visitors'],
  userClass: [undefined, 'aspect-square text-sm'],
  label: [undefined, 'Visitors per day'],
  chart: [false, true],
} as const;
type ContainerInputs = Combination<typeof containerAxes>;

const containerTemplate = ({ config, id, userClass, label, chart }: ContainerInputs) => `
  ${fixture}
  <div t0ChartContainer [config]="f.configs.${config}" ${attrs({ id, class: userClass, label })}
    ${chart ? '[chart]="f.draw"' : ''}>
    <p>Visitors</p>
  </div>`;

const CONTAINER = 'flex aspect-video flex-col justify-center text-xs'.split(' ');
const PLOT =
  'flex min-h-0 flex-1 text-muted-foreground relative h-full [--vis-font-family:var(--font-sans)] [--vis-axis-tick-label-color:currentColor] [--vis-axis-tick-label-weight:400] [--vis-axis-label-color:currentColor] [--vis-axis-tick-color:var(--border)] [--vis-axis-grid-color:color-mix(in_oklab,var(--border)_50%,transparent)] [--vis-crosshair-line-stroke-color:var(--border)] [--vis-crosshair-circle-stroke-color:transparent] [--vis-plotline-color:var(--border)] [--vis-plotline-label-color:currentColor] [--vis-donut-segment-stroke-color:transparent] [--vis-donut-background-color:var(--muted)] [--vis-donut-central-label-text-color:var(--foreground)] [--vis-donut-central-sub-label-text-color:currentColor] [--vis-radial-bar-background-color:var(--muted)] [--vis-radial-bar-central-label-text-color:var(--foreground)] [--vis-radial-bar-central-sub-label-text-color:currentColor] [--vis-tooltip-background-color:transparent] [--vis-tooltip-border-color:transparent] [--vis-tooltip-box-shadow:none] [--vis-tooltip-padding:0] [--vis-tooltip-text-color:var(--foreground)]'.split(
    ' ',
  );

const containerParts = ({ config, id, userClass, label, chart }: ContainerInputs): PartContract[] => [
  {
    part: 'ChartContainer',
    selector: '[data-slot="chart"]',
    slot: 'chart',
    attributes: id ? { 'data-chart': 'chart-visitors' } : {},
    classes: userClass ? ['flex', 'flex-col', 'justify-center', 'aspect-square', 'text-sm'] : CONTAINER,
    absent: userClass ? ['aspect-video', 'text-xs'] : [],
  },
  {
    part: 'ChartStyle',
    selector: '[data-slot="chart"] > [data-slot="chart-style"]',
    slot: 'chart-style',
    attributes: { hidden: '' },
  },
  {
    part: 'ChartStyle',
    selector: '[data-slot="chart-style"] > style',
    count: VARIABLES[config] ? 1 : 0,
  },
  chart
    ? {
        part: 'ChartContainer',
        selector: '[data-slot="chart"] > [data-slot="chart-plot"]',
        slot: 'chart-plot',
        classes: PLOT,
        ...(label
          ? { role: 'img', name: label, attributes: { 'aria-hidden': null } }
          : { attributes: { role: 'img', 'aria-hidden': 'true', 'aria-label': null } }),
      }
    : { part: 'ChartContainer', selector: '[data-slot="chart-plot"]', count: 0 },
  {
    part: 'ChartContainer',
    selector: '[data-slot="chart-plot"] > div',
    count: chart ? 1 : 0,
    classes: ['absolute', 'inset-0', 'motion-reveal', '[--motion-reveal-distance:0px]'],
  },
];

// The contract of a part has no field for text, so the id and the style text are checked here. A
// throw is reported as a failure of the combination.
const containerPrepare = async (_: Mounted, { config, id }: ContainerInputs) => {
  const chartId = document.body.querySelector('[data-slot="chart"]')?.getAttribute('data-chart') ?? '';
  if (!(id ? chartId === 'chart-visitors' : /^chart-t0-\d+$/.test(chartId)))
    throw new Error(`data-chart is ${JSON.stringify(chartId)}`);
  const variables = VARIABLES[config];
  const expected = variables
    ? `[data-chart=${chartId}] { ${variables.light} } .dark [data-chart=${chartId}] { ${variables.dark} }`
    : '';
  expectText('the style text', text(document.body.querySelector('[data-slot="chart-style"]')), expected);
};

const containerCheck = { component: 'chart', axes: containerAxes, imports, template: containerTemplate, parts: containerParts, prepare: containerPrepare };

// ---- ChartTooltipContent -------------------------------------------------------------------

const tooltipAxes = {
  indicator: [undefined, ...allOf<ChartIndicator>()(['dot', 'line', 'dashed'])],
  hideLabel: [undefined, true],
  hideIndicator: [undefined, true],
  series: [1, 2],
  active: [undefined, false],
  userClass: [undefined, 'min-w-40 bg-muted'],
} as const;
type TooltipInputs = Combination<typeof tooltipAxes>;

const tooltipTemplate = ({ indicator, hideLabel, hideIndicator, series, active, userClass }: TooltipInputs) => `
  ${fixture}
  <div t0ChartContainer [config]="f.configs.color">
    <div t0ChartTooltipContent label="April" [payload]="f.series.slice(0, ${series})"
      ${attrs({ indicator, hideLabel, hideIndicator, active, class: userClass })}></div>
  </div>`;

const CONTENT = '[data-slot="chart-tooltip-content"]';
const TOOLTIP = 'grid min-w-32 items-start gap-1.5 rounded-lg border border-border/50 bg-background px-2.5 py-1.5 text-xs shadow-xl'.split(' ');
const ROW = 'flex w-full flex-wrap gap-2 [&>svg]:h-2.5 [&>svg]:w-2.5 [&>svg]:text-muted-foreground'.split(' ');
const INDICATOR: Record<ChartIndicator, readonly string[]> = {
  dot: ['bg-(--color-bg)', 'h-2.5', 'w-2.5'],
  line: ['bg-(--color-bg)', 'w-1'],
  dashed: ['w-0', 'border-[1.5px]', 'border-dashed', 'bg-transparent'],
};
const INDICATOR_ONLY = ['h-2.5', 'w-2.5', 'w-1', 'w-0', 'border-[1.5px]', 'border-dashed', 'bg-transparent', 'my-0.5'];

const tooltipParts = ({ indicator = 'dot', hideLabel, hideIndicator, series, active, userClass }: TooltipInputs): PartContract[] => {
  const shown = active !== false;
  // shadcn puts the label inside the row when one series has a line for its indicator.
  const nested = series === 1 && indicator !== 'dot';
  const indicatorClasses = [...INDICATOR[indicator], ...(nested && indicator === 'dashed' ? ['my-0.5'] : [])];
  const rows = Array.from({ length: series }, (_, index) => `${CONTENT} > .grid > div:nth-child(${index + 1})`);
  return [
    {
      part: 'ChartTooltipContent',
      selector: CONTENT,
      slot: 'chart-tooltip-content',
      attributes: { hidden: shown ? null : '' },
      classes: userClass ? [...TOOLTIP.filter((token) => token !== 'min-w-32' && token !== 'bg-background'), 'min-w-40', 'bg-muted'] : TOOLTIP,
      absent: userClass ? ['min-w-32', 'bg-background'] : [],
    },
    { part: 'ChartTooltipContent', selector: `${CONTENT} > .grid > div`, count: shown ? series : 0 },
    { part: 'ChartTooltipContent', selector: `${CONTENT} > .font-medium`, count: shown && !hideLabel && !nested ? 1 : 0 },
    { part: 'ChartTooltipContent', selector: `${CONTENT} > .grid .grid > .font-medium`, count: shown && !hideLabel && nested ? 1 : 0 },
    ...(shown ? rows : []).flatMap((row): PartContract[] => [
      {
        part: 'ChartTooltipContent',
        selector: row,
        classes: [...ROW, indicator === 'dot' ? 'items-center' : 'items-stretch'],
        absent: [indicator === 'dot' ? 'items-stretch' : 'items-center'],
      },
      hideIndicator
        ? { part: 'ChartTooltipContent', selector: `${row} > [data-slot="chart-tooltip-indicator"]`, count: 0 }
        : {
            part: 'ChartTooltipContent',
            selector: `${row} > [data-slot="chart-tooltip-indicator"]`,
            classes: ['shrink-0', 'rounded-[2px]', 'border-(--color-border)', ...indicatorClasses],
            absent: INDICATOR_ONLY.filter((token) => !indicatorClasses.includes(token)),
          },
      {
        part: 'ChartTooltipContent',
        selector: `${row} > .flex-1`,
        classes: ['flex', 'justify-between', 'leading-none', nested ? 'items-end' : 'items-center'],
        absent: [nested ? 'items-center' : 'items-end'],
      },
    ]),
  ];
};

const tooltipPrepare = async (_: Mounted, { hideLabel, series, active }: TooltipInputs) => {
  const label = hideLabel ? '' : 'April ';
  const rows = series === 1 ? 'Desktop 1,860' : 'Desktop 1,860 Mobile 80';
  // One series with a line puts the label first in the row, so both orders read the same.
  expectText('the tooltip text', text(document.body.querySelector(CONTENT)), active === false ? '' : label + rows);
};

const tooltipCheck = { component: 'chart', axes: tooltipAxes, imports, template: tooltipTemplate, parts: tooltipParts, prepare: tooltipPrepare };

// ---- ChartLegendContent --------------------------------------------------------------------

const legendAxes = {
  verticalAlign: [undefined, ...allOf<'top' | 'bottom'>()(['top', 'bottom'])],
  hideIcon: [undefined, true],
  nameKey: [undefined, 'browser'],
  series: [0, 2],
  userClass: [undefined, 'gap-2'],
} as const;
type LegendInputs = Combination<typeof legendAxes>;

const legendTemplate = ({ verticalAlign, hideIcon, nameKey, series, userClass }: LegendInputs) => `
  ${fixture}
  <div t0ChartContainer [config]="f.configs.icons">
    <div t0ChartLegendContent [payload]="f.series.slice(0, ${series})"
      ${attrs({ verticalAlign, hideIcon, nameKey, class: userClass })}></div>
  </div>`;

const LEGEND = '[data-slot="chart-legend-content"]';

const legendParts = ({ verticalAlign, hideIcon, nameKey, series, userClass }: LegendInputs): PartContract[] => {
  const top = verticalAlign === 'top';
  // Only the `desktop` entry of the config has an icon, and `nameKey` reads the entries without one.
  const icons = series && !hideIcon && !nameKey ? 1 : 0;
  return [
    {
      part: 'ChartLegendContent',
      selector: LEGEND,
      slot: 'chart-legend-content',
      attributes: { hidden: series ? null : '' },
      classes: ['flex', 'items-center', 'justify-center', userClass ?? 'gap-4', ...(top ? ['order-first', 'pb-3'] : ['pt-3'])],
      absent: [...(userClass ? ['gap-4'] : []), ...(top ? ['pt-3'] : ['order-first', 'pb-3'])],
    },
    { part: 'ChartLegendContent', selector: `${LEGEND} > div`, count: series },
    { part: 'ChartLegendContent', selector: `${LEGEND} > div > svg`, count: icons },
    { part: 'ChartLegendContent', selector: `${LEGEND} > div > [data-slot="chart-legend-indicator"]`, count: series - icons },
  ];
};

const legendPrepare = async (_: Mounted, { nameKey, series }: LegendInputs) => {
  const expected = series === 0 ? '' : nameKey ? 'Chrome Safari' : 'Desktop Mobile';
  expectText('the legend text', text(document.body.querySelector(LEGEND)), expected);
};

const legendCheck = { component: 'chart', axes: legendAxes, imports, template: legendTemplate, parts: legendParts, prepare: legendPrepare };

describe('Chart rules', { timeout: scaled(120_000) }, () => {
  it('K3: the container and its style hold their contract for every combination of inputs', async ({ task }) => {
    holds(task, await checkVariants(containerCheck));
  });

  it('K3: the tooltip content holds its contract for every combination of inputs', async ({ task }) => {
    holds(task, await checkVariants(tooltipCheck));
  });

  it('K3: the legend content holds its contract for every combination of inputs', async ({ task }) => {
    holds(task, await checkVariants(legendCheck));
  });

  it('catches a broken id binding: a ChartContainer that does not write data-chart', async ({ task }) => {
    const Broken = forkPart(ChartContainer, withHost('[attr.data-chart]', undefined));
    const result = await checkVariants({ ...containerCheck, imports: swap(imports, ChartContainer, Broken) });
    catches(task, result, /chart \[config=color, id=visitors, .*data-chart is ""/);
  });

  it('catches a broken config binding: a ChartContainer that gives its style no config', async ({ task }) => {
    const Broken = forkPart(
      ChartContainer,
      withTemplate((template) => template.replace('[config]="config()"', '[config]="{}"')),
    );
    const result = await checkVariants({ ...containerCheck, imports: swap(imports, ChartContainer, Broken) });
    catches(task, result, /chart \[config=theme, .*the style text is "", expected "\[data-chart=chart-visitors\] \{ --color-desktop: red;/);
  });

  it('catches a broken reveal: a ChartContainer whose drawing shows before it is in view', async ({ task }) => {
    const Broken = forkPart(
      ChartContainer,
      withTemplate((template) => template.replace('class="motion-reveal absolute', 'class="absolute')),
    );
    const result = await checkVariants({ ...containerCheck, imports: swap(imports, ChartContainer, Broken) });
    catches(task, result, /ChartContainer \[.*chart=true.*lacks the class motion-reveal/);
  });

  it('catches a broken style host: a ChartStyle that is not hidden', async ({ task }) => {
    const Broken = forkPart(ChartStyle, withHost('hidden', undefined));
    const Container = forkPart(ChartContainer, (config) => ({ ...config, imports: swap(config.imports ?? [], ChartStyle, Broken) }));
    const result = await checkVariants({ ...containerCheck, imports: swap(imports, ChartContainer, Container) });
    catches(task, result, /ChartStyle .*hidden is null, expected ""/);
  });

  it('catches a broken indicator: a ChartTooltipContent that draws a dot for every indicator', async ({ task }) => {
    const Broken = forkPart(
      ChartTooltipContent,
      withTemplate((template) => template.replace('[class]="indicatorClasses()"', 'class="shrink-0 rounded-[2px] border-(--color-border) bg-(--color-bg) h-2.5 w-2.5"')),
    );
    const result = await checkVariants({ ...tooltipCheck, imports: swap(imports, ChartTooltipContent, Broken) });
    catches(task, result, /ChartTooltipContent \[indicator=line, .*lacks the class w-1/);
  });

  it('catches a broken label: a ChartTooltipContent that ignores hideLabel', async ({ task }) => {
    const Broken = forkPart(
      ChartTooltipContent,
      withTemplate((template) => template.replace('@if (!nestLabel() && tooltipLabel(); as heading)', '@if (!nestLabel() && { text: label() }; as heading)')),
    );
    const result = await checkVariants({ ...tooltipCheck, imports: swap(imports, ChartTooltipContent, Broken) });
    catches(task, result, /chart \[indicator=unset, hideLabel=true, .*the tooltip text is "April Desktop 1,860"/);
  });

  it('catches a broken class binding: a ChartLegendContent that does not bind its classes to the host', async ({ task }) => {
    const Broken = forkPart(ChartLegendContent, withHost('[class]', undefined));
    const result = await checkVariants({ ...legendCheck, imports: swap(imports, ChartLegendContent, Broken) });
    catches(task, result, /ChartLegendContent \[verticalAlign=top, .*lacks the class order-first/);
  });
});
