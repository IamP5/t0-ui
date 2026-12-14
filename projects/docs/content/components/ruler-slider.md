---
title: Ruler Slider
description: A slider for an exact number, set by scrolling a ruler under a fixed mark.
---

::preview name="ruler-slider"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/ruler-slider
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
npx shadcn@4.24.1 add @t0/form-touch @t0/motion-policy @t0/spring
```

::step Copy and paste the following code into your project.

::source name="ruler-slider" title="components/ui/ruler-slider/ruler-slider.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { SliderValue } from '@ui-sdk/angular/slider';
import {
  RulerSlider,
  RulerSliderIndicator,
  RulerSliderTrack,
} from '@/components/ui/ruler-slider/ruler-slider';
```

```angular-html
<div t0RulerSlider [defaultValue]="72.5" [min]="40" [max]="120" [step]="0.5">
  <output uiSliderValue></output>
  <div t0RulerSliderTrack>
    <div t0RulerSliderIndicator aria-label="Weight in kilograms"></div>
  </div>
</div>
```

The number under the mark is the value. Scroll the ruler with a finger or a trackpad, drag it with the mouse, or press a tick to bring it under the mark. A flick goes on and stops on a tick.

Use it when the exact number matters and the range is too long for a [Slider](/docs/components/slider), such as a weight or a time of day. A slider shows the whole range at once, and a ruler shows the part around the value.

Focus is on the mark. The arrow keys move one step, Page Up and Page Down ten steps, or `largeStep`, and Home and End go to the ends. Give the mark an `aria-label`, or put the ruler in a [Field](/docs/components/field) whose label names it.

The ruler does not write the value. Show it with `uiSliderValue` of ui-sdk, which formats it as screen readers say it, or read it from `[(value)]`.

## Composition

Use the following composition to build a ruler slider:

```text
t0RulerSlider
├── uiSliderValue
└── t0RulerSliderTrack
    └── t0RulerSliderIndicator
```

## Ticks

One tick is one `step`. Set the distance between two ticks with `spacing`, in pixels, and how many ticks there are from one number to the next with `majorEvery`. A wide distance is easier to set, and a small one shows more of the range. The numbers are the multiples of `majorEvery` steps, so a ruler from 1 to 90 reads 5, 10, 15.

::preview name="ruler-slider-ticks" previewClass="h-80"

Set `largeStep` to the distance between two numbers, so Page Up and Page Down go from one to the next.

## Labels

Pass a function to `tickLabel` to write the numbers on the ruler in another way. It gets the value of the tick. Give `format` the same function, so the value reads the same to everyone.

::preview name="ruler-slider-labels"

```angular-html
<div t0RulerSlider [defaultValue]="570" [max]="1440" [step]="5" [format]="time">
  <div t0RulerSliderTrack [majorEvery]="12" [tickLabel]="time">
    <div t0RulerSliderIndicator aria-label="Start of the meeting"></div>
  </div>
</div>
```

```ts
readonly time = (minutes: number) =>
  [Math.floor(minutes / 60), minutes % 60].map((part) => String(part).padStart(2, '0')).join(':');
```

## Controlled

Bind `[(value)]` to read the value and to set it. The ruler glides to a value your app sets.

::preview name="ruler-slider-controlled"

```ts
readonly value = signal<number | number[]>(25);
```

## Colors

The ruler has no background of its own, and fades at both sides. So it goes on any surface. Color the mark with a class such as `bg-destructive`, or give the track a background.

::preview name="ruler-slider-colors" previewClass="h-80"

## Disabled

Set `disabled` to keep the ruler where it is. With `readOnly` the mark takes focus and the ruler does not move.

::preview name="ruler-slider-disabled"

## Motion

The ruler is under the finger and the mouse with no delay. It glides to a key, a press or a value your app sets. The mark grows a little while a person drags, scrolls or flicks the ruler.

With reduced motion, or with the motion level at `none`, the ruler goes to its place at once and a flick with the mouse stops where you let go. A scroll with a finger or a trackpad is the browser's own, and goes on as it does on the rest of the page.

## API Reference

### RulerSlider

The `t0RulerSlider` directive goes on a `div` and wraps the ui-sdk slider. A ruler has one mark, so it has one number.

| Input          | Type                                        | Default |
| -------------- | ------------------------------------------- | ------- |
| `value`        | `number \| number[]`                        | -       |
| `defaultValue` | `number \| number[]`                        | `min`   |
| `min`          | `number`                                    | `0`     |
| `max`          | `number`                                    | `100`   |
| `step`         | `number`                                    | `1`     |
| `largeStep`    | `number`                                    | ten steps |
| `format`       | `NumberFormatOptions \| (value) => string`  | -       |
| `locale`       | `string`                                    | the language of the page |
| `disabled`     | `boolean`                                   | `false` |
| `readOnly`     | `boolean`                                   | `false` |
| `required`     | `boolean`                                   | `false` |
| `name`         | `string`                                    | -       |
| `form`         | `string`                                    | -       |
| `class`        | `string`                                    | -       |

Pass one number. Of an array, only the first one counts. `format` says how screen readers and `uiSliderValue` write the value. `name` submits it with a native form.

| Output                | Type                 |
| --------------------- | -------------------- |
| `(valueChange)`       | `number \| number[]` |
| `(beforeValueChange)` | `SliderValueChange`  |
| `(valueCommit)`       | `SliderValueCommit`  |
| `(touch)`             | `void`               |

`(valueChange)` runs for each tick that passes the mark. `(valueCommit)` runs once, when the ruler comes to rest or a key comes up, so save the value there. `(beforeValueChange)` runs before each change, and `$event.cancel()` keeps the current value. Its `reason` is `drag` for a scroll too, and `track-press` for a press on a tick. Bind `[formField]` or `[formControl]` to use the ruler in a form.

The ruler is horizontal with one mark, so `orientation`, `thumbAlignment` and `minStepsBetweenThumbs` of ui-sdk are there and have no use. In a right-to-left page it runs from the right. See the [ui-sdk Slider](https://ui-sdk.dev/docs/components/slider#api-reference) documentation for the rest.

### RulerSliderTrack

The `t0RulerSliderTrack` component goes on a `div` around the mark. It draws the ticks and the numbers. Screen readers skip them, because the mark says the value.

| Input        | Type                        | Default          |
| ------------ | --------------------------- | ---------------- |
| `spacing`    | `number`                    | `10`             |
| `majorEvery` | `number`                    | `10`             |
| `tickLabel`  | `(value: number) => string` | the plain number |
| `class`      | `string`                    | -                |

The ticks are one background image, so a long range costs nothing. Each number is an element, so raise `majorEvery` where there would be more than some hundred of them.

The track has the attribute `data-scrolling` while the ruler moves, and `data-dragging` while a person moves it.

### RulerSliderIndicator

The `t0RulerSliderIndicator` component goes on an empty `div` in the track. It is the mark, and holds the range input that takes focus.

| Input              | Type     | Default |
| ------------------ | -------- | ------- |
| `aria-label`       | `string` | -       |
| `aria-labelledby`  | `string` | -       |
| `aria-describedby` | `string` | -       |
| `class`            | `string` | -       |
