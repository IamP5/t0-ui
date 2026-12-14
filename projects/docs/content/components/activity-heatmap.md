---
title: Activity Heatmap
description: A calendar grid that shows how busy each day was, in five shades of one color.
---

::preview name="activity-heatmap" previewClass="h-auto sm:h-72"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/activity-heatmap
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @ui-sdk/angular@0.1.0-beta.25 @ui-sdk/core@0.1.0-beta.25 clsx tailwind-merge
```

::step Install the required t0-ui dependencies:

```bash
npx shadcn@4.24.1 add @t0/in-view @t0/tooltip
```

::step Copy and paste the following code into your project.

::source name="activity-heatmap" title="components/ui/activity-heatmap/activity-heatmap.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { ActivityHeatmap } from '@/components/ui/activity-heatmap/activity-heatmap';
```

```angular-html
<div
  t0ActivityHeatmap
  label="Contributions in May"
  [data]="{ '2026-05-04': 3, '2026-05-05': 8 }"
></div>
```

`data` holds the count of each day by its date, written as year, month and day. A day that is not in it has 0. Count the days in one time zone, the one your users expect, before you send them to the page.

Each column is a week. The grid goes from the first date in `data` to the last one. Set `from` and `to` to choose the days, for example to draw an empty year while the data loads.

Where the weeks do not fit, the grid scrolls beside the weekdays and shows the last ones first. When `data` grows while the page is open, the weeks and the focus of a reader who has moved stay where they are. A heatmap further down the page is empty until it scrolls into view, and then its weeks appear one after the other. With reduced motion, or with the motion level at `none`, all days are there from the start.

## A year

::preview name="activity-heatmap-year" previewClass="h-auto sm:h-80"

## Levels and labels

A day has one of five levels. Level 0 is no activity, and the others are the quarters of the highest count among the days on show. One day with a very high count makes all the others look quiet. Set `thresholds` to the counts where levels 1 to 4 start, and the levels stay the same for any data.

`getDayLabel` returns the text of a day, which the tooltip shows and a screen reader reads. Set it when a bare number does not say enough, and when your app is not in English: the months and the weekdays follow the language, and the "on" of "3 on May 4, 2026" does not. `legend` holds the two words at its ends, or `false` for no legend.

::preview name="activity-heatmap-labels" previewClass="h-auto sm:h-72"

## Colors and size

`--heatmap-color` is the color of the busiest days. The other levels are the same color with less opacity. It is `--primary` by default. Set it with a class, such as `class="[--heatmap-color:var(--color-emerald-600)] dark:[--heatmap-color:var(--color-emerald-400)]"`. Choose a color that stands out from the background in light and in dark, since the lowest level has a quarter of it. The chart colors of many themes are too close to a dark background for that.

`--cell-size` is the width and the height of a day: `class="[--cell-size:--spacing(5)]"`.

::preview name="activity-heatmap-colors" previewClass="h-auto sm:h-72"

## Accessibility

The heatmap is a table with the `grid` role, and `label` is its name. Each row is a weekday and each day is a cell with its own text, so no one has to tell the shades apart.

The grid is one tab stop, and starts at the last day. The tooltip shows the text of the day with the focus or under the mouse. On a touch screen a tap shows it, and a tap elsewhere closes it.

| Key                        | Description                                     |
| -------------------------- | ----------------------------------------------- |
| `ArrowLeft` `ArrowRight`   | Goes to the same day a week away.               |
| `ArrowUp` `ArrowDown`      | Goes to the day before or after it in the week. |
| `Home` `End`               | Goes to the same day of the first or last week. |
| `PageUp` `PageDown`        | Goes to the first or the last day of the week.  |
| `Ctrl + Home`              | Goes to the first day of the top row.           |
| `Ctrl + End`               | Goes to the last day of the bottom row.         |
| `Escape`                   | Closes the tooltip.                             |

From right to left, the weeks and the left and right arrow keys run the other way.

## API Reference

### ActivityHeatmap

The `t0ActivityHeatmap` component goes on an empty `div`. It draws the months, the weekdays, the days, the legend and the tooltip.

| Input          | Type                                    | Default                           |
| -------------- | --------------------------------------- | --------------------------------- |
| `data`         | `Record<string, number>`                | required                          |
| `label`        | `string`                                | required                          |
| `from`         | `string`                                | the first date in `data`          |
| `to`           | `string`                                | the last date in `data`           |
| `thresholds`   | `[number, number, number, number]`      | quarters of the highest count     |
| `getDayLabel`  | `(day: ActivityDay) => string`          | `"3 on May 4, 2026"`              |
| `legend`       | `[less: string, more: string] \| false` | `["Less", "More"]`                |
| `weekStartsOn` | `number`, `0` for Sunday                | the first day in the language     |
| `locale`       | `string`                                | the `LOCALE_ID` of the app        |
| `class`        | `ClassValue`                            | -                                 |

`ActivityDay` holds the `date`, the `count` and the `level` from 0 to 4.

`#heatmap="t0ActivityHeatmap"` gives `heatmap.focusDay('2026-05-04')`, which moves focus to a day.
