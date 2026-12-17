---
title: Hold to Confirm
description: A button that acts only once it is held down.
---

::preview name="hold-to-confirm"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/hold-to-confirm
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @ui-sdk/core@0.1.0-beta.25 class-variance-authority clsx tailwind-merge
```

::step Install the required t0-ui dependencies:

```bash
npx shadcn@4.24.1 add @t0/auto-size @t0/button @t0/gesture @t0/press
```

::step Copy and paste the following code into your project.

::source name="hold-to-confirm" title="components/ui/hold-to-confirm/hold-to-confirm.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { HoldToConfirm, HoldToConfirmProgress } from '@/components/ui/hold-to-confirm/hold-to-confirm';
```

```angular-html
<div t0HoldToConfirm (confirm)="remove()">
  <span t0HoldToConfirmProgress></span>
  Hold to delete
</div>
```

Hold the button with a pointer, or with Enter or Space, until it is full. Letting go early, sliding more than 24px off the button and Escape stop it. The fill then runs back, and a new press goes on from what is left of it. A press that confirms takes 400ms at least.

A click, a tap or one press of a key is too short for a hold, and does nothing.

## Composition

Use the following composition to build a hold-to-confirm button:

```text
t0HoldToConfirm
└── t0HoldToConfirmProgress
```

`t0HoldToConfirm` goes on a `div` or a `span` and not on a `button`, because it draws the button itself. What you put in it is the content of the button that is held.

## Ring

Set `variant="ring"` on the progress to draw it as an icon beside the text.

::preview name="hold-to-confirm-ring"

## Done

Set `confirmedLabel` to show that it was confirmed, with a check that is drawn beside the text. The button cannot be pressed then, and a screen reader says the label. It stays so until you set `confirmed` to `false`. Without a `confirmedLabel` the button goes back to rest.

::preview name="hold-to-confirm-done"

Set `haptics` for a short vibration when a hold by touch is complete. Safari has no vibration.

## Variants

The button has the look of a Button of the same `variant`.

::preview name="hold-to-confirm-variants"

## Sizes

::preview name="hold-to-confirm-sizes"

## Duration

Set `duration` in milliseconds. Without it the hold takes `--motion-hold-duration`, which is 800ms. The motion speed of the theme changes both. A hold never takes less than 400ms, with reduced motion too, so that a click cannot confirm.

::preview name="hold-to-confirm-duration"

## Disabled

`(confirm)` waits for nothing. Set `disabled` while the request it starts runs, so a second hold cannot start another one.

::preview name="hold-to-confirm-disabled"

## Full Width

The button is as wide as its text, and the width moves when the `confirmedLabel` takes its place. With `class="w-full"` it keeps the width of the element around it, and nothing beside it moves.

A text stays on one line. Where it may not fit, write it in a `<span class="truncate">`, which ends it with an ellipsis. Without one the end of the text is cut off.

::preview name="hold-to-confirm-full-width"

## Accessibility

- Write in the text that the button is held, such as "Hold to delete". The text is the name of the button.
- Enter and Space can be held as the pointer can.
- A person who uses a switch, voice control or a screen reader may not be able to hold a button. Give them another way to the same action, such as an item of a menu that opens an [Alert Dialog](/docs/components/alert-dialog).
- A key that is still down after the hold presses nothing more, such as a button of a dialog you open in `(confirm)`.
- Where the action cannot be undone, add `data-agent-confirm="Deletes the project"`. An agent then asks the person before it presses anything in here.

## API Reference

### HoldToConfirm

| Input          | Type                                       | Default           |
| -------------- | ------------------------------------------ | ----------------- |
| `variant`      | `'destructive' \| 'secondary' \| 'outline'` | `'destructive'`   |
| `size`         | `'default' \| 'xs' \| 'sm' \| 'lg'`        | `'default'`       |
| `duration`     | `number \| null`                           | `null`            |
| `disabled`     | `boolean`                                  | `false`           |
| `confirmedLabel` | `string`                                 | -                 |
| `confirmed`    | `boolean`                                  | `false`           |
| `haptics`      | `boolean`                                  | `false`           |
| `class`        | `string`                                   | -                 |

| Output    | Emits  | When                                                             |
| --------- | ------ | ---------------------------------------------------------------- |
| `confirm` | `void` | The button was held to the end                                   |
| `confirmedChange` | `boolean` | It was confirmed, and there is a `confirmedLabel` |

`exportAs` is `t0HoldToConfirm`. `done()` tells whether the `confirmedLabel` is on show, and the element has `data-confirmed` then.

### HoldToConfirmProgress

| Input     | Type               | Default  |
| --------- | ------------------ | -------- |
| `variant` | `'fill' \| 'ring'` | `'fill'` |
| `class`   | `string`           | -        |

It draws `--motion-progress`, a number from 0 to 1 that the button sets while it is held. The fill has a color only then. To change it, add a class such as `class="group-data-holding/button:bg-primary/25"`.
