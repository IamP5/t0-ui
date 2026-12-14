---
title: Input OTP
description: Accessible one-time password component with copy-paste functionality.
links:
  doc: https://ui-sdk.dev/docs/components/otp-input
  api: https://ui-sdk.dev/docs/components/otp-input#api-reference
---

::preview name="input-otp"

## About

Input OTP is built on top of [@ui-sdk/angular/otp-input](https://ui-sdk.dev/docs/components/otp-input) by [ui-sdk](https://ui-sdk.dev).

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/input-otp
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

::source name="input-otp" title="components/ui/input-otp/input-otp.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { OTPInput, OTPInputGroup, OTPInputSeparator, OTPInputSlot } from '@/components/ui/input-otp/input-otp';
```

```angular-html showLineNumbers
<div t0OTPInput aria-label="Verification code" [maxLength]="6">
  <ng-template>
    <div t0OTPInputGroup>
      <div t0OTPInputSlot [index]="0"></div>
      <div t0OTPInputSlot [index]="1"></div>
      <div t0OTPInputSlot [index]="2"></div>
    </div>
    <div t0OTPInputSeparator></div>
    <div t0OTPInputGroup>
      <div t0OTPInputSlot [index]="3"></div>
      <div t0OTPInputSlot [index]="4"></div>
      <div t0OTPInputSlot [index]="5"></div>
    </div>
  </ng-template>
</div>
```

Write the groups, slots and separators in an `<ng-template>` inside `t0OTPInput`. The ui-sdk root renders inside the part, and slots written as plain content would not find it.

## Composition

Use the following composition to build a `t0OTPInput`:

```text
t0OTPInput
└── ng-template
    ├── t0OTPInputGroup
    │   ├── t0OTPInputSlot
    │   ├── t0OTPInputSlot
    │   └── t0OTPInputSlot
    ├── t0OTPInputSeparator
    ├── t0OTPInputGroup
    │   ├── t0OTPInputSlot
    │   ├── t0OTPInputSlot
    │   └── t0OTPInputSlot
    ├── t0OTPInputSeparator
    └── t0OTPInputGroup
        ├── t0OTPInputSlot
        └── t0OTPInputSlot
```

## Pattern

Use the `pattern` input to choose the characters the input accepts: `digits`, `letters`, `alphanumeric`, or a regular expression that one character must match. Digits are the default.

```angular-html showLineNumbers {1}
<div t0OTPInput [maxLength]="6" pattern="alphanumeric">
  ...
</div>
```

::preview name="input-otp-pattern"

## Separator

Use `t0OTPInputSeparator` to add a separator between input groups. It draws a dash unless you give it content.

::preview name="input-otp-separator"

## Disabled

Use the `disabled` input to disable the input.

::preview name="input-otp-disabled"

## Controlled

Bind `[(value)]` to a signal to control the input value.

::preview name="input-otp-controlled"

## Invalid

Use `aria-invalid="true"` on the slots to show an error state. To announce the error, also set `[invalid]="true"` on a `t0Field` around the input.

::preview name="input-otp-invalid"

## Four Digits

A common pattern for PIN codes. This uses `[maxLength]="4"` and `pattern="digits"`.

::preview name="input-otp-four-digits"

## Alphanumeric

Use `pattern="alphanumeric"` to accept both letters and numbers.

::preview name="input-otp-alphanumeric"

## Form

::preview name="input-otp-form" previewClass="h-[30rem]"

## RTL

To enable RTL support in t0-ui, see the [RTL configuration guide](/docs/rtl).

::preview name="input-otp-rtl" direction="rtl"

## Shake

Bind `shake` to a count and raise it each time your code refuses the code. The slots shake once for each new count. With reduced motion they stay still, so mark the slots with `aria-invalid` too.

::preview name="input-otp-shake"

Inside a `t0Field`, `shake` on the field does the same.

A character pops in its slot when it is typed or pasted. A code that is there when the page loads does not move.

## API Reference

### OTPInput

The `t0OTPInput` component goes on a `div` and holds the code. It renders one native input with `autocomplete="one-time-code"`, so a pasted or autofilled code fills every slot at once. Name it with `aria-label`, `aria-labelledby`, or a `t0FieldLabel` in a `t0Field` around it. Other attributes on the part, such as `id`, stay on the part and do not reach the input.

| Input          | Type                                                     | Default            |
| -------------- | -------------------------------------------------------- | ------------------ |
| `value`        | `string`                                                 | -                  |
| `defaultValue` | `string`                                                 | -                  |
| `maxLength`    | `number`                                                 | `6`                |
| `pattern`      | `"digits" \| "letters" \| "alphanumeric" \| RegExp`      | `"digits"`         |
| `inputMode`    | `"decimal" \| "none" \| "numeric" \| "tel" \| "text"`    | -                  |
| `textAlign`    | `"start" \| "center" \| "end"`                           | -                  |
| `autoComplete` | `string`                                                 | `"one-time-code"`  |
| `disabled`     | `boolean`                                                | `false`            |
| `readOnly`     | `boolean`                                                | `false`            |
| `required`     | `boolean`                                                | `false`            |
| `name`         | `string`                                                 | -                  |
| `form`         | `string`                                                 | -                  |
| `controller`   | `OTPInputController`                                     | -                  |
| `shake`        | `boolean \| number`                                      | `false`            |
| `class`        | `ClassValue`                                             | -                  |

| Output                | Type                  |
| --------------------- | --------------------- |
| `(valueChange)`       | `string`              |
| `(beforeValueChange)` | `OTPInputValueChange` |
| `(valueCommit)`       | `OTPInputValueCommit` |
| `(touch)`             | `void`                |

Use `defaultValue` for an uncontrolled input, or bind `[(value)]` to control it. `(beforeValueChange)` runs before a change: `$event.reason` says why, and `$event.cancel()` keeps the current code. `(valueCommit)` runs when a change fills every slot, with the whole code. `(touch)` fires when focus leaves the input, so a Signal Forms `[formField]` marks its field touched. With `[formField]`, set the length with `maxLength()` in the form schema.

### OTPInputGroup

The `t0OTPInputGroup` directive lays out a run of slots and joins their borders.

| Input   | Type         | Default |
| ------- | ------------ | ------- |
| `class` | `ClassValue` | -       |

### OTPInputSlot

The `t0OTPInputSlot` component draws one character of the code, and a blinking caret while it is the empty slot that typing goes to. Render as many slots as `maxLength`.

| Input   | Type         | Default |
| ------- | ------------ | ------- |
| `index` | `number`     | -       |
| `class` | `ClassValue` | -       |

`index` is required and starts from 0.

### OTPInputSeparator

The `t0OTPInputSeparator` component draws a dash between groups, or the content you give it.

| Input   | Type         | Default |
| ------- | ------------ | ------- |
| `class` | `ClassValue` | -       |

See the [ui-sdk OTP Input](https://ui-sdk.dev/docs/components/otp-input#api-reference) documentation for more information.
