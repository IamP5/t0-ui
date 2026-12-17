---
title: Field
description: Combine labels, controls, and help text to compose accessible form fields and grouped inputs.
---

::preview name="field" previewClass="h-[800px] p-6 md:h-[850px]"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/field
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @ui-sdk/angular@0.1.0-beta.25 @ui-sdk/core@0.1.0-beta.25 class-variance-authority clsx tailwind-merge
```

::step Install the required t0-ui dependencies:

```bash
npx shadcn@4.24.1 add @t0/separator
```

::step Copy and paste the following code into your project.

::source name="field" title="components/ui/field/field.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts showLineNumbers
import {
  Field,
  FieldContent,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
  FieldTitle,
} from '@/components/ui/field/field';
```

```angular-html showLineNumbers
<fieldset t0FieldSet>
  <legend t0FieldLegend>Profile</legend>
  <p t0FieldDescription>This appears on invoices and emails.</p>
  <div t0FieldGroup>
    <div t0Field>
      <label t0FieldLabel>Full name</label>
      <input t0Input autocomplete="off" placeholder="Evil Rabbit" />
      <p t0FieldDescription>This appears on invoices and emails.</p>
    </div>
    <div t0Field [invalid]="true">
      <label t0FieldLabel>Username</label>
      <input t0Input autocomplete="off" />
      <p t0FieldError>Choose another username.</p>
    </div>
    <div t0Field orientation="horizontal">
      <button t0Switch></button>
      <label t0FieldLabel>Subscribe to the newsletter</label>
    </div>
  </div>
</fieldset>
```

The field connects the control inside it to its label, description and error, so you write no `id`, `for` or `aria-describedby`.

## Composition

### Field

A single control with label, helper text, and validation.

```text
t0Field
├── t0FieldLabel
├── t0Input / t0Textarea / t0Switch / t0Select
├── t0FieldDescription
└── t0FieldError
```

### FieldGroup

Related fields in one group. Use `t0FieldSeparator` between sections when needed.

```text
t0FieldGroup
├── t0Field
│   ├── t0FieldLabel
│   ├── t0Input / t0Textarea / t0Switch / t0Select
│   ├── t0FieldDescription
│   └── t0FieldError
├── t0FieldSeparator
└── t0Field
    ├── t0FieldLabel
    └── t0Input / t0Textarea / t0Switch / t0Select
```

### FieldSet

Semantic grouping with a legend and description, usually containing a `t0FieldGroup`.

```text
t0FieldSet
├── t0FieldLegend
├── t0FieldDescription
└── t0FieldGroup
    ├── t0Field
    │   ├── t0FieldLabel
    │   ├── t0Input / t0Textarea / t0Switch / t0Select
    │   ├── t0FieldDescription
    │   └── t0FieldError
    └── t0Field
        ├── t0FieldLabel
        └── t0Input / t0Textarea / t0Switch / t0Select
```

## Anatomy

The `Field` family is designed for composing accessible forms. A typical field is structured as follows:

```angular-html showLineNumbers
<div t0Field>
  <label t0FieldLabel>Label</label>
  <!-- t0Input, t0Select, t0Switch, etc. -->
  <p t0FieldDescription>Optional helper text.</p>
  <p t0FieldError>Validation message.</p>
</div>
```

- `t0Field` is the core wrapper for a single field.
- `t0FieldContent` is a flex column that groups label and description. Not required if you have no description.
- Wrap related fields with `t0FieldGroup`, and use `t0FieldSet` with `t0FieldLegend` for semantic grouping.

## Form

See the [Forms](/docs/forms) documentation for building forms with the `Field` part and [Signal Forms](/docs/forms/signal-forms) or [Reactive Forms](/docs/forms/reactive-forms).

## Input

::preview name="field-input"

## Textarea

::preview name="field-textarea"

## Select

::preview name="field-select"

## Slider

::preview name="field-slider"

## Fieldset

::preview name="field-fieldset"

## Checkbox

::preview name="field-checkbox" previewClass="h-[32rem]"

## Radio

::preview name="field-radio"

## Switch

::preview name="field-switch"

## Choice Card

Wrap `t0Field` inside `label[t0FieldLabel]` to create selectable field groups. A click anywhere on the card selects its control. This works with `t0Radio`, `t0Checkbox` and `t0Switch`.

