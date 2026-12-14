---
title: Stepper
description: A flow in numbered steps, such as a checkout or a setup, with the content of one step at a time.
---

::preview name="stepper" previewClass="h-auto"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/stepper
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @lucide/angular @ui-sdk/angular@0.1.0-beta.25 @ui-sdk/core@0.1.0-beta.25 clsx tailwind-merge
```

::step Install the required t0-ui dependencies:

```bash
npx shadcn@4.24.1 add @t0/auto-size
```

::step Copy and paste the following code into your project.

::source name="stepper" title="components/ui/stepper/stepper.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import {
  Stepper,
  StepperContent,
  StepperContents,
  StepperDescription,
  StepperIndicator,
  StepperItem,
  StepperList,
  StepperSeparator,
  StepperTitle,
  StepperTrigger,
} from '@/components/ui/stepper/stepper';
```

```angular-html
<div t0Stepper #stepper="t0Stepper" aria-label="Checkout">
  <ol t0StepperList>
    <li t0StepperItem value="cart">
      <button t0StepperTrigger>
        <span t0StepperIndicator></span>
        <span t0StepperTitle>Cart</span>
        <span t0StepperDescription>Two items</span>
      </button>
      <span t0StepperSeparator></span>
    </li>
    <li t0StepperItem value="payment">
      <button t0StepperTrigger>
        <span t0StepperIndicator></span>
        <span t0StepperTitle>Payment</span>
      </button>
      <span t0StepperSeparator></span>
    </li>
  </ol>
  <div t0StepperContents>
    <div t0StepperContent value="cart">Two items.</div>
    <div t0StepperContent value="payment">Card or bank.</div>
  </div>
  <button (click)="stepper.next()">Next</button>
</div>
```

The first step that is not disabled shows at first. Set `defaultValue` to start on another one, or bind `[(value)]` to own the step. A step is complete once the flow is past it. Its number gives way to a check, and its separator fills.

Every content stays on the page while another one shows, so what a person typed is still there when they go back.

For progress that nobody presses, such as the state of an order, use [Timeline](/docs/components/timeline). For a list of questions, use [Questionnaire](/docs/components/questionnaire). For views that have no order, use [Tabs](/docs/components/tabs).

## Composition

Use the following composition to build a stepper:

```text
t0Stepper
├── t0StepperList
│   └── t0StepperItem
│       ├── t0StepperTrigger
│       │   ├── t0StepperIndicator
│       │   ├── t0StepperTitle
│       │   └── t0StepperDescription
│       └── t0StepperSeparator
└── t0StepperContents
    └── t0StepperContent
```

Write a separator in every item. The one of the last item does not show. Without `t0StepperContents` around the contents, the height changes at once.

## Linear

Set `linear` to keep a person from choosing a step before the ones in front of it are complete. They can always go back. `linear` does not hold back your own buttons, so check the step first and then set `value`.

When the flow is past the last step, set `value` to one that no step has. Every step is then complete, and the content with that value shows. Give that content an `aria-label`, because it has no title to take its name from. A screen reader hears it when the flow ends.

::preview name="stepper-linear" previewClass="h-auto"

## Vertical

Set `orientation="vertical"` to put the steps in a column beside the content. The up and down arrow keys move between them. Use it for more than five steps and for titles longer than two words, which break inside a word when a row has no room. Give the list a width, and stack the two on a small screen with `class="flex-col sm:flex-row"`.

::preview name="stepper-vertical" previewClass="h-auto"

## Status

Set `complete` on an item to say yourself whether a step is done, for a flow that people fill in any order. Set `invalid` on a step that has to be looked at again, and say what is wrong in its description. Set `disabled` on a step that nobody can go to. `next()` and `previous()` pass over it.

::preview name="stepper-status" previewClass="h-auto"

## Icons

Put an icon in `t0StepperIndicator` to show it in place of the number. The check and the `!` still take its place.

```angular-html
<span t0StepperIndicator><svg lucideTruck /></span>
```

## Size

The markers and the separators read the size of a marker from `--stepper-marker`. Set it on the stepper.

```angular-html
<div t0Stepper aria-label="Checkout" class="[--stepper-marker:--spacing(10)]">
```

## Accessibility

