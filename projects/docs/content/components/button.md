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
npm install @ui-sdk/angular@0.1.0-beta.25 @ui-sdk/core@0.1.0-beta.25 class-variance-authority clsx tailwind-merge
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

## Pending

Pass a Promise to `$event.waitUntil()` in `(action)`. Until it settles, the button keeps focus, ignores more presses, and has `data-pending` and `aria-busy`. After one second a screen reader hears `pendingAnnouncement`.

To change what the button shows while it waits, mark one child with `data-show="idle"` and one with `data-show="pending"`. Put both in an element with the `motion-swap` class, and they fade into each other in one place. The button always has the width of the wider one, so nothing in it or beside it moves.

::preview name="button-pending"

Without `motion-swap` the children are shown and hidden at once, and the button takes the width of the one it shows.

Where you can, keep the label and swap only the icon, as the second button does. A screen reader does not always read the new name of a button that has focus. If the text changes, do not set `aria-label`, so the name of the button is the text it shows.

Add `gap-[inherit]` to the swap when one of its children holds an icon and a text. Both then get the space that the button puts between its own children:

```angular-html
<button t0Button (action)="$event.waitUntil(publish())">
  <span class="motion-swap gap-[inherit]">
    <span data-show="idle">Publish</span>
    <span data-show="pending" class="inline-flex items-center gap-[inherit]">
      <svg t0Spinner aria-hidden="true" /> Publishing…
    </span>
  </span>
</button>
```

The spinner is `size-4`. A small button draws its icons smaller, so give the spinner their size there, such as `<svg t0Spinner class="size-3" />` with `size="xs"`.

With reduced motion the two fade and do not zoom. With the motion level at `none` they change at once. For more than two states, or a button whose width follows its label, use [Action Swap](/docs/components/action-swap).

## API Reference

### Button

The `t0Button` directive goes on a `button` or an `a` element and adds a variety of styles and functionality.

| Input     | Type                                                                                 | Default     |
| --------- | ------------------------------------------------------------------------------------ | ----------- |
| `variant` | `"default" \| "outline" \| "ghost" \| "destructive" \| "secondary" \| "link"`        | `"default"` |
| `size`    | `"default" \| "xs" \| "sm" \| "lg" \| "icon" \| "icon-xs" \| "icon-sm" \| "icon-lg"` | `"default"` |

The other inputs and the output are those of ui-sdk's Button:

| Input / Output          | Type                                | Default     |
| ----------------------- | ----------------------------------- | ----------- |
| `disabled`              | `boolean`                           | `false`     |
| `focusableWhenDisabled` | `boolean`                           | `false`     |
| `type`                  | `"button" \| "submit" \| "reset"`   | `"button"`  |
| `pendingAnnouncement`   | `string`                            | `"Loading"` |
| `(action)`              | `{ event, source, waitUntil() }`    | -           |
