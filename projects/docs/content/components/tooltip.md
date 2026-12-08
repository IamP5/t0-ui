---
title: Tooltip
description: A popup that displays information related to an element when the element receives keyboard focus or the mouse hovers over it.
links:
  doc: https://ui-sdk.dev/docs/components/tooltip
  api: https://ui-sdk.dev/docs/components/tooltip#api-reference
---

::preview name="tooltip"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

:::steps

::step Run the following command:

```bash
npx shadcn@4.24.1 add @t0/tooltip
```

::step Add the `layer.css` layers to the root of your app.

```css title="src/styles.css" showLineNumbers {1}
@import "@ui-sdk/core/layer.css";
@import "tailwindcss";
@import "./styles/motion.css";
@import "./styles/typeset.css";

@custom-variant dark (&:is(.dark *));

:root {
  color-scheme: light;
  /* ... */
}
```

:::

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @ui-sdk/angular@0.1.0-beta.24 @ui-sdk/core@0.1.0-beta.24 clsx tailwind-merge
```

::step Copy and paste the following code into your project.

::source name="tooltip" title="components/ui/tooltip/tooltip.ts"

::step Update the import paths to match your project setup.

::step Add the `layer.css` layers to the root of your app.

```css title="src/styles.css" showLineNumbers {1}
@import "@ui-sdk/core/layer.css";
@import "tailwindcss";
@import "./styles/motion.css";
@import "./styles/typeset.css";

@custom-variant dark (&:is(.dark *));

:root {
  color-scheme: light;
  /* ... */
}
```

:::

:::

:::

ui-sdk's tooltips need no provider, so this step takes the place of upstream's `TooltipProvider`: while one tooltip is open, or was a moment ago, the next one opens at once. A closed tooltip stays in the page with `hidden`, and `@ui-sdk/core/layer.css` keeps it hidden under the part's `inline-flex`. The `init` item already writes this import.

## Usage

```ts
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip/tooltip';
```

```angular-html
<ng-container t0Tooltip>
  <button t0Button t0TooltipTrigger variant="outline">Hover</button>
  <div t0TooltipContent>
    <p>Add to library</p>
  </div>
</ng-container>
```

## Composition

Use the following composition to build a `Tooltip`:

```text
t0Tooltip
├── t0TooltipTrigger
└── t0TooltipContent
```

## Side

Use the `side` input on `t0TooltipContent` to change the position of the tooltip.

::preview name="tooltip-sides"

## With Keyboard Shortcut

::preview name="tooltip-keyboard"

## Disabled Button

Show a tooltip on a disabled button by wrapping it with a span.

::preview name="tooltip-disabled"

## RTL

To enable RTL support in t0-ui, see the [RTL configuration guide](/docs/rtl).

::preview name="tooltip-rtl" direction="rtl"

## API Reference

Each part is a directive that puts a ui-sdk tooltip part on an element you write. See the [ui-sdk](https://ui-sdk.dev/docs/components/tooltip#api-reference) documentation for more information.

### Tooltip

The `t0Tooltip` directive goes on the element that holds the trigger and the content, often an `ng-container`. It adds no classes of its own. Under the pointer the tooltip opens after ui-sdk's 600 millisecond delay, where shadcn's opens at once: bind `[delay]="0"` for shadcn's instant tooltip. Keyboard focus opens it at once, and Escape closes it while focus stays on the trigger.

| Input or output        | Type                                       | Default     |
| ---------------------- | ------------------------------------------ | ----------- |
| `open`                 | `boolean`                                  | -           |
| `defaultOpen`          | `boolean`                                  | `false`     |
| `delay`                | `number`                                   | `600`       |
| `closeDelay`           | `number`                                   | `0`         |
| `disabled`             | `boolean`                                  | `false`     |
| `toggleable`           | `boolean`                                  | `false`     |
| `closeOnPress`         | `boolean`                                  | `true`      |
| `type`                 | `"label" \| "description"`                 | -           |
| `shortcut`             | `string`                                   | -           |
| `controller`           | `PopupController`                          | -           |
| `container`            | `Element \| DocumentFragment \| null`      | -           |
| `(openChange)`         | `boolean`                                  | -           |
| `(beforeOpenChange)`   | `{ value, reason, cancel() }`              | -           |
| `(openChangeComplete)` | `boolean`                                  | -           |

With no `type`, the tooltip names a trigger that has no name of its own, like an icon button, and describes any other.

### TooltipTrigger

The `t0TooltipTrigger` directive goes on the element that shows the tooltip on hover and keyboard focus. It adds no classes, so it shares its element with the part that brings the look, such as `<button t0Button t0TooltipTrigger>`, in place of upstream's `render={<Button />}`.

| Input        | Type              | Default |
| ------------ | ----------------- | ------- |
| `payload`    | `unknown`         | -       |
| `controller` | `PopupController` | -       |

### TooltipContent

The `t0TooltipContent` directive goes on the element that holds the tooltip's text. It stays in the page while closed, hidden, so its trigger can point at it, and opens in the browser's top layer above its trigger, 4 pixels away, with an arrow that points at the trigger. It flips or shifts when it does not fit. A [Kbd](/docs/components/kbd) inside it takes the tooltip's colors. Bind each placement input on its own, such as `[side]="'left'"`.

| Input              | Type                                                                       | Default    |
| ------------------ | -------------------------------------------------------------------------- | ---------- |
| `side`             | `"top" \| "bottom" \| "left" \| "right" \| "inline-start" \| "inline-end"` | `"top"`    |
| `align`            | `"start" \| "center" \| "end"`                                             | `"center"` |
| `sideOffset`       | `number`                                                                   | `4`        |
| `alignOffset`      | `number`                                                                   | `0`        |
| `collisionPadding` | `number`                                                                   | `8`        |
| `arrowPadding`     | `number`                                                                   | -          |
| `anchor`           | `Element \| string \| { x, y }`                                            | -          |
| `container`        | `Element \| DocumentFragment \| null`                                      | -          |
| `class`            | `ClassValue`                                                               | -          |
