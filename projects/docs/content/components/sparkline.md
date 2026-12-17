---
title: Sparkline
description: A small line, area or bar strip that shows the shape of a series beside its number.
---

::preview name="sparkline"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/sparkline
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install clsx tailwind-merge
```

::step Install the required t0-ui dependencies:

```bash
npx shadcn@4.24.1 add @t0/in-view
```

::step Copy and paste the following code into your project.

::source name="sparkline" title="components/ui/sparkline/sparkline.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { Sparkline } from '@/components/ui/sparkline/sparkline';
```

```angular-html
<span t0Sparkline [data]="[4, 7, 5, 9, 12]"></span>
```

`data` holds the values from the oldest to the newest. The sparkline is 96 by 32 pixels. Set another size with a class, such as `h-10 w-40` or `w-full`, and the drawing stretches to it.

A sparkline shows a shape and no values, so write the number beside it. It has no axis, no tooltip and no chart library. For those, use [Chart](/docs/components/chart).

## Accessibility

A sparkline is hidden from screen readers, because the number beside it says what matters. Where it says something the text does not, set `label`. The sparkline is then an image with that name, such as "Revenue in the last 12 weeks, going up".

An `interactive` sparkline is a slider instead, in the tab order, with `label` as its name. It reads the point under the cursor, or the latest one, as its label from `labels` and its value in `format`, such as "Jun 12: $193.10".

## Motion

A sparkline below the screen draws itself from left to right when it scrolls into view. One that is on the screen when the page loads is drawn from the start, and so is every sparkline with reduced motion, at motion level `none`, on the server and in print. New data shows at once.

The cursor of an interactive sparkline glides from point to point, and turns from where it is when the pointer does. With reduced motion and at motion level `none` it moves at once.

## Interactive

Set `interactive` to read the values of a sparkline, as a stock app does. A cursor and a dot follow the pointer, the part after the cursor dims, and `activeIndex` says which point is under it, or `null` when nothing is. Read `activeValue` through `#spark="t0Sparkline"` for the number of a headline, which here rolls with [Animated Counter](/docs/components/animated-counter).

::preview name="sparkline-scrub"

```angular-html
<span t0AnimatedCounter [value]="spark.activeValue() ?? 0" [format]="usd"></span>
<span t0Sparkline #spark="t0Sparkline" interactive label="Closing price" [data]="prices" [labels]="days" [format]="usd" [(activeIndex)]="index"></span>
```

A mouse scrubs on hover and lets go when it leaves. A finger holds the cursor from where it goes down until it lifts, also off the line, and a finger that goes up or down scrolls the page. The arrow keys step one point, Page Up and Page Down a sixth of the line, Home and End go to the ends, and Escape lets go. Without `interactive` a sparkline is the picture it was.

## Variants

Use the `variant` input to draw a line, a line over an area, or bars. Bars start at zero, and a negative value goes below it. The box has room for five bars or more, so fewer values leave its end empty.

::preview name="sparkline-variants"

## Color

The sparkline takes the color of the text. Set another with a text color class, and write the number beside it, because a color alone does not say whether a change is good.

::preview name="sparkline-color"

## In a Table

Each sparkline fills its height with its own lowest and highest value. Set the same `min` and `max` on all of them to compare one row with another.

::preview name="sparkline-table"

## API Reference

### Sparkline

The `t0Sparkline` component goes on an empty `span` or `div`.

| Input     | Type                          | Default           |
| --------- | ----------------------------- | ----------------- |
| `data`    | `readonly number[]`           | required          |
| `variant` | `"line" \| "area" \| "bars"`  | `"line"`          |
| `min`     | `number`                      | The lowest value  |
| `max`     | `number`                      | The highest value |
| `label`   | `string`                      | -                 |
| `interactive` | `boolean`                 | `false`           |
| `activeIndex` | `number \| null`          | -                 |
| `labels`  | `readonly string[]`           | `[]`              |
| `format`  | `Intl.NumberFormatOptions`    | `{}`              |
| `locale`  | `string`                      | The app's locale  |
| `class`   | `string`                      | -                 |

| Output              | Type             |
| ------------------- | ---------------- |
| `activeIndexChange` | `number \| null` |

`activeValue()` is the value at the cursor, or the latest value while nothing is under it, and `null` without data. `labels` and `format` are what a screen reader says for each point.

For bars the default `min` is at most 0 and the default `max` at least 0. A value outside `min` and `max` is drawn at the edge, and a series of equal values in the middle. A value that is not a finite number, such as `NaN`, is left out and keeps its place.
