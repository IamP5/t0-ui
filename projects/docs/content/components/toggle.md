---
title: Toggle
description: A two-state button that can be either on or off.
---

::preview name="toggle"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/toggle
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @ui-sdk/angular@0.1.0-beta.24 @ui-sdk/core@0.1.0-beta.24 class-variance-authority clsx tailwind-merge
```

::step Copy and paste the following code into your project.

::source name="toggle" title="components/ui/toggle/toggle.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { Toggle } from '@/components/ui/toggle/toggle';
```

```angular-html
<button t0Toggle>Toggle</button>
```

The `t0Toggle` directive goes on a `button` element. Each press turns it on or off, and it sets `aria-pressed` and `data-pressed` while it is on. Set `defaultPressed` to start it on, or bind `[(pressed)]` to own the state. `(pressedChange)` emits the new state after each press.

A toggle is not a form control and submits no value. Use a [Checkbox](/docs/components/checkbox) or a [Switch](/docs/components/switch) for a value a form owns. Keep the label the same in both states, and give a toggle that shows only an icon an `aria-label`.

## Outline

Use `variant="outline"` for an outline style.

::preview name="toggle-outline"

## With Text

::preview name="toggle-text"

## Size

Use the `size` input to change the size of the toggle.

::preview name="toggle-sizes"

## Disabled

`disabled` stops presses and sets the native `disabled` attribute. Add `focusableWhenDisabled` to keep a disabled toggle in the tab order, with `aria-disabled` in place of the native attribute.

::preview name="toggle-disabled"

## RTL

To enable RTL support in t0-ui, see the [RTL configuration guide](/docs/rtl).

::preview name="toggle-rtl" direction="rtl"

## API Reference

### Toggle

The `t0Toggle` directive goes on a `button` element and wraps the ui-sdk toggle.

| Input                   | Type                        | Default        |
| ----------------------- | --------------------------- | -------------- |
| `variant`               | `"default" \| "outline"`    | `"default"`    |
| `size`                  | `"default" \| "sm" \| "lg"` | `"default"`    |
| `pressed`               | `boolean`                   | -              |
| `defaultPressed`        | `boolean`                   | `false`        |
| `disabled`              | `boolean`                   | `false`        |
| `focusableWhenDisabled` | `boolean`                   | `false`        |
| `value`                 | `string`                    | a generated id |
| `class`                 | `string`                    | -              |

`value` names the toggle inside a toggle group, whose value lists the values of the pressed toggles.

| Output                  | Type                          |
| ----------------------- | ----------------------------- |
| `(pressedChange)`       | `boolean`                     |
| `(beforePressedChange)` | `{ value, reason, cancel() }` |

`(beforePressedChange)` runs before a press changes the state, with the state the press would set, the reason, and a `cancel()` that keeps the state as it is.
