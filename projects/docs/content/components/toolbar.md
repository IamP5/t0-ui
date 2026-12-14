---
title: Toolbar
description: A bar of buttons, toggles, menus and fields with one tab stop.
---

::preview name="toolbar"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/toolbar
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
npx shadcn@4.24.1 add @t0/button @t0/input
```

::step Copy and paste the following code into your project.

::source name="toolbar" title="components/ui/toolbar/toolbar.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { Toolbar, ToolbarButton, ToolbarSeparator } from '@/components/ui/toolbar/toolbar';
```

```angular-html
<div t0Toolbar aria-label="Formatting">
  <button t0ToolbarButton>Undo</button>
  <button t0ToolbarButton>Redo</button>
  <div t0ToolbarSeparator></div>
  <button t0ToolbarButton>Insert link</button>
</div>
```

The toolbar is one tab stop. Tab enters it, on the item that had focus last, and the next Tab leaves it. The arrow keys move between the items and wrap at the ends, and Home and End go to the first and the last item. Moving focus presses nothing.

Give the toolbar an `aria-label`, and each button that has only an icon one of its own.

A [Toggle](/docs/components/toggle), a [Toggle Group](/docs/components/toggle-group) and a [Segmented Control](/docs/components/segmented-control) inside a toolbar join its arrow keys on their own. Every other control needs one of the parts below.

## Composition

Use the following composition to build a toolbar:

```text
t0Toolbar
├── t0ToolbarButton
├── t0ToolbarLink
├── t0ToolbarInput
├── t0ToolbarSeparator
├── t0ToolbarGroup
│   ├── t0ToolbarButton
│   └── t0ToolbarButton
├── t0MenuTrigger t0ToolbarItem
└── t0InputGroupInput t0ToolbarField
```

## Groups

Use `t0ToolbarGroup` to name a set of buttons that belong together. `disabled` on the group disables all of them.

::preview name="toolbar-groups"

## Menus

Add `t0ToolbarItem` to a trigger that has a look of its own, such as a menu trigger or a select trigger. It joins the trigger to the arrow keys of the toolbar and adds no classes. Down opens the menu, and Left and Right go on to the next item.

::preview name="toolbar-menus"

On a [Tooltip](/docs/components/tooltip) trigger, which has no look, use `t0ToolbarButton`: `<button t0ToolbarButton t0TooltipTrigger>`.

## Fields

Use `t0ToolbarInput` for a text field. The arrow keys move the caret, and leave the field from the end they point at.

::preview name="toolbar-fields"

To add a field that has a look of its own, such as the input of an [Input Group](/docs/components/input-group), put `t0ToolbarField` on it.

## Links

Use `t0ToolbarLink` for a link. It looks like a button of the toolbar and follows its `href` with Enter.

::preview name="toolbar-links"

## Vertical

Use `orientation="vertical"` for a column. The up and down arrow keys then move between the items. A toggle group inside takes the same `orientation`.

::preview name="toolbar-vertical"

## Disabled

A disabled item stays in the arrow keys, so a person can find it. `[focusableWhenDisabled]="false"` takes it out. `disabled` on the toolbar disables every item, and the toolbar keeps its tab stop.

::preview name="toolbar-disabled"

## Without a Frame

The frame is the border, the padding, the corners and, in some styles, a shadow. Take it off where the toolbar sits in a surface of its own, such as the header of a card.

```angular-html
<div t0Toolbar class="rounded-none border-0 p-0 shadow-none" aria-label="Pages">
  <button t0ToolbarButton>First</button>
  <button t0ToolbarButton>Last</button>
</div>
```

The toolbar does not wrap. Add `class="flex-wrap"` when it has to fit a narrow screen.

## API Reference

### Toolbar

The `t0Toolbar` directive goes on any element and wraps the ui-sdk toolbar.

| Input         | Type                         | Default        |
| ------------- | ---------------------------- | -------------- |
| `orientation` | `"horizontal" \| "vertical"` | `"horizontal"` |
| `loop`        | `boolean`                    | `true`         |
| `disabled`    | `boolean`                    | `false`        |
| `controller`  | `ToolbarController`          | -              |
| `debug`       | `boolean`                    | `false`        |
| `class`       | `string`                     | -              |

`[loop]="false"` stops the arrow keys at the ends. Create a controller with `createToolbarController()` from `@ui-sdk/angular/toolbar`. Its `focus()` moves focus to the toolbar from anywhere, such as a keyboard shortcut.

### ToolbarButton

The `t0ToolbarButton` directive goes on a `button` element inside a `t0Toolbar`.

| Input                   | Type                                                                                        | Default   |
| ----------------------- | ------------------------------------------------------------------------------------------- | --------- |
| `variant`               | `"default" \| "outline" \| "ghost" \| "destructive" \| "secondary" \| "link"`               | `"ghost"` |
| `size`                  | `"default" \| "xs" \| "sm" \| "lg" \| "icon" \| "icon-xs" \| "icon-sm" \| "icon-lg"`        | `"sm"`    |
| `disabled`              | `boolean`                                                                                   | `false`   |
| `focusableWhenDisabled` | `boolean`                                                                                   | `true`    |
| `class`                 | `string`                                                                                    | -         |

Use `size="icon-sm"` for a button that has only an icon. The `default` variant keeps its fill under the mouse, where a [Button](/docs/components/button) fades it, so its label stays readable in every theme.

### ToolbarLink

The `t0ToolbarLink` directive goes on an `a` element inside a `t0Toolbar`. It takes `variant`, `size` and `class`, with the defaults of `t0ToolbarButton`. A link is disabled by its group or its toolbar.

### ToolbarInput

The `t0ToolbarInput` directive goes on an `input` element inside a `t0Toolbar`.

| Input                   | Type      | Default |
| ----------------------- | --------- | ------- |
| `disabled`              | `boolean` | `false` |
| `focusableWhenDisabled` | `boolean` | `true`  |
| `class`                 | `string`  | -       |

It is a native input. Read its text with `(input)`, or bind it with `[formField]` or with `[(ngModel)]`.

Do not use `[formControl]` on an input that can be disabled. It disables the element and the toolbar does not hear of it, so the arrow keys and Tab stop at an input that takes no focus. The `disabled` state of `[formField]`, and `[disabled]` beside `[(ngModel)]`, reach both.

### ToolbarGroup

| Input      | Type      | Default |
| ---------- | --------- | ------- |
| `disabled` | `boolean` | `false` |
| `class`    | `string`  | -       |

Give the group an `aria-label`.

### ToolbarSeparator

A line between items. It runs across the toolbar and takes a `class`.

### ToolbarItem and ToolbarField

`t0ToolbarItem` goes on a `button` and `t0ToolbarField` on an `input` that another part draws. Both take `disabled` and `focusableWhenDisabled`, and write no class.
