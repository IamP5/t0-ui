---
title: Chart
description: Beautiful charts. Built using Unovis. Copy and paste into your apps.
---

:::callout class="mt-4"
**Unovis:** The `chart` component uses Unovis, not Recharts. If you're porting shadcn chart code, see [Coming from Recharts](#coming-from-recharts).
:::

::preview name="chart" style="new-york-v4" previewClass="theme-blue h-auto p-0 lg:min-h-[404px] *:*:w-full *:*:border-none *:*:shadow-none" hideCode

Introducing **Charts**. A collection of chart components that you can copy and paste into your apps.

Charts are designed to look great out of the box. They work well with the other components and are fully customizable to fit your project.

[Browse the Charts Library](/charts).

## Component

We use [Unovis](https://unovis.dev/) under the hood.

We designed the `chart` component with composition in mind. **You build your charts using Unovis components and only bring in custom parts, such as `ChartCrosshair`, when and where you need them**.

```ts showLineNumbers
import { GroupedBar } from '@unovis/ts/components/grouped-bar';
import { XYContainer } from '@unovis/ts/containers/xy-container';
import { ChartContainer, ChartCrosshair, type ChartFactory } from '@/components/ui/chart/chart';
@Component({
  imports: [ChartContainer],
  template: `<div t0ChartContainer [config]="chartConfig" [chart]="chart"></div>`,
})
export class MyChart {
  chart: ChartFactory = (element, { tooltipContent }) =>
    new XYContainer(element, {
      components: [new GroupedBar({ x: (_, index) => index, y: (row) => row.value })],
      crosshair: new ChartCrosshair({ template: (row) => tooltipContent({ payload: payload(row) }) }),
    }, data);
}
```

We do not wrap Unovis. This means you're not locked into an abstraction. When a new Unovis version is released, you can follow the official upgrade path to upgrade your charts.

**The components are yours**.

## Coming from Recharts

If you're porting shadcn chart code that uses Recharts:

- Bind a function that returns a Unovis `XYContainer` to `[chart]` on `t0ChartContainer`, in place of a Recharts chart.
- Use a `ChartCrosshair` whose `template` calls `tooltipContent` for a tooltip. Unovis hands it the row under the pointer.
- Put `t0ChartLegendContent` inside the container. There is no `ChartLegend` part.
- Keep a height, `min-h-*`, or `aspect-*` on `t0ChartContainer` so Unovis can measure it before it draws.

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/chart
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @unovis/ts@1.8.1 @lucide/angular clsx tailwind-merge
```

::step Install the required t0-ui dependencies:

```bash
npx shadcn@4.24.1 add @t0/in-view @t0/motion-policy
```

::step Copy and paste the following code into your project.

::source name="chart" title="components/ui/chart/chart.ts"

::step Update the import paths to match your project setup.

::step Add the following colors to your CSS file

The `@t0/theme` item already sets them.

```css title="src/styles.css" showLineNumbers
@layer base {
  :root {
    --chart-1: oklch(0.87 0 0);
    --chart-2: oklch(0.556 0 0);
    --chart-3: oklch(0.439 0 0);
    --chart-4: oklch(0.371 0 0);
    --chart-5: oklch(0.269 0 0);
  }

  .dark {
    --chart-1: oklch(0.87 0 0);
    --chart-2: oklch(0.556 0 0);
    --chart-3: oklch(0.439 0 0);
    --chart-4: oklch(0.371 0 0);
    --chart-5: oklch(0.269 0 0);
  }
}
```

:::

:::

:::

## Your First Chart

Let's build your first chart. We'll build a bar chart, add a grid, axis, tooltip and legend.

:::steps

::step Start by defining your data

The following data represents the number of desktop and mobile users for each month.

:::callout class="mt-4"
**Note:** Your data can be in any shape. You are not limited to the shape of the data below. Use the `x` and `y` accessors of a Unovis component to map your data to the chart.
:::

```ts title="components/example-chart.ts" showLineNumbers
interface Row {
  month: string;
  desktop: number;
  mobile: number;
}

const chartData: Row[] = [
  { month: 'January', desktop: 186, mobile: 80 },
  { month: 'February', desktop: 305, mobile: 200 },
  { month: 'March', desktop: 237, mobile: 120 },
  { month: 'April', desktop: 73, mobile: 190 },
  { month: 'May', desktop: 209, mobile: 130 },
  { month: 'June', desktop: 214, mobile: 140 },
];
```

::step Define your chart config

The chart config holds configuration for the chart. This is where you place human-readable strings, such as labels, icons and color tokens for theming.

```ts title="components/example-chart.ts" showLineNumbers
import { type ChartConfig } from '@/components/ui/chart/chart';

const chartConfig = {
  desktop: {
    label: 'Desktop',
    color: '#2563eb',
  },
  mobile: {
    label: 'Mobile',
    color: '#60a5fa',
  },
} satisfies ChartConfig;
```

::step Build your chart

You can now build your chart using Unovis components. Bind a function that draws it to `[chart]`. `t0ChartContainer` runs it once the element has a width, and destroys what it returns when the function changes. `chartBands` gives every bar an equal share of the width, and `chartTicks` ends the y scale on a round number above the data, as Recharts does. Import each Unovis piece from its own path, since the root `@unovis/ts` entry also loads map and graph code.

:::callout class="mt-4 bg-amber-50 border-amber-200 dark:bg-amber-950/50 dark:border-amber-950"
**Important:** Remember to give `t0ChartContainer` a size, such as `min-h-[200px] w-full`. Unovis takes the size of the element it draws in.
:::

::preview name="chart-example" previewClass="h-80"

:::

### Add a Grid

Let's add a grid to the chart.

:::steps

::step Import the `Axis` component.

```ts
import { Axis } from '@unovis/ts/components/axis';
```

::step Add a y `Axis` to your chart.

It draws a grid line at each tick and, with an empty `tickFormat`, no labels.

```ts showLineNumbers {13-21}
new XYContainer<Row>(
  element,
  {
    xDomain: bands.xDomain,
    yDomain: [0, yTicks.at(-1)],
    components: [
      new GroupedBar<Row>({
        x: (_, index) => index,
        y: [(row) => row.desktop, (row) => row.mobile],
        color: ['var(--color-desktop)', 'var(--color-mobile)'],
      }),
    ],
    yAxis: new Axis<Row>({
      type: 'y',
      domainLine: false,
      tickLine: false,
      tickPadding: 0,
      tickSize: 0,
      tickValues: yTicks,
      tickFormat: () => '',
    }),
  },
  chartData,
);
```

::preview name="chart-example-grid" previewClass="h-80"

:::

### Add an Axis

To add an x-axis to the chart, we'll use the `Axis` component again.

:::steps

::step Give the `Axis` the type `x`.

```ts
xAxis: new Axis<Row>({ type: 'x' }),
```

::step Add the x `Axis` to your chart.

```ts showLineNumbers {4-12}
new XYContainer<Row>(
  element,
  {
    xAxis: new Axis<Row>({
      type: 'x',
      gridLine: false,
      domainLine: false,
      tickLine: false,
      tickPadding: 10,
      numTicks: chartData.length,
      tickFormat: (index) => chartData[Number(index)]?.month.slice(0, 3) ?? '',
    }),
    yAxis: new Axis<Row>({ type: 'y', tickValues: yTicks, tickFormat: () => '' }),
  },
  chartData,
);
```

::preview name="chart-example-axis" previewClass="h-80"

:::

### Add Tooltip

So far we've only used components from Unovis. They look great out of the box thanks to some customization in the `chart` component.

To add a tooltip, we'll use the `ChartCrosshair` class and the `tooltipContent` function the container passes to your chart.

:::steps

::step Import `ChartCrosshair`.

```ts
import { ChartCrosshair, type ChartPayloadItem } from '@/components/ui/chart/chart';
```

::step Add the crosshair to your chart.

```ts showLineNumbers {1-8,12-15}
const payload = (row: Row): ChartPayloadItem[] =>
  (['desktop', 'mobile'] as const).map((key) => ({
    dataKey: key,
    name: key,
    value: row[key],
    color: 'var(--color-' + key + ')',
    payload: row,
  }));

const barChart: ChartFactory = (element, chart) =>
  new XYContainer<Row>(element, {
    crosshair: new ChartCrosshair<Row>({
      getCircles: () => [],
      template: (row) => chart.tooltipContent({ label: row.month, payload: payload(row) }),
    }),
  }, chartData);
```

::preview name="chart-example-tooltip" previewClass="h-80"

Hover to see the tooltips. Easy, right? One crosshair, and we've got a beautiful tooltip.

:::

### Add Legend

We'll do the same for the legend. We'll use the `t0ChartLegendContent` part from `chart`.

:::steps

::step Import `ChartLegendContent`.

```ts
import { ChartLegendContent } from '@/components/ui/chart/chart';
```

::step Add the legend inside the container.

```angular-html showLineNumbers {2}
<div t0ChartContainer [config]="chartConfig" [chart]="barChart" class="min-h-[200px] w-full">
  <div t0ChartLegendContent [payload]="legend"></div>
</div>
```

::preview name="chart-example-legend" previewClass="h-80"

:::

Done. You've built your first chart! What's next?

- [Themes and Colors](/docs/components/chart#theming)
- [Tooltip](/docs/components/chart#tooltip)
- [Legend](/docs/components/chart#legend)

## Chart Config

The chart config is where you define the labels, icons and colors for a chart.

It is intentionally decoupled from chart data.

This allows you to share config and color tokens between charts. It can also work independently for cases where your data or color tokens live remotely or in a different format.

```ts showLineNumbers
import { LucideMonitor } from '@lucide/angular';

import { type ChartConfig } from '@/components/ui/chart/chart';

const chartConfig = {
  desktop: {
    label: 'Desktop',
    icon: LucideMonitor,
    // A color like 'hsl(220, 98%, 61%)' or 'var(--color-name)'
    color: '#2563eb',
    // OR a theme object with 'light' and 'dark' keys
    theme: {
      light: '#2563eb',
      dark: '#dc2626',
    },
  },
} satisfies ChartConfig;
```

## Theming

Charts have built-in support for theming. You can use css variables (recommended) or color values in any color format, such as hex, hsl or oklch.

### CSS Variables

:::steps

::step Define your colors in your css file

```css title="src/styles.css" showLineNumbers
@layer base {
  :root {
    --chart-1: oklch(0.646 0.222 41.116);
    --chart-2: oklch(0.6 0.118 184.704);
  }

  .dark {
    --chart-1: oklch(0.488 0.243 264.376);
    --chart-2: oklch(0.696 0.17 162.48);
  }
}
```

::step Add the color to your `chartConfig`

```ts title="components/example-chart.ts" showLineNumbers
const chartConfig = {
  desktop: {
    label: 'Desktop',
    color: 'var(--chart-1)',
  },
  mobile: {
    label: 'Mobile',
    color: 'var(--chart-2)',
  },
} satisfies ChartConfig;
```

:::

### hex, hsl or oklch

You can also define your colors directly in the chart config. Use the color format you prefer.

```ts title="components/example-chart.ts" showLineNumbers
const chartConfig = {
  desktop: {
    label: 'Desktop',
    color: '#2563eb',
  },
  mobile: {
    label: 'Mobile',
    color: 'hsl(220, 98%, 61%)',
  },
  tablet: {
    label: 'Tablet',
    color: 'oklch(0.5 0.2 240)',
  },
  laptop: {
    label: 'Laptop',
    color: 'var(--chart-2)',
  },
} satisfies ChartConfig;
```

### Using Colors

`t0ChartContainer` sets a `--color-KEY` variable for every config entry with a color. To use the theme colors in your chart, reference them as `var(--color-KEY)`.

#### Components

```ts
new GroupedBar<Row>({ x, y: (row) => row.desktop, color: 'var(--color-desktop)' });
```

#### Chart Data

```ts title="components/example-chart.ts" showLineNumbers
const chartData = [
  { browser: 'chrome', visitors: 275, fill: 'var(--color-chrome)' },
  { browser: 'safari', visitors: 200, fill: 'var(--color-safari)' },
];

new Donut<Browser>({ value: (row) => row.visitors, color: (row) => row.fill });
```

#### Tailwind

```angular-html title="components/example-chart.ts"
<span class="text-(--color-desktop)">Desktop</span>
```

## Tooltip

A chart tooltip contains a label, name, indicator and value. You can use a combination of these to customize your tooltip.

::preview name="chart-tooltip" previewClass="h-auto md:h-72" hideCode

You can turn on/off any of these using the `hideLabel`, `hideIndicator` inputs and customize the indicator style using the `indicator` input.

Use `labelKey` and `nameKey` to use a custom key for the tooltip label and name.

Chart comes with the `ChartCrosshair` and `ChartTooltip` classes and the `t0ChartTooltipContent` part. A crosshair shows a tooltip on a chart with two axes. A `ChartTooltip` shows one on a pie or a radial chart, through its `triggers`. Set `[cursor]="false"` on `t0ChartContainer` to hide the crosshair line and keep its tooltip.

```ts title="components/example-chart.ts"
import { ChartCrosshair, ChartTooltip } from '@/components/ui/chart/chart';
```

```ts title="components/example-chart.ts"
crosshair: new ChartCrosshair<Row>({
  template: (row) => chart.tooltipContent({ label: row.month, payload: payload(row) }),
}),
```

### Props

`chart.tooltipContent` and `t0ChartTooltipContent` take the following inputs.

| Input            | Type                                          | Description                                                     |
| :--------------- | :-------------------------------------------- | :-------------------------------------------------------------- |
| `labelKey`       | `string`                                      | The config or data key to use for the label.                    |
| `nameKey`        | `string`                                      | The config or data key to use for the name.                     |
| `indicator`      | `"dot" \| "line" \| "dashed"`                 | The indicator style for the tooltip. Defaults to `"dot"`.       |
| `hideLabel`      | `boolean`                                     | Whether to hide the label.                                      |
| `hideIndicator`  | `boolean`                                     | Whether to hide the indicator.                                  |
| `label`          | `string \| number`                            | The label, such as the x value of the row under the pointer.    |
| `payload`        | `ChartPayloadItem[]`                          | One item per series, built from the row under the pointer.      |
| `labelFormatter` | `(value, payload) => string`                  | Formats the label.                                              |
| `formatter`      | `(value, name, item, index, payload) => string` | Replaces the content of each row.                             |
| `labelClass`     | `ClassValue`                                  | Classes for the label.                                          |
| `color`          | `string`                                      | One indicator color for every row.                              |

### Colors

Colors are automatically referenced from the chart config.

### Custom

To use a custom key for tooltip label and names, use the `labelKey` and `nameKey` inputs.

```ts showLineNumbers
const chartData = [
  { browser: 'chrome', visitors: 187, fill: 'var(--color-chrome)' },
  { browser: 'safari', visitors: 200, fill: 'var(--color-safari)' },
];

const chartConfig = {
  visitors: {
    label: 'Total Visitors',
  },
  chrome: {
    label: 'Chrome',
    color: 'var(--chart-1)',
  },
  safari: {
    label: 'Safari',
    color: 'var(--chart-2)',
  },
} satisfies ChartConfig;
```

```ts title="components/example-chart.ts"
chart.tooltipContent({
  labelKey: 'visitors',
  nameKey: 'browser',
  payload: [{ name: 'visitors', value: row.visitors, payload: row }],
});
```

This will use `Total Visitors` for label and `Chrome` and `Safari` for the tooltip names.

## Legend

You can use the `t0ChartLegendContent` part to add a legend to your chart.

```ts title="components/example-chart.ts"
import { ChartLegendContent } from '@/components/ui/chart/chart';
```

```angular-html title="components/example-chart.ts"
<div t0ChartLegendContent [payload]="legend"></div>
```

It sits below the drawing, or above it with `verticalAlign="top"`. `hideIcon` draws a color square in place of a config icon.

### Colors

Colors are automatically referenced from the chart config.

### Custom

To use a custom key for legend names, use the `nameKey` input.

```ts showLineNumbers
const chartData = [
  { browser: 'chrome', visitors: 187, fill: 'var(--color-chrome)' },
  { browser: 'safari', visitors: 200, fill: 'var(--color-safari)' },
];

const chartConfig = {
  chrome: {
    label: 'Chrome',
    color: 'var(--chart-1)',
  },
  safari: {
    label: 'Safari',
    color: 'var(--chart-2)',
  },
} satisfies ChartConfig;
```

```angular-html title="components/example-chart.ts"
<div t0ChartLegendContent nameKey="browser" [payload]="legend"></div>
```

This will use `Chrome` and `Safari` for the legend names.

## Accessibility

Unovis draws no keyboard layer and no text for a screen reader. Set `label` on `t0ChartContainer` to name the drawing as an image, and put the data inside the container as a table that only a screen reader reads. A table does not shrink below its content, so the hiding class goes on a wrapper around it.

Without `label`, the drawing is hidden from assistive technology.

```angular-html title="components/example-chart.ts"
<div t0ChartContainer [config]="chartConfig" [chart]="barChart" label="Desktop and mobile users per month, bar chart">
  <div class="sr-only">
    <table>
      <caption>Desktop and mobile users per month</caption>
      ...
    </table>
  </div>
</div>
```

## Motion

A chart plays the enter animation of Unovis when a reader first sees it. A chart that is on the screen at load plays it at once. One further down waits until it scrolls into view.

::preview name="chart-enter" previewClass="h-80"

The motion level of the page sets the length of every Unovis animation, also the one of the crosshair. With reduced motion, or with the motion level at `none`, the chart draws at once. A chart that is already drawn takes a new level for its tooltip and for its next change of data. Set `duration` on a Unovis component to change its length, or `duration: 0` on the Unovis container for a chart that only fades in.

```ts
new XYContainer<Row>(element, { duration: 0, components: [...] }, chartData);
```

This works for a function that returns a Unovis container. If yours returns an object of its own, read `motionOf(element)` from `@/lib/motion-policy`. The container calls the function again when a chart below the screen comes into view, so draw in it and do nothing else.

## RTL

To enable RTL support in t0-ui, see the [RTL configuration guide](/docs/rtl).

Reverse the rows to draw the first month on the right.

::preview name="chart-rtl" direction="rtl" previewClass="h-92"
