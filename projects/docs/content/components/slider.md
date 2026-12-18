---
title: Slider
description: An input where the user selects a value from within a given range.
links:
  doc: https://ui-sdk.dev/docs/components/slider
  api: https://ui-sdk.dev/docs/components/slider#api-reference
---

::preview name="slider"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/slider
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

::source name="slider" title="components/ui/slider/slider.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { Slider } from '@/components/ui/slider/slider';
```

```angular-html
<div t0Slider aria-label="Volume" [defaultValue]="[33]" [max]="100" [step]="1"></div>
```

## Range

Use an array with two values for a range slider. Name the group with `aria-label` and each thumb with `thumbLabels`.

::preview name="slider-range"

## Multiple Thumbs

Use an array with multiple values for multiple thumbs.

::preview name="slider-multiple"

## Vertical

Use `orientation="vertical"` for a vertical slider.

::preview name="slider-vertical"

## Controlled

::preview name="slider-controlled"

## Disabled

Use the `disabled` input to disable the slider.

::preview name="slider-disabled"

## RTL

To enable RTL support in t0-ui, see the [RTL configuration guide](/docs/rtl).

::preview name="slider-rtl" direction="rtl"

## Tooltip

Write a template with `*t0SliderTooltip` in the slider to show the value over each thumb. The bubble shows on keyboard focus, during a drag and for a moment after one, and it follows the thumb. A pointer that only passes over shows nothing. At an end of a horizontal track it moves aside and stays over the track. `let value` is the number of the thumb, and `let index = index` says which thumb it is.

::preview name="slider-tooltip"

```angular-html
<div t0Slider aria-label="Opacity" [defaultValue]="60">
  <span *t0SliderTooltip="let value">{{ value }}%</span>
</div>
```

Screen readers skip the bubble, because the thumb says its value already. Set `format` on the slider to say the same text.

## Histogram

Put `t0SliderHistogram` in a horizontal slider to show how many of your items are at each place of the scale. Give it the numbers, and it counts them into bars. The bars between the thumbs are lit, and a press on a bar moves the nearest thumb there.

::preview name="slider-histogram"

```angular-html
<div t0Slider aria-label="Price" [thumbLabels]="['Lowest price', 'Highest price']" [defaultValue]="[60, 185]" [max]="300">
  <div t0SliderHistogram [values]="prices" [bins]="30"></div>
</div>
```

Screen readers skip the bars. If the number of results matters, write it as text too, as the demo does.

## Motion

A thumb is under the pointer during a drag, and grows a little. A press on the track glides the thumb to the pointer, which it then follows with no lag. A drag past an end stretches the thumb and the range a few pixels further, less the further it goes, and they spring back on release. A key that pushes a thumb against its end nudges it a little. The value stays where it is in each case, and at rest the thumb is always at its value.

::preview name="slider-ends"

A finger that goes up or down on a horizontal slider scrolls the page and leaves the value alone. One that goes sideways drags the thumb.

When a key, a form or your code changes the value, the thumb and the range glide to it. Set the time of that glide to 0 on a slider that you move many times per second, such as the position in a playing track:

```angular-html
<div t0Slider aria-label="Position" [value]="position()" class="[--slider-glide:0s]"></div>
```

Nothing glides, grows, stretches or nudges at motion level `none` or under reduced motion.

## API Reference

### Slider

The `t0Slider` component goes on a `div` element and draws its control, track, indicator and thumbs inside it, one thumb for each number in its value. Each thumb holds a visually hidden range input, which is what takes focus.

| Input                   | Type                                | Default        |
| ----------------------- | ----------------------------------- | -------------- |
| `value`                 | `number \| number[]`                | -              |
| `defaultValue`          | `number \| number[]`                | `min`          |
| `min`                   | `number`                            | `0`            |
| `max`                   | `number`                            | `100`          |
| `step`                  | `number`                            | `1`            |
| `largeStep`             | `number`                            | ten steps      |
| `minStepsBetweenThumbs` | `number`                            | `0`            |
| `orientation`           | `"horizontal" \| "vertical"`        | `"horizontal"` |
| `thumbAlignment`        | `"center" \| "edge"`                | `"center"`     |
| `disabled`              | `boolean`                           | `false`        |
| `readOnly`              | `boolean`                           | `false`        |
| `required`              | `boolean`                           | `false`        |
| `name`                  | `string`                            | -              |
| `form`                  | `string`                            | -              |
| `format`                | `NumberFormat`                      | -              |
| `locale`                | `string`                            | -              |
| `controller`            | `SliderController`                  | -              |
| `aria-label`            | `string`                            | -              |
| `thumbLabels`           | `string[]`                          | `[]`           |
| `class`                 | `ClassValue`                        | -              |

| Output                | Type                |
| --------------------- | ------------------- |
| `(valueChange)`       | `number \| number[]` |
| `(beforeValueChange)` | `SliderValueChange` |
| `(valueCommit)`       | `SliderValueCommit` |
| `(touch)`             | `void`              |

`format` takes `Intl.NumberFormat` options or a function of the value, and sets what screen readers announce for each thumb. The value stays a plain number.

With no `value` and no `defaultValue`, the slider has one thumb at `min`, where shadcn's draws two, one at `min` and one at `max`. Bind `[defaultValue]="[0, 100]"` for a range.

`aria-label` on a slider with one thumb names that thumb. On a slider with several thumbs it names the group, and `thumbLabels` names each thumb in order. Inside a `t0Field`, the `t0FieldLabel` names the slider, and a `t0Label` names it through `for` and the slider's `id`.

Bind `[(value)]` to control the slider. The value keeps its shape: a number stays a number and an array stays an array. `(beforeValueChange)` runs on every step of a drag or a key: `$event.reason` says why, and `$event.cancel()` keeps the current value. `(valueCommit)` runs once, when the interaction ends. `(touch)` fires when focus leaves the slider, so a Signal Forms `[formField]` marks its field touched. The slider also works with `[formControl]`.

### SliderTooltip

The `t0SliderTooltip` directive goes on an `ng-template`, or on an element with `*`, inside the slider. Its template gets:

| Name        | Type     | What it is                           |
| ----------- | -------- | ------------------------------------ |
| `$implicit` | `number` | The value of the thumb               |
| `index`     | `number` | Which thumb it is, from 0            |

### SliderHistogram

The `t0SliderHistogram` component goes on a `div` element inside a horizontal slider.

| Input    | Type         | Default |
| -------- | ------------ | ------- |
| `values` | `number[]`   | `[]`    |
| `bins`   | `number`     | `24`    |
| `class`  | `ClassValue` | -       |

The bars cover the scale from `min` to `max` of the slider. A value outside it is left out. The tallest bar fills the height, which is 4rem unless you set another with `class`.

See the [ui-sdk Slider](https://ui-sdk.dev/docs/components/slider#api-reference) documentation for the rest.
