---
title: Select
description: Displays a list of options for the user to pick from—triggered by a button.
links:
  doc: https://ui-sdk.dev/docs/components/select
  api: https://ui-sdk.dev/docs/components/select#api-reference
---

::preview name="select"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/select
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
npx shadcn@4.24.1 add @t0/form-touch @t0/highlight @t0/popup
```

::step Copy and paste the following code into your project.

::source name="select" title="components/ui/select/select.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select/select';
```

```angular-html
<ng-container t0Select placeholder="Theme">
  <button t0SelectTrigger aria-label="Theme" class="w-[180px]">
    <span t0SelectValue></span>
  </button>
  <div t0SelectContent>
    <div t0SelectGroup>
      @for (item of items; track item.value) {
        <div t0SelectItem [value]="item.value">{{ item.label }}</div>
      }
    </div>
  </div>
</ng-container>
```

`t0Select` holds the state and draws no element, so it goes on an `ng-container`. Name the trigger with a `t0FieldLabel` in the same `t0Field`, or with `aria-label`. The trigger shows the chosen item's text, and `placeholder` while nothing is chosen. Bind the value both ways with `[(value)]`.

The list opens below the trigger, lined up with its start. This is ui-sdk's default. shadcn/ui opens the list over the trigger, centered on it. Add `alignItemWithTrigger` and `align="center"` to `t0SelectContent` for that placement.

## Composition

Use the following composition to build a `Select`:

```text
t0Select
├── t0SelectTrigger
│   └── t0SelectValue
└── t0SelectContent
    ├── t0SelectHighlight
    ├── t0SelectGroup
    │   ├── t0SelectGroupLabel
    │   ├── t0SelectItem
    │   └── t0SelectItem
    ├── t0SelectSeparator
    └── t0SelectGroup
        ├── t0SelectGroupLabel
        ├── t0SelectItem
        └── t0SelectItem
```

