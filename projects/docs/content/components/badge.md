---
title: Badge
description: Displays a badge or a component that looks like a badge.
---

::preview name="badge"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/badge
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @ui-sdk/angular@0.1.0-beta.25 @ui-sdk/core@0.1.0-beta.25 class-variance-authority clsx tailwind-merge
```

::step Copy and paste the following code into your project.

::source name="badge" title="components/ui/badge/badge.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { Badge } from '@/components/ui/badge/badge';
```

```angular-html
<span t0Badge variant="outline">Badge</span>
```

## Variants

Use the `variant` input to change the variant of the badge.

::preview name="badge-variants"

## With Icon

You can render an icon inside the badge. Use `data-icon="inline-start"` to render the icon on the left and `data-icon="inline-end"` to render the icon on the right.

::preview name="badge-icon"

## With Spinner

You can render an `<svg t0Spinner />` inside the badge. Remember to add the `data-icon="inline-start"` or `data-icon="inline-end"` attribute to the spinner.

::preview name="badge-spinner"

## Link

Put `t0BadgeLink` on an `<a>` element to make a link look like a badge. Import `BadgeLink` from the same file. A linked badge is a ui-sdk button, so it carries `data-slot="button"`, and only a linked badge changes color under the pointer.

::preview name="badge-link"

## Custom Colors

You can customize the colors of a badge by adding custom classes such as `bg-green-50 dark:bg-green-800` to the `t0Badge` element.

::preview name="badge-colors"

## RTL

To enable RTL support in t0-ui, see the [RTL configuration guide](/docs/rtl).

::preview name="badge-rtl" direction="rtl"

## Count

Put [Animated Counter](/docs/components/animated-counter) in a badge to roll the digits of a count that changes. `motion-pop` makes the badge larger for a moment, so a change is seen at the edge of the eye too.

::preview name="badge-count"

```bash
npx shadcn@4.24.1 add @t0/animated-counter
```

- `motion-pop` plays when its class comes on. Take the class off on `(animationend)`, and the next change plays it again.
- `--motion-pop-from` is the size the badge starts at. `1.25` is a quarter larger than it is at rest. Under reduced motion it keeps its size.
- `aria-live="polite"` on the element around the badge lets a screen reader read the new count. Leave it out for a count that changes by itself every few seconds.

## API Reference

### Badge

The `t0Badge` directive goes on a `span` element and displays a badge or a component that looks like a badge.

| Input     | Type                                                                          | Default     |
| --------- | ----------------------------------------------------------------------------- | ----------- |
| `variant` | `"default" \| "secondary" \| "destructive" \| "outline" \| "ghost" \| "link"` | `"default"` |
| `class`   | `string`                                                                      | -           |

The `t0BadgeLink` directive goes on an `a` element. It takes the same inputs, plus the inputs and output of a ui-sdk button.

| Input or output         | Type      | Default |
| ----------------------- | --------- | ------- |
| `disabled`              | `boolean` | `false` |
| `focusableWhenDisabled` | `boolean` | `false` |
| `(action)`              | `Action`  | -       |
