---
title: Popover
description: Displays rich content in a portal, triggered by a button.
links:
  doc: https://ui-sdk.dev/docs/components/popover
  api: https://ui-sdk.dev/docs/components/popover#api-reference
---

::preview name="popover"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/popover
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @ui-sdk/angular@0.1.0-beta.24 @ui-sdk/core@0.1.0-beta.24 class-variance-authority clsx tailwind-merge
```

::step Install the required t0-ui dependencies:

```bash
npx shadcn@4.24.1 add @t0/button @t0/popup
```

::step Copy and paste the following code into your project.

::source name="popover" title="components/ui/popover/popover.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from '@/components/ui/popover/popover';
```

```angular-html
<ng-container t0Popover>
  <button t0PopoverTrigger variant="outline">Open Popover</button>
  <div t0PopoverContent>
    <div t0PopoverHeader>
      <h2 t0PopoverTitle>Title</h2>
      <p t0PopoverDescription>Description text here.</p>
    </div>
  </div>
</ng-container>
```

## Composition

Use the following composition to build a `Popover`:

```text
t0Popover
├── t0PopoverTrigger
└── t0PopoverContent
```

## Basic

A simple popover with a header, title, and description.

::preview name="popover-basic"

## Align

Use the `align` input on `t0PopoverContent` to control the horizontal alignment.

::preview name="popover-alignments"

## With Form

A popover with form fields inside.

::preview name="popover-form"

## RTL

To enable RTL support in t0-ui, see the [RTL configuration guide](/docs/rtl).

::preview name="popover-rtl" direction="rtl"

## API Reference

Each part is a directive that puts a ui-sdk popover part on an element you write. See the [ui-sdk](https://ui-sdk.dev/docs/components/popover#api-reference) documentation for more information.

### Popover

The `t0Popover` directive goes on the element that holds the trigger and the content, often an `ng-container`. It adds no classes of its own. With `modal` unset, the page stays usable and focus leaving the popover closes it.

| Input or output        | Type                                       | Default     |
| ---------------------- | ------------------------------------------ | ----------- |
| `open`                 | `boolean`                                  | -           |
| `defaultOpen`          | `boolean`                                  | `false`     |
| `modal`                | `boolean \| "trap-focus"`                  | `false`     |
| `openOnHover`          | `boolean`                                  | `false`     |
| `delay`                | `number`                                   | -           |
| `closeDelay`           | `number`                                   | -           |
| `presentation`         | `"popover" \| "sheet" \| "auto"`           | `"popover"` |
| `dismissible`          | `boolean`                                  | `true`      |
| `controller`           | `PopupController`                          | -           |
| `container`            | `Element \| DocumentFragment \| null`      | -           |
| `(openChange)`         | `boolean`                                  | -           |
| `(beforeOpenChange)`   | `{ value, reason, cancel() }`              | -           |
| `(openChangeComplete)` | `boolean`                                  | -           |
| `(dismissAttempt)`     | `{ reason, event }`                        | -           |

### PopoverTrigger

The `t0PopoverTrigger` directive goes on a `button` element that opens and closes the popover. It sets `aria-expanded`, and `data-open` or `data-closed`. With no `variant`, it stays unstyled. Set `variant` to style it as a [Button](/docs/components/button), in place of upstream's `render={<Button />}`.

| Input                   | Type                                                                                 | Default     |
| ----------------------- | ------------------------------------------------------------------------------------ | ----------- |
| `variant`               | `"default" \| "outline" \| "ghost" \| "destructive" \| "secondary" \| "link"`        | -           |
| `size`                  | `"default" \| "xs" \| "sm" \| "lg" \| "icon" \| "icon-xs" \| "icon-sm" \| "icon-lg"` | `"default"` |
| `disabled`              | `boolean`                                                                            | `false`     |
| `focusableWhenDisabled` | `boolean`                                                                            | `false`     |
| `shortcut`              | `string`                                                                             | -           |
| `class`                 | `ClassValue`                                                                         | -           |

### PopoverContent

The `t0PopoverContent` directive goes on the element that holds the popover's content. It opens in the browser's top layer, below its trigger and 4 pixels away, and flips or shifts when it does not fit. It is `w-72` with `p-2.5`: pass a `class` such as `w-80` to change them. Bind each placement input on its own, such as `[side]="'top'"`.

| Input              | Type                                                                                       | Default    |
| ------------------ | ------------------------------------------------------------------------------------------ | ---------- |
| `side`             | `"top" \| "bottom" \| "left" \| "right" \| "inline-start" \| "inline-end"`                 | `"bottom"` |
| `align`            | `"start" \| "center" \| "end"`                                                             | `"center"` |
| `sideOffset`       | `number`                                                                                   | `4`        |
| `alignOffset`      | `number`                                                                                   | `0`        |
| `collisionPadding` | `number`                                                                                   | `8`        |
| `anchor`           | `Element \| string \| { x, y }`                                                            | -          |
| `initialFocus`     | `"auto" \| "content" \| "none" \| string \| HTMLElement`                                    | `"auto"`   |
| `finalFocus`       | `"trigger" \| "none" \| string \| HTMLElement`                                              | -          |
| `keepMounted`      | `boolean`                                                                                  | `false`    |
| `class`            | `ClassValue`                                                                               | -          |

### PopoverHeader, PopoverTitle and PopoverDescription

`t0PopoverHeader` stacks the title and the description. `t0PopoverTitle` names the popover for screen readers and agents, so give every popover one, and `t0PopoverDescription` describes it. Each takes a `class`.

### PopoverClose

The `t0PopoverClose` directive goes on a `button` inside the content and closes the popover. It takes `variant`, `size` and `class` as the trigger does.

### PopoverArrow

shadcn's popover has no arrow. Put `t0PopoverArrow` inside the content, and it points at the trigger from the side the popover landed on.