::preview name="field-choice-card" previewClass="h-96"

## Field Group

Stack `t0Field` blocks with `t0FieldGroup`. Add `t0FieldSeparator` to divide them.

::preview name="field-group" previewClass="h-96"

## RTL

To enable RTL support in t0-ui, see the [RTL configuration guide](/docs/rtl).

::preview name="field-rtl" direction="rtl" previewClass="h-auto p-6"

## Responsive Layout

- **Vertical fields:** Default orientation stacks label, control, and helper text, ideal for mobile-first layouts.
- **Horizontal fields:** Set `orientation="horizontal"` on `t0Field` to align the label and control side-by-side. Pair with `t0FieldContent` to keep descriptions aligned.
- **Responsive fields:** Set `orientation="responsive"` for automatic column layouts inside container-aware parents. `t0FieldGroup` is the `@container/field-group` container, so a responsive field inside it switches to a row once the group is at least 28rem wide.

::preview name="field-responsive" previewClass="h-[650px] p-6 md:h-[500px] md:p-10"

## Validation and Errors

- Set `[invalid]="true"` on `t0Field` to switch the entire block into an error state. The field sets `data-invalid` on itself and its parts.
- The field sets `aria-invalid` on its control for assistive technologies, so you do not write it.
- Render `t0FieldError` immediately after the control or inside `t0FieldContent` to keep error messages aligned with the field. It shows only while the field is invalid.

```angular-html showLineNumbers {1}
<div t0Field [invalid]="true">
  <label t0FieldLabel>Email</label>
  <input t0Input type="email" />
  <p t0FieldError>Enter a valid email address.</p>
</div>
```

Leave `invalid` out to show the browser's own validation once a submit finds the field invalid. An empty `t0FieldError` then shows the browser's message.

## Shake

Bind `shake` to a count and raise it each time your code refuses the value. The control shakes once for each new count, also when the same value is refused twice. The label and the messages stay still.

::preview name="field-shake"

- A boolean works too. It shakes when it changes to `true`.
- The shake lasts as long as `--motion-duration-slower` and is as wide as `--motion-distance-sm`. Set `--motion-shake-distance` on the control to change the width.
- With reduced motion, or with the motion level at `none`, nothing moves. Set `invalid` as well, so the color and the message say what is wrong.
- The shake moves the direct child of `t0Field` that holds the control. A child with a `t0FieldLabel` in it, such as a label beside a link, stays still.

`t0FieldError` fades in and slides down a few pixels when it shows. An error that is there when the page loads does not move.

## Accessibility

- `t0FieldSet` and `t0FieldLegend` keep related controls grouped for keyboard and assistive tech users.
- `t0FieldLabel` names the control of its field, and `t0FieldDescription` and a shown `t0FieldError` describe it. `t0Field` has no `role="group"`: group fields with `t0FieldSet`, which its legend names.
- Apply `t0FieldSeparator` sparingly to ensure screen readers encounter clear section boundaries.

## API Reference

### FieldSet

The `t0FieldSet` directive goes on a `fieldset` element and renders a semantic group with spacing presets.

| Input      | Type      | Default |
| ---------- | --------- | ------- |
| `disabled` | `boolean` | `false` |
| `class`    | `string`  | -       |

`disabled` disables every control inside the set, except those in its legend.

```angular-html
<fieldset t0FieldSet>
  <legend t0FieldLegend>Delivery</legend>
  <div t0FieldGroup><!-- Fields --></div>
</fieldset>
```

### FieldLegend

The `t0FieldLegend` directive goes on the `legend` element of a `t0FieldSet`. Switch to the `label` variant to align with label sizing.

| Input     | Type                  | Default    |
| --------- | --------------------- | ---------- |
| `variant` | `"legend" \| "label"` | `"legend"` |
| `class`   | `string`              | -          |

```angular-html
<legend t0FieldLegend variant="label">Notification Preferences</legend>
```

The `t0FieldLegend` has two variants: `legend` and `label`. The `label` variant applies label sizing and alignment. Handy if you have a nested `t0FieldSet`.

### FieldGroup

Layout wrapper that stacks `t0Field` blocks. It is the `@container/field-group` container that responsive fields read.

| Input   | Type     | Default |
| ------- | -------- | ------- |
| `class` | `string` | -       |

