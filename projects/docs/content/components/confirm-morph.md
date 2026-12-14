---
title: Confirm Morph
description: A button that asks in its own place before it acts.
---

::preview name="confirm-morph"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/confirm-morph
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
npx shadcn@4.24.1 add @t0/auto-size @t0/button @t0/button-group @t0/motion-policy @t0/press
```

::step Copy and paste the following code into your project.

::source name="confirm-morph" title="components/ui/confirm-morph/confirm-morph.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import {
  ConfirmMorph,
  ConfirmMorphActions,
  ConfirmMorphCancel,
  ConfirmMorphConfirm,
  ConfirmMorphQuestion,
  ConfirmMorphTrigger,
} from '@/components/ui/confirm-morph/confirm-morph';
```

```angular-html
<div t0ConfirmMorph (confirm)="remove()">
  <button t0ConfirmMorphTrigger variant="destructive">Delete</button>
  <div t0ConfirmMorphActions>
    <span t0ConfirmMorphQuestion>Sure?</span>
    <button t0ConfirmMorphConfirm>Yes</button>
    <button t0ConfirmMorphCancel>No</button>
  </div>
</div>
```

A press of the trigger shows the question in its place. Only a press of the confirm button emits `confirm`.

Rest it at the end of its row, as the demo does with `justify-between`. The question then grows toward the start, and the cancel button takes the place of the trigger, so a second press in the same place cancels. In the middle of a page, the confirm button would be there. Keep the text of the trigger as short as that of the cancel button.

Use [Hold to Confirm](/docs/components/hold-to-confirm) for one large action that must not happen by accident, and [Alert Dialog](/docs/components/alert-dialog) when a person has to read what will happen.

## Composition

Use the following composition to build a confirm morph:

```text
t0ConfirmMorph
├── t0ConfirmMorphTrigger
└── t0ConfirmMorphActions
    ├── t0ConfirmMorphQuestion
    ├── t0ConfirmMorphConfirm
    └── t0ConfirmMorphCancel
```

The three buttons take the `variant` and the `size` of a [Button](/docs/components/button). The question and the two answers are joined as a [Button Group](/docs/components/button-group).

## In a List

The trigger can be an icon. Give it an `aria-label` that names the row. When the row goes away with the action, move focus to something that stays. Here it is the list, which has `tabindex="-1"`.

::preview name="confirm-morph-icon"

## Sizes

Give the three buttons the same `size`.

::preview name="confirm-morph-sizes"

## Pending

`(confirm)` waits for nothing. Set `disabled` on the trigger while the request it starts runs. With `focusableWhenDisabled` the trigger keeps the focus it gets back.

::preview name="confirm-morph-pending"

## Timeout

Set `timeout` in milliseconds to go back when nobody answers. The time stands still while the pointer is on the question, and a key starts it again. Some people need longer to read and to reach a button, so leave it out where you can.

::preview name="confirm-morph-timeout"

## Full Width

The width moves with the two states. With `class="w-full"` it keeps the width of the element around it, and nothing beside it moves. A question that does not fit ends with an ellipsis, and the buttons stay whole. Nobody should confirm a question they cannot read, so in a narrow place keep it to one or two words.

::preview name="confirm-morph-full-width"

## Accessibility

- Focus goes to the cancel button when the question appears, and back to the trigger after an answer. The question is the name of the group, so a screen reader reads it with the button.
- Escape, a press outside and the Tab key out of the buttons cancel. In a dialog, Escape cancels first and leaves the dialog open.
- The second click of a double click answers nothing. Neither does a key that is still down. A double click on the confirm button confirms once.
- A press on something beside the question reaches it. The question goes away when the press is over.
- Where the action cannot be undone, add `data-agent-confirm="Deletes the project"` to the confirm button. An agent then asks the person before it presses it.

## API Reference

### ConfirmMorph

| Input               | Type      | Default |
| ------------------- | --------- | ------- |
| `confirming`        | `boolean` | -       |
| `defaultConfirming` | `boolean` | `false` |
| `timeout`           | `number`  | `0`     |
| `class`             | `string`  | -       |

| Output                   | Emits                | When                                                             |
| ------------------------ | -------------------- | ---------------------------------------------------------------- |
| `confirm`                | `void`               | The confirm button was pressed                                   |
| `confirmingChange`       | `boolean`            | The question appeared or went away                               |
| `beforeConfirmingChange` | `ConfirmMorphChange` | Before that. `cancel()` on the event leaves it as it is          |

`beforeConfirmingChange` has a `reason`: `trigger-press`, `confirm-press`, `cancel-press`, `escape-key`, `outside-press`, `focus-out`, `timeout` or `imperative`. `confirm` comes even when the app cancels a change with the reason `confirm-press`, so an app can keep the question until its work is done.

`exportAs` is `t0ConfirmMorph`, with `ask()`, `cancel()` and `state().confirming`. The element has `data-confirming` while it asks. A `timeout` of 0 never ends by itself.

### ConfirmMorphTrigger, ConfirmMorphConfirm and ConfirmMorphCancel

| Input                   | Type                                                                                 | Default     |
| ----------------------- | ------------------------------------------------------------------------------------ | ----------- |
| `variant`               | `'default' \| 'secondary' \| 'outline' \| 'ghost' \| 'destructive' \| 'link'`        | see below   |
| `size`                  | `'default' \| 'xs' \| 'sm' \| 'lg' \| 'icon' \| 'icon-xs' \| 'icon-sm' \| 'icon-lg'` | `'default'` |
| `disabled`              | `boolean`                                                                            | `false`     |
| `focusableWhenDisabled` | `boolean`                                                                            | `false`     |
| `class`                 | `string`                                                                             | -           |

`variant` is `'destructive'` on the confirm button and `'outline'` on the other two.

### ConfirmMorphActions and ConfirmMorphQuestion

| Input   | Type     | Default |
| ------- | -------- | ------- |
| `class` | `string` | -       |

The question also takes an `id`, which names the group.
