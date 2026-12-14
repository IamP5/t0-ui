---
title: Switch
description: A control that allows the user to toggle between checked and not checked.
links:
  doc: https://ui-sdk.dev/docs/components/switch
  api: https://ui-sdk.dev/docs/components/switch#api-reference
---

::preview name="switch"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/switch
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
npx shadcn@4.24.1 add @t0/form-touch
```

::step Copy and paste the following code into your project.

::source name="switch" title="components/ui/switch/switch.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { Switch } from '@/components/ui/switch/switch';
```

```angular-html
<button t0Switch></button>
```

## Description

Put the label and a `t0FieldDescription` in a `t0FieldContent` beside the switch. The `t0Field` around them names the switch after its label and describes it with the description, so neither needs an `id` or a `for`.

::preview name="switch-description"

## Choice Card

Card-style selection where `t0FieldLabel` wraps the entire `t0Field` for a clickable card pattern.

::preview name="switch-choice-card"

## Disabled

Use the `disabled` input on the `t0Field` to disable the switch inside it. The field also sets `data-disabled` on itself for the disabled styles. A switch outside a field takes `disabled` itself.

::preview name="switch-disabled"

## Invalid

Set `[invalid]="true"` on the `t0Field` around the switch. The field sets `data-invalid` on itself and `aria-invalid` on the switch, which show the invalid styles.

::preview name="switch-invalid"

## Size

Use the `size` input to change the size of the switch.

::preview name="switch-sizes"

## RTL

To enable RTL support in t0-ui, see the [RTL configuration guide](/docs/rtl).

::preview name="switch-rtl" direction="rtl"

## API Reference

### Switch

The `t0Switch` component goes on a `button` element and draws its thumb inside it. It renders a hidden native input that takes part in the form. A click or Space turns it on and off. Enter does not: it submits the switch's form, as ui-sdk's Switch does. The thumb stretches while the switch is pressed, and not with reduced motion or at the motion level `none`.

| Input            | Type                   | Default     |
| ---------------- | ---------------------- | ----------- |
| `checked`        | `boolean`              | -           |
| `defaultChecked` | `boolean`              | `false`     |
| `size`           | `"default" \| "sm"`    | `"default"` |
| `disabled`       | `boolean`              | `false`     |
| `readOnly`       | `boolean`              | `false`     |
| `required`       | `boolean`              | `false`     |
| `name`           | `string`               | -           |
| `value`          | `string`               | -           |
| `form`           | `string`               | -           |
| `controller`     | `SwitchController`     | -           |
| `class`          | `ClassValue`           | -           |

| Output                  | Type                  |
| ----------------------- | --------------------- |
| `(checkedChange)`       | `boolean`             |
| `(beforeCheckedChange)` | `SwitchCheckedChange` |
| `(touch)`               | `void`                |

Use `defaultChecked` for an uncontrolled switch, or bind `[(checked)]` to control it. `(beforeCheckedChange)` runs before a change: `$event.reason` says why, and `$event.cancel()` keeps the current value. `(touch)` fires when focus leaves the switch, so a Signal Forms `[formField]` marks its field touched. The switch does not support `[formControl]` or `ngModel`.

See the [ui-sdk Switch](https://ui-sdk.dev/docs/components/switch#api-reference) documentation for the rest.
