---
title: Gauge
description: A dial that shows where a value sits in a known range, with the value in the middle.
links:
  doc: https://ui-sdk.dev/docs/components/meter
  api: https://ui-sdk.dev/docs/components/meter#api-reference
---

::preview name="gauge" previewClass="h-auto sm:h-72"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/gauge
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @ui-sdk/angular@0.1.0-beta.25 @ui-sdk/core@0.1.0-beta.25 class-variance-authority clsx tailwind-merge
```

::step Install the required t0-ui dependencies:

```bash
npx shadcn@4.24.1 add @t0/usage-meter @t0/in-view
```

::step Copy and paste the following code into your project.

::source name="gauge" title="components/ui/gauge/gauge.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { Gauge, GaugeLabel, GaugeValue } from '@/components/ui/gauge/gauge';
```

```angular-html
<div t0Gauge [value]="64">
  <span t0GaugeValue></span>
  <span t0GaugeLabel>CPU load</span>
</div>
```

A gauge is a [Usage Meter](/docs/components/usage-meter) drawn as a dial. Use it for one reading that stands alone. To compare several readings, meters under each other are easier to read.

The line moves to a new value when `value` changes. A gauge further down the page is empty until it scrolls into view, and then the line sweeps up from zero. A gauge on the screen at load shows its value from the start. With reduced motion, or with the motion level at `none`, nothing sweeps.

## Composition

Use the following composition to build a gauge:

```text
t0Gauge
├── t0GaugeTrack
├── t0GaugeIndicator
├── t0GaugeValue
└── t0GaugeLabel
```

`t0Gauge` draws the track and the indicator itself, so you write only what goes in the middle. Without a visible label, set `aria-label` on `t0Gauge`.

## Shapes

`shape` is three quarters of a circle, half of one, or a whole one. The line runs clockwise in every shape, also in right to left.

::preview name="gauge-shapes" previewClass="h-auto sm:h-72"

## Sizes

Use the `size` input to change the width of the gauge and the text of `t0GaugeValue`. Another width, such as `class="w-72"`, scales the dial and leaves the text as it is.

The text in the middle wraps inside the dial. A label of about 18 characters stays on one line in the default size, and one of about 25 in `lg`. Keep the value to 4 characters in `sm`, 7 in the default size and 8 in `lg`.

::preview name="gauge-sizes" previewClass="h-auto sm:h-96"

## Levels

`low`, `high` and `optimum` set when the line changes color, by the same rules as in [Usage Meter](/docs/components/usage-meter#levels).

::preview name="gauge-levels" previewClass="h-auto sm:h-72"

Say the level in words too, since some people do not see the color. `#gauge="t0Gauge"` gives `gauge.level()`, which is `good`, `warning` or `critical`.

## Counting

Put a `t0CountUp` of `@/lib/text` in the value to count with the line. Bind its `start` to `!gauge.pending()`. It then counts from zero when the line sweeps from zero, and from the old value when `value` changes.

::preview name="gauge-count"

## API Reference

`t0Gauge`, `t0GaugeValue` and `t0GaugeLabel` each put a ui-sdk meter part on an element you write. See the [ui-sdk](https://ui-sdk.dev/docs/components/meter#api-reference) documentation for more information.

### Gauge

The `t0Gauge` component goes on the element that holds the gauge. It has the `meter` role.

| Input           | Type                                                    | Default                |
| --------------- | ------------------------------------------------------- | ---------------------- |
| `value`         | `number`                                                | required               |
| `shape`         | `"arc" \| "half" \| "ring"`                             | `"arc"`                |
| `size`          | `"default" \| "sm" \| "lg"`                             | `"default"`            |
| `min`           | `number`                                                | `0`                    |
| `max`           | `number`                                                | `100`                  |
| `low`           | `number`                                                | `min`                  |
| `high`          | `number`                                                | `max`                  |
| `optimum`       | `number`                                                | halfway                |
| `format`        | `Intl.NumberFormatOptions \| (value: number) => string` | `{ style: "percent" }` |
| `locale`        | `string`                                                | the page's `lang`      |
| `getValueLabel` | `(value: number, details) => string`                    | -                      |
| `debug`         | `boolean`                                               | `false`                |
| `class`         | `ClassValue`                                            | -                      |

`low`, `high` and `optimum` are in the unit of `value`. `getValueLabel` sets only what screen readers hear.

`#gauge="t0Gauge"` gives `gauge.level()`, `gauge.state()`, which holds the value and its percentage, and `gauge.pending()`, which is true while the line is empty because the gauge is still below the screen.

### GaugeValue

The `t0GaugeValue` directive goes on the element that shows the value. Left empty, it shows the formatted value. Content you put in it replaces that, and is hidden from screen readers, which hear the value of the gauge.

| Input   | Type         | Default |
| ------- | ------------ | ------- |
| `class` | `ClassValue` | -       |

### GaugeLabel

The `t0GaugeLabel` directive goes on the element that names the gauge.

| Input   | Type         | Default |
| ------- | ------------ | ------- |
| `class` | `ClassValue` | -       |

### GaugeTrack and GaugeIndicator

`t0Gauge` draws both. `GaugeTrack` is the whole line and `GaugeIndicator` the part up to the value. To change the color of one gauge, write it on the gauge: `class="[&_[data-slot=gauge-indicator]]:stroke-chart-2"`.
