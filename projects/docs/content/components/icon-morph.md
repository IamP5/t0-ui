---
title: Icon Morph
description: A line icon that turns into its counterpart, such as a menu into a cross or play into pause.
---

::preview name="icon-morph"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/icon-morph
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install clsx tailwind-merge
```

::step Copy and paste the following code into your project.

::source name="icon-morph" title="components/ui/icon-morph/icon-morph.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { IconMorph } from '@/components/ui/icon-morph/icon-morph';
```

```angular-html
<button t0Button size="icon" [attr.aria-label]="playing() ? 'Pause' : 'Play'" (action)="playing.set(!playing())">
  <svg t0IconMorph pair="play-pause" [state]="playing()" />
</button>
```

Choose the two icons with `pair`, and set `state` to show the second one. The icon keeps no state and emits nothing.

The lines move and turn from one icon to the other. With reduced motion they are in their new place at once. With the motion level at `none` everything changes at once.

## Pairs

`state` goes from the first name to the second.

::preview name="icon-morph-pairs"

These icons are drawn by the component and come from no icon library. They have the grid and the line of a Lucide icon, and they do not follow `iconLibrary` in `components.json`.

## Menu

Set `state` from the open state of the part that the button opens.

::preview name="icon-morph-menu"

## Disclosure

Write `class="motion-collapse"` on the panel to move its height with the icon.

::preview name="icon-morph-disclosure"

## Size

Change the size with a `size-*` class and the weight of the line with a `stroke-[*]` class. The line has the color of the text. In a button the icon takes the size of the button's icons.

::preview name="icon-morph-size"

## Accessibility

- The icon is hidden from screen readers. Give the button around it a name: text, or an `aria-label`.
- When the button does another thing in the second state, as with play and pause, change its name with the icon.
- When the button has `aria-expanded` or `aria-pressed`, as a menu trigger and a toggle do, keep one name. The screen reader reads the state.

## Your own pair

Add an entry to `PAIRS` in the component. It is a list of lines, each with the path of the first state and how it moves and turns on the way to the second:

```ts
'arrow-right-up': [
  { d: 'M5 12h14', rotate: '-45deg' },
  { d: 'M12 5l7 7', translate: '-3.5px -1.45px', rotate: '-45deg' },
  { d: 'M12 19l7-7', translate: '1.45px -3.5px', rotate: '-45deg' },
],
```

A line turns around its middle. Two lines that meet stay together when both have the same `translate` and `rotate` and turn around the point where they meet, which `origin` names in the box of each line, as in `'100% 0%'` for its top right corner. `trim` is the length of a line and how much of its end is not drawn in the first and in the second state. `hidden` fades a line out.

## API Reference

### IconMorph

The `t0IconMorph` component goes on an empty `svg` element.

| Input   | Type                                                                                                           | Default  |
| ------- | -------------------------------------------------------------------------------------------------------------- | -------- |
| `pair`  | `"menu-close" \| "plus-minus" \| "plus-close" \| "play-pause" \| "chevron-down-up" \| "arrow-right-check"` | required |
| `state` | `boolean`                                                                                                      | `false`  |
| `class` | `string`                                                                                                       | -        |

The arrow points to the right in right-to-left text too.
