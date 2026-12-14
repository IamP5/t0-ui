---
title: Input Group
description: Add addons, buttons, and helper content to inputs.
---

::preview name="input-group" previewClass="h-[26rem]"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/input-group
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
npx shadcn@4.24.1 add @t0/button @t0/input @t0/textarea @t0/form-touch
```

::step Copy and paste the following code into your project.

::source name="input-group" title="components/ui/input-group/input-group.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
  InputGroupText,
  InputGroupTextarea,
} from '@/components/ui/input-group/input-group';
```

```angular-html
<div t0InputGroup>
  <input t0InputGroupInput aria-label="Search" placeholder="Search..." />
  <div t0InputGroupAddon>
    <svg lucideSearch />
  </div>
</div>
```

The group is a ui-sdk `InputGroup`. A press on its text or an icon focuses the field, and the group gets `data-filled`, `data-disabled` and `data-readonly` from the field inside it. Name the field with `aria-label`, or put the group in a `t0Field` with a `t0FieldLabel`, which names the field for you.

## Composition

Use the following composition to build an input group:

```text
t0InputGroup
├── t0InputGroupInput or t0InputGroupTextarea
├── t0InputGroupAddon
├── t0InputGroupButton
└── t0InputGroupText
```

## Align

Use the `align` input on `t0InputGroupAddon` to position the addon relative to the input.

:::callout
Place `t0InputGroupAddon` after `t0InputGroupInput` or `t0InputGroupTextarea` in the DOM, so the tab order reaches the field before the buttons of the addon. Use the `align` input to position the addon on screen.
:::

### inline-start

Use `align="inline-start"` to position the addon at the start of the input. This is the default.

::preview name="input-group-inline-start" previewClass="h-48"

### inline-end

Use `align="inline-end"` to position the addon at the end of the input.

::preview name="input-group-inline-end" previewClass="h-48"

### block-start

Use `align="block-start"` to position the addon above the input.

::preview name="input-group-block-start" previewClass="h-96"

### block-end

Use `align="block-end"` to position the addon below the input.

::preview name="input-group-block-end" previewClass="h-[26rem]"

## Icon

::preview name="input-group-icon" previewClass="h-80"

## Text

::preview name="input-group-text" previewClass="h-80"

## Button

`t0InputGroupButton` emits `(action)` when pressed. A popover trigger already carries its own ui-sdk part, so it cannot also be a `t0InputGroupButton`: give it the classes of `buttonVariants` and `inputGroupButtonVariants` instead.

::preview name="input-group-button" previewClass="h-72"

## Kbd

::preview name="input-group-kbd" previewClass="h-40"

## Dropdown

A `t0MenuTrigger` takes the input group button's classes from `buttonVariants` and `inputGroupButtonVariants`, as the popover trigger above does.

::preview name="input-group-dropdown" previewClass="h-56"

## Spinner

::preview name="input-group-spinner" previewClass="h-80"

## Textarea

::preview name="input-group-textarea" previewClass="h-96"

## Custom Input

The group draws its focus ring around any `input` or `textarea` placed directly inside it, so a custom field needs no extra attribute. A field with a `data-slot` attribute and `aria-invalid="true"` also turns the group's border red.

Here's a textarea built on ui-sdk's own `uiTextarea` directive, which grows with its text when you add `autoResize`.

::preview name="input-group-custom" previewClass="h-56"

## RTL

To enable RTL support in t0-ui, see the [RTL configuration guide](/docs/rtl).

::preview name="input-group-rtl" direction="rtl" previewClass="h-[30rem]"

## Phone Number

A select in an addon chooses the country, and the field writes the number in the format of that country while you type. A number pasted with its country code, such as `+44 7400 123456`, also chooses the country. One from a country that is not in the list is refused with an error, and the field keeps the number it had.

::preview name="input-group-phone" previewClass="h-80"

The example holds five countries, and formats the text without checking that the number exists. To accept numbers from everywhere, use a phone number library for the format and the check.

## Search

A search field with a result count, and a button that clears it. The button shows while the field has text. <kbd>Escape</kbd> clears the field too.

::preview name="input-group-search" previewClass="h-80"

Where there is little room, use [Expanding Search](/docs/components/expanding-search), an icon button that widens into a search field.

## API Reference

### InputGroup

