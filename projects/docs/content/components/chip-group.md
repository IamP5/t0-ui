---
title: Chip Group
description: Filter chips that a person selects one or several of, each with room for a check.
---

::preview name="chip-group"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/chip-group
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

::source name="chip-group" title="components/ui/chip-group/chip-group.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { Chip, ChipGroup } from '@/components/ui/chip-group/chip-group';
```

```angular-html
<div t0ChipGroup multiple aria-label="Topics">
  <button t0Chip value="design"><svg lucideCheck data-show="selected" /> Design</button>
  <button t0Chip value="motion"><svg lucideCheck data-show="selected" /> Motion</button>
</div>
```

The value of the group is an array of the values of the selected chips, also without `multiple`. Set `defaultValue` to choose the chips selected at first, or bind `[(value)]` to own the state.

The group is one tab stop. The arrow keys move between the chips, and Space or Enter selects one. Each chip is a button that says whether it is pressed. Give the group an `aria-label`, or put it in a [Field](/docs/components/field) whose label names it.

For one choice in a form, use [Segmented Control](/docs/components/segmented-control) or [Radio Group](/docs/components/radio-group). For buttons that change the view, use [Toggle Group](/docs/components/toggle-group).

## Composition

Use the following composition to build a chip group:

```text
t0ChipGroup
├── t0Chip
└── t0Chip
```

An element in a chip with `data-show="selected"` is the mark of the selected chip. The chip opens to make room for it, and closes again when a press takes the selection back. With reduced motion, or with the motion level at `none`, the width changes at once. The mark must be a direct child of the chip. Without one, a selected chip shows in its color alone.

A chip that opens moves the chips after it, and can push one to the next row. Where the row must hold still, give each chip an icon for both states, as [Icons](#icons) shows. Do not center chips that open, because then every chip in the row moves.

## Single

Without `multiple`, a press selects one chip and takes the selection from the others. `[deselectable]="false"` keeps one selected once any is.

::preview name="chip-group-single"

## Icons

Add a second element with `data-show="idle"` to show an icon until the chip is selected. The two share one place, so the chip keeps its width and the row does not move.

::preview name="chip-group-icons"

## Filter

Bind `[(value)]` to a signal and filter the list with it.

::preview name="chip-group-filter"

## Disabled

`disabled` on the group stops every chip from being selected. A disabled chip stays in the arrow keys with `aria-disabled`.

::preview name="chip-group-disabled"

## Color

A selected chip has the fill of a secondary badge. To change it, write the border, the background, the text color, and the background under the mouse:

```angular-html
<button
  t0Chip
  value="brand"
  class="data-pressed:border-primary data-pressed:bg-primary data-pressed:text-primary-foreground data-pressed:hover:bg-primary"
>
  <svg lucideCheck data-show="selected" /> Primary fill
</button>
```

## API Reference

### ChipGroup

The `t0ChipGroup` directive goes on any element and wraps the ui-sdk toggle group.

| Input          | Type                         | Default        |
| -------------- | ---------------------------- | -------------- |
| `value`        | `string[]`                   | -              |
| `defaultValue` | `string[]`                   | `[]`           |
| `multiple`     | `boolean`                    | `false`        |
| `deselectable` | `boolean`                    | `true`         |
| `disabled`     | `boolean`                    | `false`        |
| `orientation`  | `"horizontal" \| "vertical"` | `"horizontal"` |
| `loop`         | `boolean`                    | `true`         |
| `controller`   | `ToggleGroupController`      | -              |
| `debug`        | `boolean`                    | `false`        |
| `class`        | `string`                     | -              |

| Output                | Type                          |
| --------------------- | ----------------------------- |
| `(valueChange)`       | `string[]`                    |
| `(beforeValueChange)` | `{ value, reason, cancel() }` |
| `(touch)`             | `void`                        |

`(beforeValueChange)` runs before a press changes the value, with a `cancel()` that keeps it as it is. `(touch)` emits when focus leaves the group.

`[formField]` binds the group to a field that holds a string array. The group submits no value with a native form.

### Chip

The `t0Chip` component goes on a `button` element and wraps the ui-sdk toggle.

| Input                   | Type                  | Default        |
| ----------------------- | --------------------- | -------------- |
| `value`                 | `string`              | a generated id |
| `disabled`              | `boolean`             | `false`        |
| `focusableWhenDisabled` | `boolean`             | `false`        |
| `pressed`               | `boolean \| "mixed"`  | -              |
| `defaultPressed`        | `boolean \| "mixed"`  | `false`        |
| `controller`            | `ToggleController`    | -              |
| `debug`                 | `boolean`             | `false`        |
| `class`                 | `string`              | -              |

`pressed`, `defaultPressed`, `focusableWhenDisabled`, `(pressedChange)` and `(beforePressedChange)` are for a chip on its own, without a group. Inside a group its value decides whether it is pressed, and a disabled chip always takes focus.

| Attribute              | On                                               |
| ---------------------- | ------------------------------------------------ |
| `data-show="selected"` | A direct child of the chip, shown while selected |
| `data-show="idle"`     | A direct child of the chip, shown until then     |
