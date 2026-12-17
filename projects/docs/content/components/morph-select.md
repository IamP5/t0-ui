---
title: Morph Select
description: A select whose trigger grows into its list and shrinks back into it.
---

::preview name="morph-select"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/morph-select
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
npx shadcn@4.24.1 add @t0/highlight @t0/motion-policy @t0/popup @t0/select @t0/spring
```

::step Copy and paste the following code into your project.

::source name="morph-select" title="components/ui/morph-select/morph-select.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { MorphSelectContent } from '@/components/ui/morph-select/morph-select';
import { Select, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select/select';
```

```angular-html
<ng-container t0Select placeholder="Theme">
  <button t0SelectTrigger aria-label="Theme" class="w-48"><span t0SelectValue></span></button>
  <div t0MorphSelectContent>
    <div class="p-1">
      <div t0SelectItem value="light">Light</div>
      <div t0SelectItem value="dark">Dark</div>
    </div>
  </div>
</ng-container>
```

It is a [Select](/docs/components/select) with another list. Write `t0MorphSelectContent` in the place of `t0SelectContent`, and keep every other part. The trigger becomes the first row of the list, with the value where it was. At the bottom of the window the list grows upward, and the trigger becomes its last row.

The list has its own highlight, which glides from option to option, so leave `t0SelectHighlight` out.

## Composition

Use the following composition to build a morph select:

```text
t0Select
├── t0SelectTrigger
│   └── t0SelectValue
└── t0MorphSelectContent
    ├── t0SelectGroup
    │   ├── t0SelectGroupLabel
    │   ├── t0SelectItem
    │   └── t0SelectItem
    ├── t0SelectSeparator
    └── t0SelectGroup
        ├── t0SelectGroupLabel
        └── t0SelectItem
```

## Icons and Meta Text

An option can hold an icon and a text at its end, as in the demo at the top. Give it a `label` then. The trigger shows the label, and typing looks for it.

```angular-html
<div t0SelectItem value="team" label="Team">
  <svg lucideTreePine></svg>Team<span class="ms-auto text-muted-foreground">$12</span>
</div>
```

## Groups

A list without a width of its own is as wide as its trigger, and only its height moves.

::preview name="morph-select-groups"

## Scrollable

A list that does not fit in the window scrolls inside, and opens with the chosen option in view. `*t0PopupLazy` makes the options when the list opens.

::preview name="morph-select-scrollable"

## Form

The value comes from `t0Select`, so it works with Signal Forms, reactive forms and `[(value)]` as a select does.

::preview name="morph-select-form"

## Bottom Sheet

With `presentation="auto"` on `t0Select`, the list is a sheet at the bottom of a small touch screen. A sheet slides in and does not grow out of the trigger. The demo at the top does this.

## RTL

::preview name="morph-select-rtl"

## Accessibility

- The roles, the names, the keys and the focus are those of the [Select](/docs/components/select). Type the first letters of an option to go to it.
- A press on the row that shows the value closes the list, as a second press on the trigger does.
- The row that shows the value is a copy for the eye. Assistive technology does not see it.
- Under reduced motion the list fades in and out in its place.

## API Reference

### MorphSelectContent

The `t0MorphSelectContent` component goes on the element that holds the list.

| Input              | Type                                                     | Default   |
| ------------------ | -------------------------------------------------------- | --------- |
| `align`            | `"start" \| "center" \| "end"`                           | `"start"` |
| `collisionPadding` | `number`                                                 | `8`       |
| `initialFocus`     | `"auto" \| "content" \| "none" \| string \| HTMLElement` | `"auto"`  |
| `finalFocus`       | `"trigger" \| "none" \| string \| HTMLElement`           | -         |
| `keepMounted`      | `boolean`                                                | `false`   |
| `class`            | `ClassValue`                                             | -         |

The other inputs of `t0SelectContent` are there too. With `side="left"`, `side="right"` or `alignItemWithTrigger` the list is beside its trigger or on it, so it fades in and does not grow.

`align` says from which side a list that is wider than its trigger grows. `class` sets the width of the list. It is at least as wide as the trigger. The surface inside has the background, the corners and the shadow.

`exportAs` is `t0MorphSelectContent`, with `state()` as `t0SelectContent` has it.
