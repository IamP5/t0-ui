---
title: Textarea
description: Displays a form textarea or a component that looks like a textarea.
---

::preview name="textarea-lead" previewClass="*:*:max-w-xs"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/textarea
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

::source name="textarea" title="components/ui/textarea/textarea.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { Textarea } from '@/components/ui/textarea/textarea';
```

```angular-html
<textarea t0Textarea></textarea>
```

The `t0Textarea` directive goes on a `textarea` element. Every native attribute, such as `placeholder` and `rows`, stays on the element. It takes `value`, `defaultValue`, `disabled`, `readOnly` and `required`, and emits `(valueChange)` with the new text. Bind the text both ways with `[(value)]`. `(beforeValueChange)` comes first, with the reason for the change and a `cancel()` that keeps the text as it was.

The textarea grows with its text through CSS `field-sizing` in the browsers that support it. See [Auto Resize](#auto-resize) for the others.

Without `submitShortcut`, Enter always starts a new line. Set `submitShortcut="enter"` to submit on Enter, with Shift+Enter for a new line, or `submitShortcut="mod+enter"` to submit on Cmd+Enter or Ctrl+Enter. The shortcut emits `(submit)` with the text as `$event.value`, or submits the form the textarea is in when nothing listens to `(submit)`.

## Field

Use `t0Field`, `t0FieldLabel`, and `t0FieldDescription` to create a textarea with a label and description. The field names the textarea after its label and describes it with the description, so you write no `id` or `for`.

::preview name="textarea-field" previewClass="*:*:max-w-xs"

## Disabled

Set `disabled` on the `t0Field` to disable its textarea. The field gets the `data-disabled` attribute, which dims its label. `disabled` on the textarea alone disables only the textarea.

::preview name="textarea-disabled" previewClass="*:*:max-w-xs"

## Invalid

Set `[invalid]="true"` on the `t0Field` to mark the textarea as invalid. The textarea gets `aria-invalid` and the field gets the `data-invalid` attribute, which styles both.

::preview name="textarea-invalid" previewClass="*:*:max-w-xs"

## Button

Pair with `t0Button` to create a textarea with a submit button.

::preview name="textarea-button" previewClass="*:*:max-w-xs"

## RTL

To enable RTL support in t0-ui, see the [RTL configuration guide](/docs/rtl).

::preview name="textarea-rtl" direction="rtl"

## Auto Resize

Add `autoResize` to make the textarea grow in every browser. Where the browser has CSS `field-sizing`, that does the work. Elsewhere the textarea is measured when its text changes. It is never smaller than `min-h-16`. Bound it with a `max-h-*` class, past which the text scrolls.

::preview name="textarea-auto-resize" previewClass="*:*:max-w-xs"
