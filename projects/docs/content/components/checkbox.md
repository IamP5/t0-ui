---
title: Checkbox
description: A control that allows the user to toggle between checked and not checked.
---

::preview name="checkbox-lead" previewClass="h-80"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/checkbox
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
npx shadcn@4.24.1 add @t0/form-touch
```

::step Copy and paste the following code into your project.

::source name="checkbox" title="components/ui/checkbox/checkbox.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { Checkbox } from '@/components/ui/checkbox/checkbox';
```

```angular-html
<button t0Checkbox></button>
```

## Checked State

Use `defaultChecked` for uncontrolled checkboxes, or bind `[(checked)]` to control the state. Pass `"indeterminate"` for the mixed state, which draws a dash.

```ts showLineNumbers
import { Component, signal } from '@angular/core';
import type { CheckedState } from '@ui-sdk/core/checkbox';
import { Checkbox } from '@/components/ui/checkbox/checkbox';

@Component({
  selector: 'app-example',
  imports: [Checkbox],
  template: `<button t0Checkbox [(checked)]="checked"></button>`,
})
export class Example {
  readonly checked = signal<CheckedState>(false);
}
```

## Invalid State

Set `[invalid]="true"` on the `t0Field` around the checkbox. The field sets `data-invalid` on itself and `aria-invalid` on the checkbox, which show the invalid styles.

::preview name="checkbox-invalid"

## Basic

Pair the checkbox with `t0Field` and `t0FieldLabel` for proper layout and labeling. The field names the checkbox after its label, so neither needs an `id` or a `for`.

::preview name="checkbox-basic"

## Description

Use `t0FieldContent` and `t0FieldDescription` for helper text.

::preview name="checkbox-description"

## Disabled

Use the `disabled` input on the `t0Field` to prevent interaction. The field disables the checkbox inside it and sets `data-disabled` on itself for the disabled styles. A checkbox outside a field takes `disabled` itself.

::preview name="checkbox-disabled"

## Group

Use multiple fields to create a checkbox list.

::preview name="checkbox-group"

## Table

::preview name="checkbox-table" previewClass="p-4 md:p-8"

## RTL

To enable RTL support in t0-ui, see the [RTL configuration guide](/docs/rtl).

::preview name="checkbox-rtl" direction="rtl" previewClass="h-80"

## API Reference

### Checkbox

The `t0Checkbox` component goes on a `button` element. It renders a hidden native input that takes part in the form, and draws a check, or a dash while indeterminate. The mark is drawn from its start side. With reduced motion it fades in, and at the motion level `none` it is there at once.

| Input            | Type                         | Default |
| ---------------- | ---------------------------- | ------- |
| `checked`        | `boolean \| "indeterminate"` | -       |
| `defaultChecked` | `boolean \| "indeterminate"` | `false` |
| `disabled`       | `boolean`                    | `false` |
| `readOnly`       | `boolean`                    | `false` |
| `required`       | `boolean`                    | `false` |
| `name`           | `string`                     | -       |
| `value`          | `string`                     | -       |
| `form`           | `string`                     | -       |
| `parent`         | `boolean`                    | `false` |
| `controller`     | `CheckboxController`         | -       |
| `class`          | `string`                     | -       |

| Output                  | Type                    |
| ----------------------- | ----------------------- |
| `(checkedChange)`       | `CheckedState`          |
| `(beforeCheckedChange)` | `CheckboxCheckedChange` |
| `(touch)`               | `void`                  |

`(beforeCheckedChange)` runs before a change: `$event.reason` says why, and `$event.cancel()` keeps the current value. `(touch)` fires when focus leaves the checkbox, so a Signal Forms `[formField]` marks its field touched. The checkbox does not support `[formControl]` or `ngModel`.