- Give the stepper an `aria-label` or an `aria-labelledby`. Each content takes its name from the title of its step.
- The steps are one tab stop. The arrow keys, Home and End move focus between them, and Enter or Space shows the step in focus.
- The current step has `aria-current="step"`. A step out of reach has `aria-disabled`, and a person can still reach it with the arrow keys and read it.
- When the button that was pressed is inside the content that goes away, focus moves to the new content. In every other case focus stays, and a screen reader hears which step shows. Change or translate that text with `announcement`, `completeLabel` and `invalidLabel`.
- In a narrow list, the descriptions of a horizontal stepper are hidden from the eye and are still read. The description of an invalid step stays, because it says what is wrong.

## API Reference

### Stepper

The `t0Stepper` directive goes on any element.

| Input             | Type                                                  | Default                |
| ----------------- | ----------------------------------------------------- | ---------------------- |
| `value`           | `string`                                              | -                      |
| `defaultValue`    | `string`                                              | -                      |
| `orientation`     | `"horizontal" \| "vertical"`                          | `"horizontal"`         |
| `linear`          | `boolean`                                             | `false`                |
| `completeLabel`   | `string`                                              | `"Completed"`          |
| `invalidLabel`    | `string`                                              | `"Needs attention"`    |
| `announcement`    | `(progress: StepperProgress, title: string) => string` | `Step 2 of 4: Payment` |
| `class`           | `string`                                              | -                      |

An `announcement` that returns an empty text says nothing. When the flow has ended, `progress.ended` is true and `title` is the `aria-label` of the content that shows, which is what is said without an `announcement`.

| Output                | Type                          |
| --------------------- | ----------------------------- |
| `(valueChange)`       | `string`                      |
| `(beforeValueChange)` | `{ value, reason, cancel() }` |

`reason` is `"item-press"`, `"next-press"`, `"previous-press"` or `"imperative"`. Call `cancel()` to stay on the step.

Export it with `#stepper="t0Stepper"` to use these from the template:

| Member       | What it does                                                                                        |
| ------------ | --------------------------------------------------------------------------------------------------- |
| `next()`     | Shows the next step that is not disabled. It does nothing on the last one                           |
| `previous()` | Shows the step before, and the last step when the flow has ended                                    |
| `goTo(value)` | Shows any step, also one that `linear` keeps from a person, or ends the flow                       |
| `state()`    | `{ value, current, total, first, last, ended }`. `current` counts from 1                            |

### StepperList

The `t0StepperList` directive goes on an `ol` element.

| Input   | Type     | Default |
| ------- | -------- | ------- |
| `class` | `string` | -       |

### StepperItem

The `t0StepperItem` directive goes on a `li` element.

| Input      | Type      | Default                          |
| ---------- | --------- | -------------------------------- |
| `value`    | `string`  | required                         |
| `complete` | `boolean` | whether the flow is past the step |
| `invalid`  | `boolean` | `false`                          |
| `disabled` | `boolean` | `false`                          |
| `class`    | `string`  | -                                |

An invalid step is never complete. The item and the parts in it have `data-current`, `data-complete`, `data-upcoming`, `data-invalid` and `data-disabled` to style them by.

### StepperTrigger

The `t0StepperTrigger` component goes on a `button` element inside an item. It takes a `class`. With no title in it, give it an `aria-label`.

### StepperIndicator

The `t0StepperIndicator` component goes on a `span` element inside the trigger. It takes a `class`. It shows the number of the step or what you put in it, a check when the step is complete, and a `!` when it is invalid.

### StepperSeparator

The `t0StepperSeparator` component goes on a `span` element after the trigger. It takes a `class`.

### StepperTitle

The `t0StepperTitle` directive goes on a `span` element inside the trigger. It takes a `class`.

### StepperDescription

The `t0StepperDescription` directive goes on a `span` element inside the trigger. It takes a `class`.

### StepperContents

The `t0StepperContents` component goes around the contents. It moves its height to that of the content on show. It takes a `class`.

### StepperContent

The `t0StepperContent` directive goes on any element, such as a `form`.

| Input   | Type     | Default  |
| ------- | -------- | -------- |
| `value` | `string` | required |
| `class` | `string` | -        |
