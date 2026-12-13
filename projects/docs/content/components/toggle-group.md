---
title: Toggle Group
description: A set of two-state buttons that can be toggled on or off.
---

::preview name="toggle-group"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/toggle-group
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
npx shadcn@4.24.1 add @t0/toggle @t0/form-touch @t0/highlight
```

::step Copy and paste the following code into your project.

::source name="toggle-group" title="components/ui/toggle-group/toggle-group.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group/toggle-group';
```

```angular-html
<div t0ToggleGroup aria-label="Options">
  <button t0ToggleGroupItem value="a">A</button>
  <button t0ToggleGroupItem value="b">B</button>
  <button t0ToggleGroupItem value="c">C</button>
</div>
```

The group's value is always an array of the values of the pressed toggles, even when only one may be pressed. Pressing a toggle unpresses the others unless the group has `multiple`. Set `defaultValue` to choose the toggles pressed at first, or bind `[(value)]` to own the state.

The group is one tab stop. The arrow keys move between its toggles and wrap from the last to the first. Give the group an `aria-label` and each toggle a `value`.

## Composition

Use the following composition to build a toggle group:

```text
t0ToggleGroup
├── t0ToggleGroupIndicator
├── t0ToggleGroupItem
└── t0ToggleGroupItem
```

The indicator is optional. See [Indicator](#indicator).

## Outline

Use `variant="outline"` for an outline style.

::preview name="toggle-group-outline"

## Size

Use the `size` input to change the size of the toggle group.

::preview name="toggle-group-sizes"

## Spacing

Use `spacing` to add spacing between toggle group items.

::preview name="toggle-group-spacing"

## Vertical

Use `orientation="vertical"` for vertical toggle groups. The up and down arrow keys then move between the toggles.

::preview name="toggle-group-vertical"

## Indicator

Add a `t0ToggleGroupIndicator` as the first child of a group that presses one toggle at a time. It draws the background of the pressed toggle, and glides when another one is pressed. With reduced motion, or with the motion level at `none`, it does not glide.

::preview name="toggle-group-indicator"

With `multiple` the indicator is off, and each pressed toggle draws its own background.

## Disabled

`disabled` on the group stops every toggle from being pressed. The toggles keep their tab stop with `aria-disabled`, so the group stays discoverable.

::preview name="toggle-group-disabled"

## Custom

A custom toggle group example. `[deselectable]="false"` keeps one weight pressed once any is.

::preview name="toggle-group-font-weight-selector" previewClass="*:*:data-[slot=field]:max-w-xs"

## RTL

To enable RTL support in t0-ui, see the [RTL configuration guide](/docs/rtl).

::preview name="toggle-group-rtl" direction="rtl"

## API Reference

### ToggleGroup

The `t0ToggleGroup` directive goes on any element and wraps the ui-sdk toggle group.

| Input          | Type                         | Default        |
| -------------- | ---------------------------- | -------------- |
| `variant`      | `"default" \| "outline"`     | -              |
| `size`         | `"default" \| "sm" \| "lg"`  | -              |
| `spacing`      | `number`                     | `2`            |
| `value`        | `string[]`                   | -              |
| `defaultValue` | `string[]`                   | `[]`           |
| `multiple`     | `boolean`                    | `false`        |
| `deselectable` | `boolean`                    | `true`         |
| `disabled`     | `boolean`                    | `false`        |
| `orientation`  | `"horizontal" \| "vertical"` | `"horizontal"` |
| `loop`         | `boolean`                    | `true`         |
| `class`        | `string`                     | -              |

`variant` and `size` reach every toggle of the group. `spacing` is the gap between the toggles in spacing units; `[spacing]="0"` joins them into one bar. `deselectable` lets a press unpress the only pressed toggle, and is ignored with `multiple`.

| Output                | Type                          |
| --------------------- | ----------------------------- |
| `(valueChange)`       | `string[]`                    |
| `(beforeValueChange)` | `{ value, reason, cancel() }` |
| `(touch)`             | `void`                        |

`(beforeValueChange)` runs before a press changes the value, with the value the press would set, the reason, and a `cancel()` that keeps the value as it is. `(touch)` emits when focus leaves the group.

`[formField]` binds the group to a field that holds a string array. The group submits no value with a native form.

### ToggleGroupItem

The `t0ToggleGroupItem` directive goes on a `button` element inside a `t0ToggleGroup`.

| Input                   | Type                        | Default        |
| ----------------------- | --------------------------- | -------------- |
| `value`                 | `string`                    | a generated id |
| `variant`               | `"default" \| "outline"`    | `"default"`    |
| `size`                  | `"default" \| "sm" \| "lg"` | `"default"`    |
| `disabled`              | `boolean`                   | `false`        |
| `focusableWhenDisabled` | `boolean`                   | `false`        |
| `class`                 | `string`                    | -              |

A toggle's own `variant` and `size` count only when the group sets none. Its `pressed` and `defaultPressed` do nothing inside a group: the group's value decides which toggles are pressed.

### ToggleGroupIndicator

The `t0ToggleGroupIndicator` directive goes on an empty `span`, the first child of a `t0ToggleGroup`. shadcn/ui has no such part.

| Input   | Type     | Default |
| ------- | -------- | ------- |
| `class` | `string` | -       |

It takes its place, its size and its corners from the pressed toggle, and its color from the style. To change the color of the pressed toggle, write two classes. The background goes on the indicator. The text color stays on each toggle, which also has to drop the background it has under the mouse:

```angular-html
<div t0ToggleGroup aria-label="Range" [defaultValue]="['week']">
  <span t0ToggleGroupIndicator class="bg-primary"></span>
  <button t0ToggleGroupItem value="day" class="data-pressed:text-primary-foreground data-pressed:hover:bg-transparent">Day</button>
  <button t0ToggleGroupItem value="week" class="data-pressed:text-primary-foreground data-pressed:hover:bg-transparent">Week</button>
</div>
```

## Changelog

### Default Spacing

Upstream changed the default `spacing` from `0` to `2` on 2026-05-17. The t0-ui toggle group has defaulted to `2` since its first version, so there is nothing to upgrade. Use `[spacing]="0"` for connected items.
