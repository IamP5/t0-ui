---
title: Native Select
description: A styled native HTML select element with consistent design system integration.
---

:::callout variant="info" icon="info" iconClass="translate-y-[3px]!"
For a styled select component, see the [Select](/docs/components/select) component.
:::

::preview name="native-select"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/native-select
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

::source name="native-select" title="components/ui/native-select/native-select.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import {
  NativeSelect,
  NativeSelectOptGroup,
  NativeSelectOption,
  NativeSelectWrapper,
} from '@/components/ui/native-select/native-select';
```

```angular-html
<div t0NativeSelectWrapper>
  <select t0NativeSelect aria-label="Fruit">
    <option t0NativeSelectOption value="">Select a fruit</option>
    <option t0NativeSelectOption value="apple">Apple</option>
    <option t0NativeSelectOption value="banana">Banana</option>
    <option t0NativeSelectOption value="blueberry">Blueberry</option>
    <option t0NativeSelectOption value="pineapple">Pineapple</option>
  </select>
</div>
```

You write the `<select>` yourself and put it inside an element with `t0NativeSelectWrapper`, which draws the chevron. Name the select with a `t0FieldLabel` in the same `t0Field`, or with `aria-label`.

## Composition

### Simple

Options placed directly under `t0NativeSelect` (no `t0NativeSelectOptGroup`).

```text
t0NativeSelectWrapper
└── t0NativeSelect
    ├── t0NativeSelectOption
    ├── t0NativeSelectOption
    ├── t0NativeSelectOption
    └── t0NativeSelectOption
```

### With groups

Use `t0NativeSelectOptGroup` to organize options into categories.

```text
t0NativeSelectWrapper
└── t0NativeSelect
    ├── t0NativeSelectOptGroup
    │   ├── t0NativeSelectOption
    │   └── t0NativeSelectOption
    └── t0NativeSelectOptGroup
        ├── t0NativeSelectOption
        └── t0NativeSelectOption
```

## Groups

Use `t0NativeSelectOptGroup` on an `<optgroup>` to organize options into categories.

::preview name="native-select-groups"

## Disabled

Add the `disabled` input to the `t0NativeSelect` element to disable the select. The wrapper dims the whole control.

::preview name="native-select-disabled"

## Invalid

Use `aria-invalid` on the select to show validation errors. Inside a `t0Field`, set `[invalid]="true"` on the field instead: the select gets `aria-invalid` and the field gets the `data-invalid` attribute for styling.

::preview name="native-select-invalid"

## Native Select vs Select

- Use `t0NativeSelect` for native browser behavior, better performance, or mobile-optimized dropdowns.
- Use `t0Select` for custom styling, animations, or complex interactions.

## RTL

To enable RTL support in t0-ui, see the [RTL configuration guide](/docs/rtl).

::preview name="native-select-rtl" direction="rtl"

## API Reference

### NativeSelectWrapper

The `t0NativeSelectWrapper` component goes on the element around the `<select>`. It draws the chevron and sets `data-slot="native-select-wrapper"`.

| Input   | Type                 | Default     |
| ------- | -------------------- | ----------- |
| `size`  | `"sm" \| "default"` | `"default"` |
| `class` | `string`             | -           |

`size` goes on the wrapper and not on the `<select>`, because a native `size` on a `<select>` is a row count.

### NativeSelect

The `t0NativeSelect` directive goes on the native `<select>` element. Every native attribute, such as `aria-invalid` or `required`, stays on the element.

```angular-html
<div t0NativeSelectWrapper>
  <select t0NativeSelect aria-label="Option" [value]="option()" (valueChange)="option.set($event)">
    <option t0NativeSelectOption value="option1">Option 1</option>
    <option t0NativeSelectOption value="option2">Option 2</option>
  </select>
</div>
```

| Input or output       | Type                      | Default |
| --------------------- | ------------------------- | ------- |
| `value`               | `string`                  | -       |
| `defaultValue`        | `string`                  | -       |
| `disabled`            | `boolean`                 | `false` |
| `name`                | `string`                  | -       |
| `class`               | `string`                  | -       |
| `(valueChange)`       | `string`                  | -       |
| `(beforeValueChange)` | `NativeSelectValueChange` | -       |
| `(touch)`             | `void`                    | -       |

Bind the value with `[formField]`, or with `[value]` and `(valueChange)`. Without `value` and `defaultValue` the browser picks the first option. Call `$event.cancel()` in `(beforeValueChange)` to keep the current option. The value is one string, so `multiple` is not supported, and neither are `[formControl]` and `ngModel`.

ui-sdk ships no part for a native select, so this one is a primitive of its own. An agent sees it as `native-select`, reads its enabled options, and picks one with `setValue`.

### NativeSelectOption

The `t0NativeSelectOption` directive goes on each `<option>`. With it, the select keeps a bound value when its options render after it, as in an `@for` over loaded data. `value` and `disabled` are the option's native attributes.

| Attribute or input | Type      | Default |
| ------------------ | --------- | ------- |
| `value`            | `string`  | -       |
| `disabled`         | `boolean` | `false` |
| `class`            | `string`  | -       |

### NativeSelectOptGroup

The `t0NativeSelectOptGroup` directive goes on an `<optgroup>` and groups related options together for better organization. `label` and `disabled` are the group's native attributes.

| Attribute or input | Type      | Default |
| ------------------ | --------- | ------- |
| `label`            | `string`  | -       |
| `disabled`         | `boolean` | `false` |
| `class`            | `string`  | -       |

```angular-html
<optgroup t0NativeSelectOptGroup label="Fruits">
  <option t0NativeSelectOption value="apple">Apple</option>
  <option t0NativeSelectOption value="banana">Banana</option>
</optgroup>
```
