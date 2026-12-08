---
title: Button
description: Displays a button or a component that looks like a button.
---

::preview name="button"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/button
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @ui-sdk/angular@0.1.0-beta.24 @ui-sdk/core@0.1.0-beta.24 class-variance-authority clsx tailwind-merge
```

::step Copy and paste the following code into your project.

::source name="button" title="components/ui/button/button.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { Button } from '@/components/ui/button/button';
```

```angular-html
<button t0Button variant="outline">Button</button>
```

## Cursor

Tailwind v4 [switched](https://tailwindcss.com/docs/upgrade-guide#buttons-use-the-default-cursor) from `cursor: pointer` to `cursor: default` for the button component.

If you want to keep the `cursor: pointer` behavior, add the following code to your CSS file:

The rule skips a disabled `t0Button`, unless the button also has `focusableWhenDisabled` set.

```css showLineNumbers title="styles.css"
@layer base {
  button:not(:disabled),
  [role="button"]:not(:disabled) {
    cursor: pointer;
  }
}
```

## Size

Use the `size` input to change the size of the button.

::preview name="button-size"

## Default

::preview name="button-default"

## Outline

::preview name="button-outline"

## Secondary

::preview name="button-secondary"

## Ghost

::preview name="button-ghost"

## Destructive

::preview name="button-destructive"

## Link

::preview name="button-link"

## Icon

::preview name="button-icon"

## With Icon

Remember to add the `data-icon="inline-start"` or `data-icon="inline-end"` attribute to the icon for the correct spacing.

::preview name="button-with-icon"

## Rounded

Use the `rounded-full` class to make the button rounded.

::preview name="button-rounded"

## Spinner

Render an `<svg t0Spinner />` inside the button to show a loading state. Remember to add the `data-icon="inline-start"` or `data-icon="inline-end"` attribute to the spinner for the correct spacing.

::preview name="button-spinner"

## Button Group

To create a button group, use the `t0ButtonGroup` directive. See the [Button Group](/docs/components/button-group) documentation for more details.

::preview name="button-group"

## As Link

You can put `t0Button` on an `<a>` element to make a link look like a button.

**Do not put `role="button"` on a link.** `t0Button` leaves an `<a>` that has an `href` with its link role, so a screen reader announces a link. The `buttonVariants` helper gives the same classes to any other element.

::preview name="button-render"

## RTL

To enable RTL support in t0-ui, see the [RTL configuration guide](/docs/rtl).

::preview name="button-rtl" direction="rtl"

## API Reference

### Button

The `t0Button` directive goes on a `button` or an `a` element and adds a variety of styles and functionality.

| Input     | Type                                                                                 | Default     |
| --------- | ------------------------------------------------------------------------------------ | ----------- |
| `variant` | `"default" \| "outline" \| "ghost" \| "destructive" \| "secondary" \| "link"`        | `"default"` |
| `size`    | `"default" \| "xs" \| "sm" \| "lg" \| "icon" \| "icon-xs" \| "icon-sm" \| "icon-lg"` | `"default"` |