The highlight is optional. See [Highlight](#highlight).

## Align Item With Trigger

Use `alignItemWithTrigger` on `t0SelectContent` to control whether the selected item aligns with the trigger. When `true`, the list opens over the trigger with the selected item on it. When it is left out, the list opens below the trigger, unlike shadcn/ui, where `true` is the default. The list falls back to opening below when it is opened by touch or has no room.

::preview name="select-align-item"

## Groups

Use `t0SelectGroup`, `t0SelectGroupLabel`, and `t0SelectSeparator` to organize items.

::preview name="select-groups"

## Scrollable

A select with many items that scrolls.

::preview name="select-scrollable"

## Disabled

::preview name="select-disabled"

## Invalid

Set `[invalid]="true"` on the `t0Field` to show an error state. The trigger gets the `aria-invalid` attribute and the field gets the `data-invalid` attribute, which style both.

```angular-html showLineNumbers {1}
<div t0Field [invalid]="true">
  <label t0FieldLabel>Fruit</label>
  <ng-container t0Select>
    <button t0SelectTrigger>
      <span t0SelectValue></span>
    </button>
  </ng-container>
</div>
```

::preview name="select-invalid"

## RTL

To enable RTL support in t0-ui, see the [RTL configuration guide](/docs/rtl).

::preview name="select-rtl" direction="rtl"

## Highlight

Add a `t0SelectHighlight` as the first child of the content. It draws the background of the highlighted option, and glides when you move to another one with the mouse or the keyboard. It keeps up with an arrow key that you hold. With reduced motion, or with the motion level at `none`, it does not glide.

::preview name="select-highlight"

With `*t0PopupLazy`, write the highlight inside the lazy block, before the options.

## Time Slots

A list of times is a select with generated options. Pass them to `[items]` as well, so the trigger shows the label of the value before the list has opened, and shows the new label when the clock changes. The value stays the same on both clocks. The list opens with the chosen time in view and later ones under it. `scroll-py-24` on the content keeps that distance from its edges, and `hover:scroll-py-0` keeps the list still under the mouse.

::preview name="select-time-slots"

## API Reference

Each part is a directive that puts a ui-sdk select part on an element you write. See the [ui-sdk](https://ui-sdk.dev/docs/components/select#api-reference) documentation for every input.

### Select

The `t0Select` directive holds the value and the open state. It draws no element of its own.

| Input or output       | Type                          | Default |
| --------------------- | ----------------------------- | ------- |
| `value`               | `T \| T[] \| null`            | -       |
| `defaultValue`        | `T \| T[] \| null`            | `null`  |
| `open`                | `boolean`                     | -       |
| `defaultOpen`         | `boolean`                     | `false` |
| `items`               | `ListData<T>`                 | -       |
| `placeholder`         | `string`                      | -       |
| `multiple`            | `boolean`                     | `false` |
| `disabled`            | `boolean`                     | `false` |
| `readOnly`            | `boolean`                     | `false` |
| `required`            | `boolean`                     | `false` |
| `name`                | `string`                      | -       |
| `(valueChange)`       | `T \| T[] \| null`            | -       |
| `(beforeValueChange)` | `{ value, reason, cancel() }` | -       |
| `(openChange)`        | `boolean`                     | -       |

### SelectTrigger

The `t0SelectTrigger` component goes on a `button` element. It opens the list and draws a chevron after its content.

| Input      | Type                | Default     |
| ---------- | ------------------- | ----------- |
| `size`     | `"default" \| "sm"` | `"default"` |
| `disabled` | `boolean`           | `false`     |
| `class`    | `ClassValue`        | -           |

The chevron stands still, as shadcn's does. To turn it while the list is open, give the trigger these classes:

```angular-html
<button t0SelectTrigger class="[&>svg:last-child]:motion-morph data-open:[&>svg:last-child]:rotate-180">
  <span t0SelectValue></span>
</button>
```

### SelectValue

The `t0SelectValue` directive goes on a `span` inside the trigger and shows the chosen item's text.

| Input         | Type     | Default |
| ------------- | -------- | ------- |
| `placeholder` | `string` | -       |
| `maxLabels`   | `number` | -       |

### SelectContent

The `t0SelectContent` directive goes on the element that holds the list.

| Input                  | Type                                                                                           | Default    |
| ---------------------- | ---------------------------------------------------------------------------------------------- | ---------- |
| `side`                 | `"top" \| "bottom" \| "left" \| "right" \| "start" \| "end" \| "inline-start" \| "inline-end"` | `"bottom"` |
| `align`                | `"start" \| "center" \| "end"`                                                                 | `"start"`  |
| `sideOffset`           | `number`                                                                                       | `4`        |
| `alignOffset`          | `number`                                                                                       | `0`        |
| `alignItemWithTrigger` | `boolean`                                                                                      | `false`    |
| `initialFocus`         | `"auto" \| "content" \| "none" \| string \| HTMLElement`                                       | `"auto"`   |
| `finalFocus`           | `"trigger" \| "none" \| string \| HTMLElement`                                                 | -          |
| `keepMounted`          | `boolean`                                                                                      | `false`    |

### SelectItem

The `t0SelectItem` component goes on each option and draws a check while it is selected. With `multiple`, where the list stays open, a check that is set is drawn in from its start edge.

| Input      | Type      | Default |
| ---------- | --------- | ------- |
| `value`    | `T`       | -       |
| `label`    | `string`  | -       |
| `disabled` | `boolean` | `false` |

### SelectHighlight

The `t0SelectHighlight` directive goes on an empty `span`, the first child of a `t0SelectContent`. shadcn/ui has no such part.

| Input   | Type         | Default |
| ------- | ------------ | ------- |
| `class` | `ClassValue` | -       |

It takes its place, its size and its corners from the highlighted option, and its color from the style. To change the color, set the two accent variables on the content. The highlight reads the first, and the options read the second for their text and icons:

```angular-html
<div t0SelectContent class="[--accent:var(--primary)] [--accent-foreground:var(--primary-foreground)]">
  <span t0SelectHighlight></span>
  <div t0SelectItem value="apple">Apple</div>
</div>
```

### SelectGroup, SelectGroupLabel and SelectSeparator

`t0SelectGroup` groups items, and `t0SelectGroupLabel` names the group it sits in. It is shadcn's `SelectLabel`: in ui-sdk a select label names the whole select. `t0SelectSeparator` draws a line between groups.
