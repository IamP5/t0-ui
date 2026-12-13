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
npx shadcn@4.24.1 add @t0/form-touch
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

See the [ui-sdk Slider](https://ui-sdk.dev/docs/components/slider#api-reference) documentation for the rest.
