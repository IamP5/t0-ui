---
title: Card Stack
description: A stack of cards where the top one is swiped away, to the left or to the right.
---

::preview name="card-stack"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/card-stack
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
npx shadcn@4.24.1 add @t0/gesture @t0/motion-policy
```

::step Copy and paste the following code into your project.

::source name="card-stack" title="components/ui/card-stack/card-stack.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { Card } from '@/components/ui/card/card';
import { CardStack, CardStackItem } from '@/components/ui/card-stack/card-stack';
```

```angular-html
<div t0CardStack #stack="t0CardStack" aria-label="Places" (dismiss)="rate($event.value, $event.direction)">
  @for (place of places; track place.id) {
    <div t0CardStackItem [value]="place.id" [attr.aria-label]="place.name">
      <div t0Card>…</div>
    </div>
  }
</div>
<button (click)="stack.swipe('left')">Skip</button>
<button (click)="stack.swipe('right')">Save</button>
```

The first card of the list is on top. Drag it to a side and let go, or flick it, and the next card rises. Only the top card takes the pointer and the keyboard. The cards under it are `inert`, and a screen reader does not read them.

Give the stack and each card an `aria-label`. When a card leaves, the next one takes the focus the first one had. From a button outside, the focus stays on the button, and a screen reader says the name of the next card. After the last card there is none to name, so say it yourself:

```angular-html
<p role="status" class="sr-only">{{ stack.empty() ? 'No more places' : '' }}</p>
```

A swipe has no sign on the page, and not everyone can make one. Put a button for each direction next to the stack, and call `swipe()` from it.

## Composition

Use the following composition to build a stack:

```text
t0CardStack
├── t0CardStackItem
│   └── t0Card
├── t0CardStackItem
│   └── t0Card
└── t0Empty, shown while the stack is empty
```

A card takes the width of the stack, and all cards are as tall as the tallest. Three cards show. A [Card](/docs/components/card) draws the surface, and any element with a background can take its place.

## Showing the Choice

A card has `data-direction` with `left` or `right` while it is far enough to leave when you let go. Use it to show what the side means.

::preview name="card-stack-choice"

## Bringing a Card Back

`undo()` brings back the last card that left, and `reset()` brings back all of them. A card that left stays on the page for that, hidden and `inert`. `Backspace` does the same as `undo()`.

`empty()` is true when every card has left. The first demo shows an [Empty](/docs/components/empty) with a button that starts over.

To keep a card on the stack, cancel the change:

```ts
ask(change: CardStackDismiss) {
  if (change.direction === 'right' && !this.signedIn()) change.cancel();
}
```

```angular-html
<div t0CardStack (dismiss)="ask($event)">…</div>
```

## Controlled

Bind `[(dismissed)]` to own the list of the cards that left. Each entry has the `value` of the card and its `direction`.

::preview name="card-stack-controlled"

## Adding Cards

Add cards to the end of the list while the stack is in use. They come in at the bottom. To keep the page small, take out the cards that left before. Leave the card that leaves now in the list, because it is gone at once when you take it out.

::preview name="card-stack-list"

The stack forgets a card that is no longer in the list, and `undo()` brings back the last one that is. With `[(dismissed)]`, the entries of such cards stay in your list as a record. To show the same content again, give it a new `value`.

## Space

Set these variables on the stack with a class, for example `class="[--card-stack-peek:--spacing(4)]"`:

| Variable              | What It Sets                                                           | Default        |
| --------------------- | ---------------------------------------------------------------------- | -------------- |
| `--card-stack-peek`   | How much of each card shows under the one above it                     | `--spacing(3)` |
| `--card-stack-shrink` | How much smaller each card is than the one above it                    | `0.05`         |
| `--card-stack-bleed`  | How far past its place a card shows on its way out before it is cut off | `--spacing(4)` |

The stack cuts a card off so that it does not make the page wider. A card fades once it is half off the stack. Where there is more room at its sides, set a `--card-stack-bleed` of about half the width of a card, as the demos on this page do.

The stack takes the width of its parent. Set a maximum width on the parent.

## Keyboard

| Key          | Action                                                         |
| ------------ | -------------------------------------------------------------- |
| `ArrowLeft`  | On the top card, sends it to the left.                         |
| `ArrowRight` | On the top card, sends it to the right.                        |
| `Backspace`  | On the top card or the empty stack, brings the last card back. |
| `Tab`        | Moves to the top card, and to the controls in it.              |

A key that stays down takes one card. When the last card leaves, the first control in the stack takes the focus, or the stack itself when there is none.

## Motion

Left and right are the sides of the screen, also in right to left text.

With reduced motion a card fades where it is let go, and the next one is in its place at once. With the motion level at `none` nothing fades.

## API Reference

### CardStack

The `t0CardStack` directive goes on any element.

| Input              | Type                   | Default |
| ------------------ | ---------------------- | ------- |
| `dismissed`        | `CardStackDismissal[]` | -       |
| `defaultDismissed` | `CardStackDismissal[]` | `[]`    |
| `class`            | `string`               | -       |

| Output              | Type                                             |
| ------------------- | ------------------------------------------------ |
| `(dismiss)`         | `{ value, direction, reason, source, cancel() }` |
| `(dismissedChange)` | `CardStackDismissal[]`                           |

`(dismiss)` runs before a card leaves. `reason` is `swipe`, `list-navigation` for an arrow key, or `imperative` for a call of `swipe()`. `(dismissedChange)` also runs when a card comes back. A `CardStackDismissal` is `{ value: string; direction: 'left' | 'right' }`.

The directive is exported as `t0CardStack`:

| Member             | Returns                                                                  |
| ------------------ | ------------------------------------------------------------------------ |
| `swipe(direction)` | Sends the top card to a side. Returns whether it left.                   |
| `undo()`           | Brings back the last card that left and is still in the list. Returns whether there was one. |
| `reset()`          | Brings every card back. Returns whether there was one.                   |
| `remaining()`      | The values of the cards on the stack, the top one first.                 |
| `history()`        | The cards of the list that left, the first one first.                    |
| `empty()`          | Whether the stack has cards and all of them left.                        |

It has `data-empty` when every card has left, and `data-dragging` while a pointer holds the top card.

### CardStackItem

The `t0CardStackItem` directive goes on the element around a card.

| Input   | Type     | Default  |
| ------- | -------- | -------- |
| `value` | `string` | required |
| `class` | `string` | -        |

It has `data-direction` as described above and after it left, `data-dismissed` after it left, and `data-dragging` while a pointer holds it.