```angular-html
<div t0FieldGroup>
  <div t0Field><!-- ... --></div>
  <div t0Field><!-- ... --></div>
</div>
```

### Field

The core wrapper for a single field. Provides orientation control, invalid state styling, and spacing.

| Input         | Type                                         | Default      |
| ------------- | -------------------------------------------- | ------------ |
| `orientation` | `"vertical" \| "horizontal" \| "responsive"` | `"vertical"` |
| `invalid`     | `boolean`                                    | -            |
| `disabled`    | `boolean`                                    | `false`      |
| `name`        | `string`                                     | -            |
| `shake`       | `boolean \| number`                          | `false`      |
| `class`       | `string`                                     | -            |

`invalid` shows the field as invalid when your code decides; leave it out for the browser's own validation. `disabled` disables the control and marks every part with `data-disabled`. `name` is the name the control submits under when it sets none of its own. `shake` shakes the control once each time it changes to `true` or to another number than 0. Its first value does not.

```angular-html
<div t0Field orientation="horizontal">
  <label t0FieldLabel>Remember me</label>
  <button t0Switch></button>
</div>
```

### FieldContent

Flex column that groups label and descriptions when they sit beside the control. Not required if you have no description.

| Input   | Type     | Default |
| ------- | -------- | ------- |
| `class` | `string` | -       |

```angular-html
<div t0Field orientation="horizontal">
  <button t0Checkbox></button>
  <div t0FieldContent>
    <label t0FieldLabel>Notifications</label>
    <p t0FieldDescription>Email, SMS, and push options.</p>
  </div>
</div>
```

### FieldLabel

The `t0FieldLabel` directive goes on a `label` element. It names the control of its field, so it needs no `for`. Wrapped around a whole `t0Field`, it draws a choice card.

| Input   | Type     | Default |
| ------- | -------- | ------- |
| `class` | `string` | -       |

```angular-html
<label t0FieldLabel>Email</label>
```

### FieldTitle

Renders a title with label styling inside `t0FieldContent`.

| Input   | Type     | Default |
| ------- | -------- | ------- |
| `class` | `string` | -       |

```angular-html
<div t0FieldContent>
  <div t0FieldTitle>Enable Touch ID</div>
  <p t0FieldDescription>Unlock your device faster.</p>
</div>
```

### FieldDescription

Helper text slot that automatically balances long lines in horizontal layouts. Inside a field it describes the control; right inside a `t0FieldSet` it describes the set.

| Input   | Type     | Default |
| ------- | -------- | ------- |
| `class` | `string` | -       |

```angular-html
<p t0FieldDescription>We never share your email with anyone.</p>
```

### FieldSeparator

Visual divider to separate sections inside a `t0FieldGroup`. Accepts optional inline content.

| Input   | Type     | Default |
| ------- | -------- | ------- |
| `class` | `string` | -       |

```angular-html
<div t0FieldSeparator>Or continue with</div>
```

### FieldError

Accessible error container. Write the message as its content. It shows only while the field is invalid and not disabled.

| Input   | Type                       | Default |
| ------- | -------------------------- | ------- |
| `match` | `boolean \| ValidityKey`   | -       |
| `class` | `string`                   | -       |

`match` says when the error shows: `true` always, `false` never, and a validity flag such as `"valueMissing"` only for that problem of the browser's own validation. Without it, any problem shows it. An empty `t0FieldError` shows the browser's message.

```angular-html
<p t0FieldError match="valueMissing">Enter a username.</p>
```

`t0FieldError` has no `errors` input, unlike shadcn/ui's `FieldError`. For several messages, such as the `errors()` of a Signal Forms field, write the list as its content:

```angular-html showLineNumbers
<div t0FieldError>
  <ul class="ml-4 flex list-disc flex-col gap-1">
    @for (error of profile.username().errors(); track error.kind) {
      <li>{{ error.message }}</li>
    }
  </ul>
</div>
```

### FieldControl

The `t0FieldControl` directive connects a native control that t0-ui does not ship, such as a `select`, to its field. An agent cannot fill it, so use a t0-ui control where there is one.

```angular-html
<div t0Field>
  <label t0FieldLabel>Department</label>
  <select t0FieldControl name="department">
    <option value="design">Design</option>
  </select>
</div>
```
