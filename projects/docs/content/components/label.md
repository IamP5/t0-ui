---
title: Label
description: Renders an accessible label associated with controls.
---

::preview name="label"

:::callout
For form fields, use the [Field](/docs/components/field) component which includes built-in label, description, and error handling.
:::

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/label
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @ui-sdk/angular@0.1.0-beta.24 @ui-sdk/core@0.1.0-beta.24 clsx tailwind-merge
```

::step Copy and paste the following code into your project.

::source name="label" title="components/ui/label/label.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { Label } from '@/components/ui/label/label';
```

```angular-html
<label t0Label for="email">Your email address</label>
```

The `t0Label` directive goes on a `label` element. Point `for` at the control's `id`, or put the control inside the label. `for` also names a control that a native label cannot reach, such as a radio group or a slider, and a press on the label activates it.

## Label in Field

For form fields, use the [Field](/docs/components/field) component which includes built-in `t0FieldLabel`, `t0FieldDescription`, and `t0FieldError` parts. Inside a `t0Field`, the field names its control after its label, so neither needs an `id` or a `for`.

```angular-html
<div t0Field>
  <label t0FieldLabel>Your email address</label>
  <input t0Input />
</div>
```

::preview name="field" previewClass="h-[44rem]"

## RTL

To enable RTL support in t0-ui, see the [RTL configuration guide](/docs/rtl).

::preview name="label-rtl" direction="rtl"

## API Reference

### Label

The `t0Label` directive goes on a `label` element and wraps ui-sdk's label. It sets `data-slot="label"`. Every native attribute, such as `for`, stays on the element.

| Input   | Type      | Default |
| ------- | --------- | ------- |
| `class` | `string`  | -       |
| `debug` | `boolean` | -       |

`debug` logs every state change of the label to the console in development builds.

The label dims next to a disabled control in three cases: inside a disabled `t0Field`, when it wraps a disabled control, and when the control has the `peer` class and comes before the label.
