---
title: Hold to Confirm
description: A button that acts once it is held down, and asks for a second press when it is not.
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
<div t0HoldToConfirm question="Delete the project?" (confirm)="remove()">
  <span t0HoldToConfirmProgress></span>
  Hold to delete
</div>
```

Hold the button with a pointer, or with Enter or Space, until it is full. Letting go early, moving the pointer away and Escape stop it.

A click, a tap or one press of a key is too short for a hold. The button then shows Cancel and Confirm in its place, and `(confirm)` comes from the second press. So there is a way for a person who uses a switch, voice control or a screen reader, and for one who cannot keep a key down.

## Composition

Use the following composition to build a hold-to-confirm button:

```text
t0HoldToConfirm
└── t0HoldToConfirmProgress
```

`t0HoldToConfirm` goes on a `div` or a `span` and not on a `button`, because it draws the buttons itself. What you put in it is the content of the button that is held.

## Ring

Set `variant="ring"` on the progress to draw it as an icon beside the text.

::preview name="hold-to-confirm-ring"

## Variants

The button that is held and the one that confirms have the look of a Button of the same `variant`.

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

The button is as wide as its text, and the width moves when Cancel and Confirm take its place. With `class="w-full"` it keeps the width of the element around it, and nothing beside it moves.

A text stays on one line. Where it does not fit, Cancel and Confirm end it with an ellipsis. For the same on the button that is held, write its text in a `<span class="truncate">`. Without one the end of the text is cut off.

::preview name="hold-to-confirm-full-width"

## Accessibility

- Write in the text that the button is held, such as "Hold to delete". The text is the name of the button.
- Set `question` to what is asked, such as "Delete the project?". It is not drawn. A screen reader reads it as the name of the group when focus comes to Cancel.
- Focus goes to Cancel after a short press, and back to the button after an answer. Escape, a press outside and the Tab key out of the two buttons cancel. In a dialog, Escape cancels first and leaves the dialog open.
- The second click of a double click does not confirm. A key that is still down after the answer presses nothing more, such as a button of a dialog you open in `(confirm)`.
- Where the action cannot be undone, add `data-agent-confirm="Deletes the project"`. An agent then asks the person before it presses anything in here.

## API Reference

### HoldToConfirm

| Input          | Type                                       | Default           |
| -------------- | ------------------------------------------ | ----------------- |
| `variant`      | `'destructive' \| 'secondary' \| 'outline'` | `'destructive'`   |
| `size`         | `'default' \| 'xs' \| 'sm' \| 'lg'`        | `'default'`       |
| `duration`     | `number \| null`                           | `null`            |
| `disabled`     | `boolean`                                  | `false`           |
| `confirmLabel` | `string`                                   | `'Confirm'`       |
| `cancelLabel`  | `string`                                   | `'Cancel'`        |
| `question`     | `string`                                   | `'Are you sure?'` |
| `class`        | `string`                                   | -                 |

| Output    | Emits  | When                                                             |
| --------- | ------ | ---------------------------------------------------------------- |
| `confirm` | `void` | The button was held to the end, or Confirm was pressed           |
| `cancel`  | `void` | A person left the question with Cancel, Escape, or focus elsewhere |

Letting go early does not emit `cancel`. It shows the question.

`exportAs` is `t0HoldToConfirm`, and `armed()` tells whether Cancel and Confirm are on show. The element has `data-armed` then.

### HoldToConfirmProgress

| Input     | Type               | Default  |
| --------- | ------------------ | -------- |
| `variant` | `'fill' \| 'ring'` | `'fill'` |
| `class`   | `string`           | -        |

It draws `--motion-progress`, a number from 0 to 1 that the button sets while it is held. The fill has a color only then. To change it, add a class such as `class="group-data-holding/button:bg-primary/25"`.
