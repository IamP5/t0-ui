---
title: Floating Button Group
description: A bar of buttons that slides in over the page, such as when something is selected.
---

::preview name="floating-button-group" previewClass="h-96"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/floating-button-group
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
npx shadcn@4.24.1 add @t0/button @t0/presence
```

::step Copy and paste the following code into your project.

::source name="floating-button-group" title="components/ui/floating-button-group/floating-button-group.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import {
  FloatingButtonGroup,
  FloatingButtonGroupItem,
  FloatingButtonGroupSeparator,
} from '@/components/ui/floating-button-group/floating-button-group';
```

```angular-html
<div
  t0FloatingButtonGroup
  [open]="selected().length > 0"
  aria-label="Selected files"
  class="fixed inset-x-0 bottom-6 z-50 mx-auto"
>
  <button t0FloatingButtonGroupItem>Archive</button>
  <div t0FloatingButtonGroupSeparator></div>
  <button t0FloatingButtonGroupItem>Delete</button>
</div>
```

Bind `open` to the state that the bar is about. The bar sets no position, so its place comes from your classes. The example keeps it at the bottom of the window. For a bar inside a card or a list, use `absolute` and give the container `relative`.

The bar is a toolbar. It is one tab stop, the arrow keys move between the buttons, and Home and End go to the ends. Give it an `aria-label`.

Leave the bar in the template and set `open`. Inside an `@if` the bar would go at once, with no exit.

For a toolbar that is always there, use [Toolbar](/docs/components/toolbar). For actions that open from one button, use [Dropdown Menu](/docs/components/dropdown-menu).

## Composition

Use the following composition to build a floating button group:

```text
t0FloatingButtonGroup
├── t0FloatingButtonGroupItem
├── t0FloatingButtonGroupSeparator
└── t0FloatingButtonGroupItem
```

## Narrow Screens

The bar is never wider than the element it is placed in. Its buttons keep their size and their text in one line, and the bar scrolls when they do not all fit. The button that gets focus comes into view. On a phone, use `size="icon-sm"` for most of them, so that a person sees every action.

## Motion

The bar slides in and fades, and leaves the way it came. When `open` changes while it moves, it turns back from where it is. `side` sets where it comes from: `bottom`, `top`, `start` or `end`.

A bar that is open when the page loads plays its entrance once. Set `[presenceEnter]="false"` to draw it in place.

With reduced motion the bar fades in its place. With the motion level at `none` it appears and goes at once.

## Focus

The bar does not take focus when it opens, because the person is still at work on the page. It gives focus back when it closes: to the element that had focus before it came into the bar, or to the element around the bar when that one is gone.

Three things are up to your app, and the demo above shows them:

- A live region that says how much is selected. The bar is silent when it appears.
- Escape, which clears the selection. Listen for it on the element around the list and the bar.
- The content while the bar leaves. It is on the page until its exit ends, so keep the last count and not 0.

## Icons

Set `size="icon-sm"` for an icon alone and give the button an `aria-label`. `t0TooltipTrigger` goes on the same button.

::preview name="floating-button-group-icons"

## Controls

The parts of [Toolbar](/docs/components/toolbar) work in the bar. Add `t0ToolbarItem` to a menu trigger, and `t0ToolbarInput` to a text field. A [Toggle](/docs/components/toggle) or a [Toggle Group](/docs/components/toggle-group) joins the arrow keys on its own.

::preview name="floating-button-group-controls"

## Vertical

`orientation="vertical"` puts the buttons in a column, and the up and down arrow keys move between them.

::preview name="floating-button-group-vertical"

## API Reference

### FloatingButtonGroup

The `t0FloatingButtonGroup` directive goes on any element and wraps the ui-sdk toolbar.

| Input           | Type                                    | Default        |
| --------------- | --------------------------------------- | -------------- |
| `open`          | `boolean`                               | `true`         |
| `side`          | `"top" \| "bottom" \| "start" \| "end"` | `"bottom"`     |
| `presenceEnter` | `boolean`                               | `true`         |
| `orientation`   | `"horizontal" \| "vertical"`            | `"horizontal"` |
| `loop`          | `boolean`                               | `true`         |
| `disabled`      | `boolean`                               | `false`        |
| `controller`    | `ToolbarController`                     | -              |
| `debug`         | `boolean`                               | `false`        |
| `class`         | `string`                                | -              |

| Output     | Type   |
| ---------- | ------ |
| `(exited)` | `void` |

`(exited)` emits when the exit is over and the bar is hidden. A bar that is closed when the page loads emits nothing.

### FloatingButtonGroupItem

The `t0FloatingButtonGroupItem` directive goes on a `button` element.

| Input                   | Type                                                                                             | Default   |
| ----------------------- | ------------------------------------------------------------------------------------------------ | --------- |
| `variant`               | `"default" \| "secondary" \| "outline" \| "ghost" \| "destructive" \| "link"`                    | `"ghost"` |
| `size`                  | `"default" \| "xs" \| "sm" \| "lg" \| "icon" \| "icon-xs" \| "icon-sm" \| "icon-lg"`             | `"sm"`    |
| `disabled`              | `boolean`                                                                                        | `false`   |
| `focusableWhenDisabled` | `boolean`                                                                                        | `true`    |
| `class`                 | `string`                                                                                         | -         |

A disabled button stays in the arrow keys. `[focusableWhenDisabled]="false"` takes it out.

### FloatingButtonGroupSeparator

The `t0FloatingButtonGroupSeparator` directive draws a line across the bar.

| Input   | Type     | Default |
| ------- | -------- | ------- |
| `class` | `string` | -       |
