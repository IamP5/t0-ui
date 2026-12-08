---
title: Input
description: A text input component for forms and user data entry with built-in styling and accessibility features.
---

::preview name="input" previewClass="*:*:max-w-xs"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/input
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @ui-sdk/angular@0.1.0-beta.24 @ui-sdk/core@0.1.0-beta.24 clsx tailwind-merge
```

::step Install the required t0-ui dependencies:

```bash
npx shadcn@4.24.1 add @t0/form-touch
```

::step Copy and paste the following code into your project.

::source name="input" title="components/ui/input/input.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { Input } from '@/components/ui/input/input';
```

```angular-html
<input t0Input />
```

The `t0Input` directive goes on an `input` element. Every native attribute, such as `type` and `placeholder`, stays on the element. It takes `value`, `defaultValue`, `disabled`, `readOnly` and `required`, and emits `(valueChange)` with the new value. Bind the value both ways with `[(value)]`. `(beforeValueChange)` comes first, with the reason for the change and a `cancel()` that keeps the text as it was.

With `[formControl]`, every typed edit reaches the control, even one that `(beforeValueChange)` cancels. To refuse edits, use Signal Forms with `[formField]`, or bind `[value]` and `(valueChange)`.

## Basic

::preview name="input-basic" previewClass="*:*:max-w-xs"

## Field

Use `t0Field`, `t0FieldLabel`, and `t0FieldDescription` to create an input with a label and description. The field names the input after its label and describes it with the description, so you write no `id` or `for`.

::preview name="input-field" previewClass="*:*:max-w-xs"

## Field Group

Use `t0FieldGroup` to show multiple `t0Field` blocks and to build forms.

::preview name="input-fieldgroup" previewClass="*:*:max-w-xs"

## Disabled

Set `disabled` on the `t0Field` to disable its input. The field gets the `data-disabled` attribute, which dims its label. `disabled` on the input alone disables only the input.

::preview name="input-disabled" previewClass="*:*:max-w-xs"

## Invalid

Set `[invalid]="true"` on the `t0Field` to mark the input as invalid. The input gets `aria-invalid` and the field gets the `data-invalid` attribute, which styles both. Leave `invalid` out to show the browser's own validation once a submit finds the field invalid.

::preview name="input-invalid" previewClass="*:*:max-w-xs"

## File

Use `type="file"` to create a file input.

::preview name="input-file" previewClass="*:*:max-w-xs"

## Inline

Use `t0Field` with `orientation="horizontal"` to create an inline input. Pair with `t0Button` to create a search input with a button.

::preview name="input-inline" previewClass="*:*:max-w-xs"

## Grid

Use a grid layout to place multiple inputs side by side.

::preview name="input-grid" previewClass="p-6"

## Required

Use the `required` attribute to indicate required inputs.

::preview name="input-required" previewClass="*:*:max-w-xs"

## Badge

Use `t0Badge` in the label to highlight a recommended field.

::preview name="input-badge" previewClass="*:*:max-w-xs"

## Input Group

To add icons, text, or buttons inside an input, use the `t0InputGroup` directive. See the [Input Group](/docs/components/input-group) component for more examples.

::preview name="input-input-group" previewClass="*:*:max-w-xs"

## Button Group

To add buttons to an input, use the `t0ButtonGroup` directive. See the [Button Group](/docs/components/button-group) component for more examples.

::preview name="input-button-group" previewClass="*:*:max-w-xs"

## Form

A full form example with multiple inputs, a select, and a button.

::preview name="input-form" previewClass="h-[32rem]"

## RTL

To enable RTL support in t0-ui, see the [RTL configuration guide](/docs/rtl).

::preview name="input-rtl" direction="rtl" previewClass="*:*:max-w-xs"
