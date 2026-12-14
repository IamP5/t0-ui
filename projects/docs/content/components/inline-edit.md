---
title: Inline Edit
description: Text that turns into an input in place when you press it.
---

::preview name="inline-edit"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/inline-edit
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
npx shadcn@4.24.1 add @t0/button @t0/input
```

::step Copy and paste the following code into your project.

::source name="inline-edit" title="components/ui/inline-edit/inline-edit.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { InlineEdit, InlineEditInput, InlineEditPreview } from '@/components/ui/inline-edit/inline-edit';
```

```angular-html
<div t0InlineEdit defaultValue="Website redesign" aria-label="Project name">
  <button t0InlineEditPreview></button>
  <input t0InlineEditInput />
</div>
```

Press the text to edit it. Enter saves, and Escape puts the old text back. Focus that leaves the field saves too.

Set `defaultValue` for the text at first, or bind `[(value)]` to own it. `(valueChange)` emits once, when the text is saved, and not for each key. The name of the group is the name of the field, so give it an `aria-label` or an `aria-labelledby`, or put it in a [Field](/docs/components/field).

For a field that is always open, use [Input](/docs/components/input).

## Composition

Use the following composition to build an inline edit:

```text
t0InlineEdit
├── t0InlineEditPreview
├── t0InlineEditInput
├── t0InlineEditSubmit
└── t0InlineEditCancel
```

The text and the field are in the same place and have the same size, so nothing on the page moves when editing starts. The two buttons are optional. They keep their place while nobody is editing, and cannot be reached then.

## Heading

Give `t0InlineEditPreview` and `t0InlineEditInput` the same classes to change the size of the text. An icon in the preview comes after the text.

::preview name="inline-edit-heading"

## Placeholder

Set `placeholder` on `t0InlineEdit`. It stands in for an empty value, in the text and in the field.

::preview name="inline-edit-empty"

## Validation

`(beforeValueChange)` runs before the text is saved. Call `cancel()` on it to refuse the text, and the field stays open. Set `[submitOnBlur]="false"` when a person should decide with a key or a button, so that leaving the field does not save.

::preview name="inline-edit-validation"

## Disabled

Set `disabled` to show the text and not let anybody edit it. A disabled [Field](/docs/components/field) around it does the same. `readOnly` keeps the text in the tab order and at full strength, and also lets nobody edit it. An edit that is open when either is set ends, and is not saved.

::preview name="inline-edit-disabled"

## API Reference

### InlineEdit

The `t0InlineEdit` component goes on any element. In a heading, put it on a `span`.

| Input            | Type      | Default |
| ---------------- | --------- | ------- |
| `value`          | `string`  | -       |
| `defaultValue`   | `string`  | `""`    |
| `editing`        | `boolean` | -       |
| `defaultEditing` | `boolean` | `false` |
| `submitOnBlur`   | `boolean` | `true`  |
| `placeholder`    | `string`  | -       |
| `disabled`       | `boolean` | `false` |
| `readOnly`       | `boolean` | `false` |
| `class`          | `string`  | -       |

With `defaultEditing` the field is open at first, and does not take focus. While nobody has typed in an open field, it follows a `value` that changes.

| Output                  | Type                          |
| ----------------------- | ----------------------------- |
| `(valueChange)`         | `string`                      |
| `(beforeValueChange)`   | `{ value, reason, cancel() }` |
| `(editingChange)`       | `boolean`                     |
| `(beforeEditingChange)` | `{ value, reason, cancel() }` |
| `(touch)`               | `void`                        |

`(touch)` emits when focus leaves the component. `[formField]` binds it to a field that holds a string. The state of `readonly()` does not reach it by itself, so write `[readOnly]="profile.name().readonly()"` beside `[formField]`.

Export it with `#name="t0InlineEdit"` to call `edit()`, `submit()` and `cancel()` from the template.

### InlineEditPreview

The `t0InlineEditPreview` component goes on a `button` element, and shows the value in it. An icon you put in it comes after the value.

| Input   | Type     | Default |
| ------- | -------- | ------- |
| `class` | `string` | -       |

### InlineEditInput

The `t0InlineEditInput` directive goes on an `input` element.

| Input   | Type     | Default |
| ------- | -------- | ------- |
| `name`  | `string` | -       |
| `class` | `string` | -       |

`name` submits the saved text with a native form. All other attributes of an `input`, such as `maxlength` and `autocomplete`, work as usual. With `required`, a form that is sent while the field is empty opens the field and shows the message of the browser.

### InlineEditSubmit

The `t0InlineEditSubmit` directive goes on a `button` element. It saves the text.

| Input     | Type                                                                          | Default     |
| --------- | ----------------------------------------------------------------------------- | ----------- |
| `variant` | `"default" \| "outline" \| "secondary" \| "ghost" \| "destructive" \| "link"` | `"ghost"`   |
| `size`    | the sizes of [Button](/docs/components/button)                                | `"default"` |
| `class`   | `string`                                                                      | -           |

It takes the other inputs of [Button](/docs/components/button) too, such as `disabled`, and emits `(action)`.

### InlineEditCancel

The `t0InlineEditCancel` directive goes on a `button` element. It puts the old text back. It has the inputs of `t0InlineEditSubmit`.
