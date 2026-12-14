---
title: Password Field
description: A password field with a button that shows and hides what is typed.
---

::preview name="password-field"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/password-field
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
npx shadcn@4.24.1 add @t0/button @t0/input @t0/input-group @t0/form-touch
```

::step Copy and paste the following code into your project.

::source name="password-field" title="components/ui/password-field/password-field.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import {
  PasswordInput,
  PasswordInputControl,
  PasswordInputToggle,
} from '@/components/ui/password-field/password-field';
```

```angular-html
<div t0PasswordInput name="password">
  <input t0PasswordInputControl aria-label="Password" />
  <button t0PasswordInputToggle></button>
</div>
```

Put the field in a [Field](/docs/components/field) whose label names it, or give the control an `aria-label`. Bind `[(value)]` to read the password, and `[(visible)]` to own whether it is shown.

A press on the button keeps the caret where it was. The password is hidden again when its form is submitted or reset, so the browser can offer to save it.

## Composition

Use the following composition to build a password field:

```text
t0PasswordInput
├── t0PasswordInputControl
└── t0PasswordInputToggle
```

Options of the field, such as `name`, `required` and `disabled`, go on `t0PasswordInput`. Other attributes of an input, such as `placeholder`, go on the control.

The button draws an eye, and an eye with a line through it while the password is shown. Its name is `Show password` in both states, because it is a toggle button and a screen reader says whether it is pressed. Set `aria-label` to change the name, and put your own content in the button to replace the icons.

## New Password

Set `autoComplete="new-password"` where a person makes or changes a password, so a password manager offers a new one. The rules are yours. This example checks them as the person types.

::preview name="password-field-new-password"

## Strength

Put a [Usage Meter](/docs/components/usage-meter) under the field, and set `optimum` to the top of its range. `format` gives each step a word, so the color is never alone. How to score a password is up to you. This example counts four simple rules.

::preview name="password-field-strength"

## Caps Lock

The `state()` of every part says in `capsLock` whether Caps Lock is on while the field has focus. The parts also have the attribute `data-capslock` then. Focus the field and turn Caps Lock on to see it.

::preview name="password-field-caps-lock"

## Shown at First

Set `defaultVisible` to start with the password shown, such as one that people read from the screen. With `readOnly` it cannot be changed, and the button still hides it.

::preview name="password-field-visible"

## Disabled

Set `disabled` on the field around it or on `t0PasswordInput`. Neither the control nor the button takes focus.

::preview name="password-field-disabled"

## API Reference

### PasswordInput

The `t0PasswordInput` directive goes on the element that is the box of the field, and wraps the ui-sdk password input.

| Input            | Type                      | Default              |
| ---------------- | ------------------------- | -------------------- |
| `value`          | `string`                  | -                    |
| `defaultValue`   | `string`                  | `""`                 |
| `visible`        | `boolean`                 | -                    |
| `defaultVisible` | `boolean`                 | `false`              |
| `autoComplete`   | `string`                  | `"current-password"` |
| `name`           | `string`                  | -                    |
| `form`           | `string`                  | -                    |
| `required`       | `boolean`                 | `false`              |
| `disabled`       | `boolean`                 | `false`              |
| `readOnly`       | `boolean`                 | `false`              |
| `controller`     | `PasswordInputController` | -                    |
| `debug`          | `boolean`                 | `false`              |
| `class`          | `string`                  | -                    |

`controller` takes a `createPasswordInputController()` of `@ui-sdk/angular/password-input`, which reads, writes, shows and hides the password from anywhere.

| Output                  | Type                          |
| ----------------------- | ----------------------------- |
| `(valueChange)`         | `string`                      |
| `(beforeValueChange)`   | `{ value, reason, cancel() }` |
| `(visibleChange)`       | `boolean`                     |
| `(beforeVisibleChange)` | `{ value, reason, cancel() }` |
| `(touch)`               | `void`                        |

`cancel()` keeps the value, or whether the password is shown, as it is. `(touch)` emits when focus leaves the field.

`[formField]` binds the field to a Signal Forms field that holds a string. Put `required()` and `disabled()` in the form then, not on `t0PasswordInput`. The state of `readonly()` does not reach the field by itself, so write `[readOnly]="login.password().readonly()"` beside `[formField]`.

### PasswordInputControl

The `t0PasswordInputControl` directive goes on an `input` element, and sets its `type`. It takes `class`.

### PasswordInputToggle

The `t0PasswordInputToggle` component goes on a `button` element. It takes `class`.
