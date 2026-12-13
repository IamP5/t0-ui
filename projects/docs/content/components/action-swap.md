---
title: Action Swap
description: Several states in one place, such as Save, Saving and Saved, that fade into each other while the width follows.
---

::preview name="action-swap"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/action-swap
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install clsx tailwind-merge
```

::step Install the required t0-ui dependencies:

```bash
npx shadcn@4.24.1 add @t0/auto-size
```

::step Copy and paste the following code into your project.

::source name="action-swap" title="components/ui/action-swap/action-swap.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { ActionSwap, ActionSwapItem } from '@/components/ui/action-swap/action-swap';
```

```angular-html
<button t0Button (action)="$event.waitUntil(save())">
  <span t0ActionSwap [value]="state()">
    <span t0ActionSwapItem value="idle">Save</span>
    <span t0ActionSwapItem value="saving">Saving</span>
    <span t0ActionSwapItem value="saved">Saved</span>
  </span>
</button>
```

Set `value` to the item to show. The swap keeps no state and emits nothing, so your code decides when a state ends. The other items stay in the page, where a screen reader, a pointer and the Tab key do not reach them.

## Composition

Use the following composition to build an action swap:

```text
t0ActionSwap
├── t0ActionSwapItem
└── t0ActionSwapItem
```

The old item fades out as the new one fades in, and the width and the height move to those of the new one. With reduced motion the items fade and the size changes at once. With the motion level at `none` everything changes at once.

## Icons

Put one icon in each item to swap icons in place. A button with only icons needs an `aria-label`.

::preview name="action-swap-icon"

## Stable Width

Set `stable` to keep the width of the widest item, so that nothing beside it moves.

::preview name="action-swap-stable"

## Status

For a text that reports a status, put `aria-live="polite"` on the element around the swap, so a screen reader reads each new state.

::preview name="action-swap-status"

## Controls

An item can hold buttons. When the item that holds focus goes out, focus goes to the first control of the new item, or to the item itself when it is a control or has none. Put the safe choice first.

::preview name="action-swap-controls"

The swap clips its sides. Give an item with buttons `class="px-1"`, so their focus rings have room.

## Accessibility

- A button takes its name from the item on show. Do not add an `aria-label` to a button with text, because it would hide the new state.
- Pass the promise of your request to `$event.waitUntil()` in the `(action)` of the button. The button keeps focus, ignores a second press, and announces `pendingAnnouncement` after a second.
- A screen reader does not always read a new name on the button that has focus. Call `announce('Saved')` from `@ui-sdk/core` when the work is done.

## API Reference

### ActionSwap

The `t0ActionSwap` component goes on any element, such as a `span` inside a button.

| Input    | Type      | Default  |
| -------- | --------- | -------- |
| `value`  | `string`  | required |
| `stable` | `boolean` | `false`  |
| `class`  | `string`  | -        |

With a `value` that no item has, the swap shows nothing. Without `stable` an item does not wrap, so keep it to a few words.

The items are centered. Add `class="justify-items-start"` to align them to the start.

### ActionSwapItem

The `t0ActionSwapItem` directive goes on a direct child of a `t0ActionSwap`.

| Input   | Type     | Default  |
| ------- | -------- | -------- |
| `value` | `string` | required |
| `class` | `string` | -        |

The space between an icon and the text is the one of the button around the swap. Elsewhere, change it with a `gap-*` class on the swap.
