---
title: Segmented Control
description: A row of options where one is chosen, with an indicator that glides to the choice.
---

::preview name="segmented-control"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/segmented-control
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
npx shadcn@4.24.1 add @t0/form-touch @t0/motion-policy @t0/press
```

::step Copy and paste the following code into your project.

::source name="segmented-control" title="components/ui/segmented-control/segmented-control.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from '@/components/ui/segmented-control/segmented-control';
```

```angular-html
<div t0SegmentedControl defaultValue="list" aria-label="View">
  <span t0SegmentedControlIndicator></span>
  <button t0SegmentedControlItem value="list">List</button>
  <button t0SegmentedControlItem value="grid">Grid</button>
</div>
```

The value of the control is the `value` of the chosen item. Set `defaultValue` to choose the item chosen at first, or bind `[(value)]` to own the state. Without either, nothing is chosen and the value is `null`.

The control is a radio group. It is one tab stop, on the chosen item or the first enabled one. The arrow keys move to the next or previous item and choose it, and wrap at the ends. Give the control an `aria-label`, or put it in a [Field](/docs/components/field) whose label names it.

For panels that change with the choice, use [Tabs](/docs/components/tabs). For several options on at once, use [Toggle Group](/docs/components/toggle-group).

## Composition

Use the following composition to build a segmented control:

```text
t0SegmentedControl
├── t0SegmentedControlIndicator
├── t0SegmentedControlItem
└── t0SegmentedControlItem
```

The indicator draws the background of the chosen item. It stays still when the page first draws, and glides when the choice moves. With reduced motion, or with the motion level at `none`, it moves at once.

## Press and Drag

The indicator gets a little smaller while the chosen item is pressed, by a pointer or by Space. Press the chosen item and slide along the control: the indicator follows the item under the pointer, and the item under it is chosen when the pointer lets go, as on iOS. That is one change, with the reason `item-press`. Escape, or a pointer the browser takes to scroll the page, puts the indicator back and chooses nothing. A parent that keeps its value, or a `(beforeValueChange)` that calls `cancel()`, sends the indicator back too.

A press on another item is a click. A finger that moves up and down on the chosen item scrolls the page, and the drag works in right to left. A disabled or read-only control takes no drag.

## Overflow

A control longer than its place scrolls along its line, and fades the edge on each side that has more items. The chosen item stays in view: at first the control scrolls to it at once, and after that it scrolls smoothly, or at once with reduced motion. A finger on any item but the chosen one scrolls the control.

::preview name="segmented-control-overflow"

## Size

Use the `size` input to change the size of the control. The items read it from there.

::preview name="segmented-control-sizes"

## Icons

Put an icon before the text with `data-icon="inline-start"`, or after it with `data-icon="inline-end"`. Give an item that has only an icon an `aria-label`.

::preview name="segmented-control-icons"

## Disabled

Set `disabled` on the control or on one item. A disabled item cannot be focused or chosen, and the arrow keys skip it.

::preview name="segmented-control-disabled"

## Full Width

The control is as wide as its items. Add `class="w-full"` to fill the width of its container, and the items share it.

::preview name="segmented-control-full-width"

## API Reference

### SegmentedControl

The `t0SegmentedControl` directive goes on any element and wraps the ui-sdk segmented control.

| Input          | Type                          | Default        |
| -------------- | ----------------------------- | -------------- |
| `size`         | `"default" \| "sm" \| "lg"`   | `"default"`    |
| `value`        | `string \| null`              | -              |
| `defaultValue` | `string \| null`              | `null`         |
| `disabled`     | `boolean`                     | `false`        |
| `readOnly`     | `boolean`                     | `false`        |
| `required`     | `boolean`                     | `false`        |
| `name`         | `string`                      | -              |
| `form`         | `string`                      | -              |
| `orientation`  | `"horizontal" \| "vertical"`  | `"horizontal"` |
| `loop`         | `boolean`                     | `true`         |
| `controller`   | `SegmentedControlController`  | -              |
| `debug`        | `boolean`                     | `false`        |
| `class`        | `string`                      | -              |

`name` submits the value with a native form, and `form` names a form the control is not inside. `[loop]="false"` stops the arrow keys at the ends. With `readOnly` the arrow keys move focus and choose nothing.

| Output                | Type                          |
| --------------------- | ----------------------------- |
| `(valueChange)`       | `string \| null`              |
| `(beforeValueChange)` | `{ value, reason, cancel() }` |
| `(touch)`             | `void`                        |

`(beforeValueChange)` runs before a press or a key changes the value, with the value it would set, the reason, and a `cancel()` that keeps the value as it is. `(touch)` emits when focus leaves the control.

`[formField]` binds the control to a field that holds a string or `null`.

### SegmentedControlItem

The `t0SegmentedControlItem` directive goes on a `button` element inside a `t0SegmentedControl`.

| Input      | Type      | Default  |
| ---------- | --------- | -------- |
| `value`    | `string`  | required |
| `disabled` | `boolean` | `false`  |
| `class`    | `string`  | -        |

### SegmentedControlIndicator

The `t0SegmentedControlIndicator` directive goes on an empty `span` inside a `t0SegmentedControl`.

| Input         | Type      | Default |
| ------------- | --------- | ------- |
| `followHover` | `boolean` | `false` |
| `class`       | `string`  | -       |

With `followHover` the indicator follows the item under the pointer, and goes back to the chosen item when the pointer leaves the control.
