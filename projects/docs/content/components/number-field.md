---
title: Number Field
description: A field for a number, with buttons, keys and a drag that step it, in the format of a currency, a percent or a unit.
---

::preview name="number-field"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/number-field
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @lucide/angular @ui-sdk/angular@0.1.0-beta.25 @ui-sdk/core@0.1.0-beta.25 clsx tailwind-merge
```

::step Install the required t0-ui dependencies:

```bash
npx shadcn@4.24.1 add @t0/button @t0/input @t0/input-group @t0/form-touch @t0/pointer-lock
```

::step Copy and paste the following code into your project.

::source name="number-field" title="components/ui/number-field/number-field.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import {
  NumberInput,
  NumberInputControl,
  NumberInputDecrement,
  NumberInputGroup,
  NumberInputIncrement,
} from '@/components/ui/number-field/number-field';
```

```angular-html
<div t0NumberInput [defaultValue]="1" [min]="0">
  <div t0NumberInputGroup>
    <button t0NumberInputDecrement></button>
    <input t0NumberInputControl aria-label="Quantity" />
    <button t0NumberInputIncrement></button>
  </div>
</div>
```

The value is a number, or `null` while the field is empty. Set `defaultValue` for the number it starts with, or bind `[(value)]` to own the state. Put the field in a [Field](/docs/components/field) whose label names it, or give the control an `aria-label`.

The arrow keys move the value by one `step`. Page Up, Page Down and Shift with an arrow key move it by `largeStep`, which is ten steps unless you set it. Alt with an arrow key moves it by `smallStep`, a tenth of a step. Home and End go to `min` and `max`.

You can type any number in the format of the field. Enter, or leaving the field, brings it between `min` and `max`, puts it on a step and formats it.

## Composition

Use the following composition to build a number field:

```text
t0NumberInput
├── t0NumberInputScrubArea
│   └── t0NumberInputScrubAreaCursor
└── t0NumberInputGroup
    ├── t0NumberInputDecrement
    ├── t0NumberInputControl
    └── t0NumberInputIncrement
```

The scrub area and the two buttons are optional. Hold a button to keep stepping. A button is disabled while the value is at its bound.

The buttons draw a minus and a plus and have the names `Decrease` and `Increase`. Put your own icon or text inside a button to replace the icon, and set `aria-label` on it to change its name.

## Currency

Pass `Intl.NumberFormat` options to `format`. The field shows and reads that format, and the value stays a plain number. The currency symbol comes from the format, so write none yourself.

Keep the options in a field of your class, so the object stays the same between renders.

::preview name="number-field-currency"

## Formats

A percent is a fraction: `0.15` shows as 15%. A unit is any unit that `Intl.NumberFormat` knows.

Without `locale`, the field follows the `lang` of the page.

::preview name="number-field-formats"

## Buttons at the End

The parts stand in the order you write them. The number is centered between two buttons, and at the start of the field when the buttons come after it. An addon or a text of [Input Group](/docs/components/input-group) fits in the group too.

::preview name="number-field-buttons-end"

## Scrub Area

Drag a `t0NumberInputScrubArea` sideways to change the value. Put it around the label, or around a letter or an icon in the group. Shift makes the steps larger and Alt makes them smaller.

The browser hides the mouse cursor during a drag where it can, so the drag goes on past the edge of the screen. `t0NumberInputScrubAreaCursor` draws an arrow in its place.

The arrow keys of the control do the same steps. Hide a letter that only repeats the name of the control with `aria-hidden="true"`.

::preview name="number-field-scrub"

## Disabled and Read-Only

A `disabled` field takes no focus and is not submitted with its form. A `readOnly` field takes focus and is submitted, and nothing changes its value.

::preview name="number-field-disabled"

## API Reference

### NumberInput

The `t0NumberInput` directive goes on any element and wraps the ui-sdk number input.

| Input          | Type                       | Default           |
| -------------- | -------------------------- | ----------------- |
| `value`        | `number \| null`           | -                 |
| `defaultValue` | `number \| null`           | `null`            |
| `min`          | `number`                   | -                 |
| `max`          | `number`                   | -                 |
| `step`         | `number`                   | `1`               |
| `largeStep`    | `number`                   | ten steps         |
| `smallStep`    | `number`                   | a tenth of a step |
| `format`       | `Intl.NumberFormatOptions` | -                 |
| `locale`       | `string`                   | `lang` of the page |
| `wheel`        | `boolean`                  | `false`           |
| `disabled`     | `boolean`                  | `false`           |
| `readOnly`     | `boolean`                  | `false`           |
| `required`     | `boolean`                  | `false`           |
| `name`         | `string`                   | -                 |
| `form`         | `string`                   | -                 |
| `controller`   | `NumberInputController`    | -                 |
| `debug`        | `boolean`                  | `false`           |
| `class`        | `string`                   | -                 |

In a percent format `step` defaults to the smallest percent the format shows. `wheel` lets the mouse wheel step the value while the control has focus. `name` submits the plain number with a native form, never the formatted text. `controller` takes a `createNumberInputController()` of `@ui-sdk/angular/number-input`, whose `increment()`, `decrement()`, `setValue()` and `focus()` work from anywhere.

| Output                | Type                          |
| --------------------- | ----------------------------- |
| `(valueChange)`       | `number \| null`              |
| `(beforeValueChange)` | `{ value, reason, cancel() }` |
| `(valueCommit)`       | `{ value, reason }`           |
| `(touch)`             | `void`                        |

`(valueChange)` runs on every step and on every key that leaves a valid number. `(valueCommit)` runs once when the typing, the press or the drag ends, so save there. `cancel()` in `(beforeValueChange)` keeps the value as it is. `(touch)` emits when focus leaves the field.

`[formField]` binds the field to a Signal Forms field that holds a number or `null`. Put the bounds in the form then, with `min()` and `max()` of `@angular/forms/signals`. Angular does not compile `[min]`, `[max]`, `[required]` or `[disabled]` next to `[formField]`. The state of `readonly()` does not reach the field by itself, so write `[readOnly]="order.guests().readonly()"` beside `[formField]`.

### NumberInputGroup

The `t0NumberInputGroup` directive goes on the element that is the box of the field. It takes `class`.

### NumberInputControl

The `t0NumberInputControl` directive goes on an `input` element. It takes `class`.

### NumberInputDecrement and NumberInputIncrement

The `t0NumberInputDecrement` and `t0NumberInputIncrement` components go on a `button` element. They are not in the tab order, because the arrow keys of the control do the same.

| Input      | Type      | Default |
| ---------- | --------- | ------- |
| `disabled` | `boolean` | `false` |
| `class`    | `string`  | -       |

### NumberInputScrubArea

The `t0NumberInputScrubArea` directive goes on any element, inside the number input or outside it with a `controller`.

| Input           | Type                         | Default        |
| --------------- | ---------------------------- | -------------- |
| `orientation`   | `"horizontal" \| "vertical"` | `"horizontal"` |
| `pixelsPerStep` | `number`                     | `2`            |
| `controller`    | `NumberInputController`      | -              |
| `class`         | `string`                     | -              |

Right and up raise the value. `pixelsPerStep` is how far the pointer moves for one step.

### NumberInputScrubAreaCursor

The `t0NumberInputScrubAreaCursor` component goes on an empty `span` inside a scrub area. Put your own icon in it to replace the arrow. It takes `class`.
