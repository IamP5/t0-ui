---
title: Radio Group
description: A set of checkable buttons—known as radio buttons—where no more than one of the buttons can be checked at a time.
links:
  doc: https://ui-sdk.dev/docs/components/radio
  api: https://ui-sdk.dev/docs/components/radio#api-reference
---

::preview name="radio-group"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/radio-group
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
npx shadcn@4.24.1 add @t0/form-touch @t0/highlight
```

::step Copy and paste the following code into your project.

::source name="radio-group" title="components/ui/radio-group/radio-group.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { Label } from '@/components/ui/label/label';
import { Radio, RadioGroup } from '@/components/ui/radio-group/radio-group';
```

```angular-html showLineNumbers
<div t0RadioGroup aria-label="Options" defaultValue="option-one">
  <div class="flex items-center gap-3">
    <button t0Radio value="option-one" id="option-one"></button>
    <label t0Label for="option-one">Option One</label>
  </div>
  <div class="flex items-center gap-3">
    <button t0Radio value="option-two" id="option-two"></button>
    <label t0Label for="option-two">Option Two</label>
  </div>
</div>
```

## Composition

Use the following composition to build a `t0RadioGroup`:

```text
t0RadioGroup
├── t0RadioGroupIndicator
├── t0Radio
└── t0Radio
```

The indicator is optional. See [Indicator](#indicator).

## Description

Radio group items with a description using the `t0Field` component. Each `t0Field` names its radio after its label and describes it with the description, so neither needs an `id` or a `for`.

::preview name="radio-group-description"

## Choice Card

Use `t0FieldLabel` to wrap the entire `t0Field` for a clickable card-style selection.

::preview name="radio-group-choice-card" previewClass="h-96"

## Fieldset

Use `t0FieldSet` and `t0FieldLegend` to group radio items with a label and description.

::preview name="radio-group-fieldset"

## Disabled

Use the `disabled` input on a `t0Field` to disable the radio inside it, or on `t0RadioGroup` to disable all items. A radio outside a field takes `disabled` itself.

::preview name="radio-group-disabled"

## Invalid

Set `[invalid]="true"` on the `t0Field` around each radio. The field sets `data-invalid` on itself and `aria-invalid` on its radio, which show the validation styles. An invalid field around the whole group marks the group, and the radios keep their normal border.

::preview name="radio-group-invalid"

## Indicator

Add a `t0RadioGroupIndicator` as the first child of a group of choice cards. It draws a ring around the chosen card, and glides when another one is chosen. With reduced motion, or with the motion level at `none`, it does not glide. The `motion-effects` class fades the background of a card while the ring is on its way.

::preview name="radio-group-indicator" previewClass="h-96"

## RTL

To enable RTL support in t0-ui, see the [RTL configuration guide](/docs/rtl).

::preview name="radio-group-rtl" direction="rtl"

## API Reference

### RadioGroup

The `t0RadioGroup` directive goes on the element that holds the radios. It gives the group one tab stop, moves between radios with the arrow keys, and each radio renders a hidden native radio, so the group takes part in forms. Name the group with `aria-label` or a `t0Field` and `t0FieldLabel` around it.

| Input          | Type                    | Default |
| -------------- | ----------------------- | ------- |
| `value`        | `string \| null`        | -       |
| `defaultValue` | `string \| null`        | `null`  |
| `disabled`     | `boolean`               | `false` |
| `readOnly`     | `boolean`               | `false` |
| `required`     | `boolean`               | `false` |
| `name`         | `string`                | -       |
| `form`         | `string`                | -       |
| `loop`         | `boolean`               | `true`  |
| `controller`   | `RadioGroupController`  | -       |
| `class`        | `ClassValue`            | -       |

| Output                | Type                    |
| --------------------- | ----------------------- |
| `(valueChange)`       | `string \| null`        |
| `(beforeValueChange)` | `RadioGroupValueChange` |
| `(touch)`             | `void`                  |

Use `defaultValue` for an uncontrolled group, or bind `[(value)]` to control it. `(beforeValueChange)` runs before a change: `$event.reason` says why, and `$event.cancel()` keeps the current value. `(touch)` fires when focus leaves the group, not when it moves from one radio to the next, so a Signal Forms `[formField]` marks its field touched. The group does not support `[formControl]` or `ngModel`.

### Radio

The `t0Radio` component goes on a `button` element inside a `t0RadioGroup`. It is shadcn's `RadioGroupItem`, and draws a dot while checked.

| Input      | Type         | Default |
| ---------- | ------------ | ------- |
| `value`    | `string`     | -       |
| `disabled` | `boolean`    | `false` |
| `class`    | `ClassValue` | -       |

`value` is required.

### RadioGroupIndicator

The `t0RadioGroupIndicator` directive goes on an empty `span`, the first child of a `t0RadioGroup`. shadcn/ui has no such part.

| Input   | Type         | Default |
| ------- | ------------ | ------- |
| `class` | `ClassValue` | -       |

A card is a `label` around a radio, such as `t0FieldLabel`. The ring takes its place, its size and its corners from the card. It needs a label around each radio: next to radios with their label beside them it stays hidden. Use `class` for another ring, such as `class="border-2 border-ring"`.

See the [ui-sdk Radio](https://ui-sdk.dev/docs/components/radio#api-reference) documentation for the rest.