The `t0InputGroup` directive goes on the `div` that wraps the field and its addons. It hosts ui-sdk's `InputGroup`, which ships no role, so the group has none, where shadcn's has `role="group"`.

| Input   | Type         | Default |
| ------- | ------------ | ------- |
| `class` | `ClassValue` | -       |

```angular-html
<div t0InputGroup>
  <input t0InputGroupInput />
  <div t0InputGroupAddon></div>
</div>
```

### InputGroupAddon

The `t0InputGroupAddon` directive displays icons, text, buttons, or other content alongside the field. It sets `role="group"`.

:::callout icon="info" title="Focus Navigation"
For proper focus navigation, place `t0InputGroupAddon` after the field. Set the `align` input to position the addon.
:::

| Input   | Type                                                             | Default          |
| ------- | ---------------------------------------------------------------- | ---------------- |
| `align` | `"inline-start" \| "inline-end" \| "block-start" \| "block-end"` | `"inline-start"` |
| `class` | `ClassValue`                                                     | -                |

```angular-html
<div t0InputGroupAddon align="inline-end">
  <svg lucideSearch />
</div>
```

**For `t0InputGroupInput`, use the `inline-start` or `inline-end` alignment. For `t0InputGroupTextarea`, use the `block-start` or `block-end` alignment.**

An addon can hold several `t0InputGroupButton` elements and icons.

```angular-html
<div t0InputGroupAddon>
  <button t0InputGroupButton>Button</button>
  <button t0InputGroupButton>Button</button>
</div>
```

### InputGroupButton

The `t0InputGroupButton` directive goes on a `button` inside an addon. It is a ui-sdk `Button`: it emits `(action)` when pressed, and it never submits a form unless you set `type="submit"`. Give an icon button an `aria-label`.

| Input or output | Type                                                                          | Default    |
| --------------- | ----------------------------------------------------------------------------- | ---------- |
| `size`          | `"xs" \| "icon-xs" \| "sm" \| "icon-sm"`                                      | `"xs"`     |
| `variant`       | `"default" \| "destructive" \| "outline" \| "secondary" \| "ghost" \| "link"` | `"ghost"`  |
| `disabled`      | `boolean`                                                                     | `false`    |
| `type`          | `"button" \| "submit" \| "reset"`                                             | `"button"` |
| `class`         | `ClassValue`                                                                  | -          |
| `(action)`      | `Action`                                                                      | -          |

```angular-html
<button t0InputGroupButton>Button</button>
<button t0InputGroupButton size="icon-xs" aria-label="Copy">
  <svg lucideCopy />
</button>
```

### InputGroupInput

The `t0InputGroupInput` directive goes on an `input` in place of `t0Input` when you build an input group. It has the input group styles pre-applied: the group draws the border and the focus ring. It carries ui-sdk's `data-slot="input"`, where shadcn's carries `data-slot="input-group-control"`.

| Input   | Type         | Default |
| ------- | ------------ | ------- |
| `class` | `ClassValue` | -       |

It takes the same inputs and outputs as [`t0Input`](/docs/components/input): `value`, `defaultValue`, `disabled`, `readOnly` and `required`, with `(valueChange)` and `(beforeValueChange)`. Every native attribute, such as `type` and `placeholder`, stays on the element.

```angular-html
<div t0InputGroup>
  <input t0InputGroupInput aria-label="Search" placeholder="Enter text..." />
  <div t0InputGroupAddon>
    <svg lucideSearch />
  </div>
</div>
```

### InputGroupTextarea

The `t0InputGroupTextarea` directive goes on a `textarea` in place of `t0Textarea` when you build an input group. It has the textarea group styles pre-applied: the group draws the border and the focus ring. It carries ui-sdk's `data-slot="textarea"`, where shadcn's carries `data-slot="input-group-control"`.

| Input   | Type         | Default |
| ------- | ------------ | ------- |
| `class` | `ClassValue` | -       |

It takes the same inputs and outputs as [`t0Textarea`](/docs/components/textarea), `autoResize`, `submitShortcut` and `(submit)` among them.

```angular-html
<div t0InputGroup>
  <textarea t0InputGroupTextarea aria-label="Message" placeholder="Enter message..."></textarea>
  <div t0InputGroupAddon align="block-end">
    <button t0InputGroupButton>Send</button>
  </div>
</div>
```
