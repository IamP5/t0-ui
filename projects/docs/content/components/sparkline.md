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

## Motion

A sparkline below the screen draws itself from left to right when it scrolls into view. One that is on the screen when the page loads is drawn from the start, and so is every sparkline with reduced motion, at motion level `none`, on the server and in print. New data shows at once.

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
| `class`   | `string`                      | -                 |

For bars the default `min` is at most 0 and the default `max` at least 0. A value outside `min` and `max` is drawn at the edge, and a series of equal values in the middle. A value that is not a finite number, such as `NaN`, is left out and keeps its place.
