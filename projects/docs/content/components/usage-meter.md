---
title: Usage Meter
description: A bar that shows how much of a fixed amount is used, and changes color near the limit.
links:
  doc: https://ui-sdk.dev/docs/components/meter
  api: https://ui-sdk.dev/docs/components/meter#api-reference
---

::preview name="usage-meter"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/usage-meter
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @ui-sdk/angular@0.1.0-beta.25 @ui-sdk/core@0.1.0-beta.25 clsx tailwind-merge
```

::step Copy and paste the following code into your project.

::source name="usage-meter" title="components/ui/usage-meter/usage-meter.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { Meter, MeterLabel, MeterValue } from '@/components/ui/usage-meter/usage-meter';
```

```angular-html
<div t0Meter [value]="62">
  <span t0MeterLabel>Workspace storage</span>
  <span t0MeterValue></span>
</div>
```

Use a meter for a reading in a known range, such as storage, seats or a battery. For a task on its way to the end, such as an upload, use [Progress](/docs/components/progress).

The bar moves to a new value when `value` changes. With reduced motion, or with the motion level at `none`, it changes at once.

## Composition

Use the following composition to build a usage meter:

```text
t0Meter
├── t0MeterLabel
├── t0MeterValue
└── t0MeterTrack
    └── t0MeterIndicator
```

`t0Meter` draws the track and the indicator itself, after the content you give it, so you write only the label and the value. Without a visible label, set `aria-label` on `t0Meter`.

## Levels

`low` and `high` split the range into three parts, and `optimum` says which part is the good one. The names and the rules are those of the HTML `<meter>` element. For an amount that should stay small, set `optimum` to `0`: the bar warns above `low`, and is critical above `high`.

::preview name="usage-meter-levels"

For an amount that should stay large, such as a charge, set `optimum` to the top of the range. The bar warns below `high`, and is critical below `low`.

::preview name="usage-meter-battery"

Without `optimum` the best value is halfway between `min` and `max`, and the part that holds it is the good one. With `[low]="75" [high]="90"` that is the lowest part. Without `low` and `high` every value is good.

## Status text

Some people do not see the color, and a screen reader does not read it. `level()` of `t0Meter` gives the level as `good`, `warning` or `critical`, so you can say it in words.

::preview name="usage-meter-status"

The level is also in the `data-level` attribute of `t0Meter` and of its indicator. The theme has no color for a warning, so `t0MeterIndicator` makes an amber from `--destructive`. If your theme has a warning color of its own, write it there.

## Format

Pass `Intl.NumberFormat` options to `format`, or a function that writes the text. A percent shows where the value sits between `min` and `max`. Every other format shows the value itself.

::preview name="usage-meter-format"

## API Reference

Each part is a directive that puts a ui-sdk meter part on an element you write. See the [ui-sdk](https://ui-sdk.dev/docs/components/meter#api-reference) documentation for more information.

### Meter

The `t0Meter` component goes on the element that holds the meter. It has the `meter` role, and draws a `t0MeterTrack` with a `t0MeterIndicator` after its content.

| Input           | Type                                                    | Default                |
| --------------- | ------------------------------------------------------- | ---------------------- |
| `value`         | `number`                                                | required               |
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

`low`, `high` and `optimum` are in the unit of `value`. `format` and `locale` set how the value is written, for `t0MeterValue` and for screen readers. `getValueLabel` sets only what screen readers hear, such as `18 of 25 seats, almost full`.

`#meter="t0Meter"` gives `meter.level()` and `meter.state()`, which holds the value and its percentage.

### MeterLabel

The `t0MeterLabel` directive goes on the element that names the meter.

| Input   | Type         | Default |
| ------- | ------------ | ------- |
| `class` | `ClassValue` | -       |

### MeterValue

The `t0MeterValue` directive goes on the element that shows the value. Left empty, it shows the formatted value. Content you put in it replaces that, and is hidden from screen readers, which hear the value of the meter.

| Input   | Type         | Default |
| ------- | ------------ | ------- |
| `class` | `ClassValue` | -       |

### MeterTrack

The `t0MeterTrack` directive goes on the element behind the bar. `t0Meter` already draws one. Write your own only inside a `uiMeter` element of ui-sdk, when you need classes on it.

| Input   | Type         | Default |
| ------- | ------------ | ------- |
| `class` | `ClassValue` | -       |

### MeterIndicator

The `t0MeterIndicator` directive goes on the element inside the track that is as wide as the value. A background you give it is drawn at every level.

| Input   | Type         | Default |
| ------- | ------------ | ------- |
| `class` | `ClassValue` | -       |

### meterLevel

`meterLevel({ value, min, max, low, high, optimum })` gives the level of a value by the same rules, for text outside the meter.
