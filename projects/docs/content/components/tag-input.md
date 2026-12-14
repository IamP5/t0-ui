---
title: Tag Input
description: A text field that turns what people type into tags, and holds tags beside text.
---

::preview name="tag-input"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/tag-input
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
npx shadcn@4.24.1 add @t0/button @t0/form-touch @t0/motion-policy @t0/press
```

::step Copy and paste the following code into your project.

::source name="tag-input" title="components/ui/tag-input/tag-input.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import {
  TokenInput,
  TokenInputEditor,
  TokenInputToken,
  TokenInputTokenDef,
  TokenInputTokenRemove,
} from '@/components/ui/tag-input/tag-input';
import type { Token } from '@ui-sdk/angular/token-input';

const tag = (text: string): Token => ({ type: 'tag', value: text.toLowerCase(), label: text });
```

```angular-html
<div t0TokenInput [createToken]="tag">
  <div t0TokenInputEditor aria-label="Topics" placeholder="Add a topic"></div>
  <span *t0TokenInputTokenDef="let token" t0TokenInputToken>
    <span class="truncate">{{ token.label }}</span>
    <span t0TokenInputTokenRemove><svg lucideX /></span>
  </span>
</div>
```

The value is a list of tokens and strings. A token has a `type`, a `value` and a `label`. Set `defaultValue` for what the field holds at first, or bind `[(value)]` to own it.

`createToken` makes a token of typed text. It runs on Enter, on a separator, after a paste that holds one, and when focus leaves the field. Return `null` to leave the text in the field. A tag the field already holds is not added again. The one that is there grows for a moment instead.

Without `createToken` the field holds text, and you add tokens with a controller or a menu. Enter then submits the form, as in any ui-sdk token input.

| Key                     | What it does                                                          |
| ----------------------- | --------------------------------------------------------------------- |
| `Enter`                 | Makes a tag of the text. With no text it submits the form             |
| `,`                     | Makes a tag of the text before it                                     |
| `Backspace`             | Removes the character before the caret, or the whole tag before it    |
| `ArrowLeft` `ArrowRight` | Move the caret through the text and past a tag                       |
| `Mod+Z`                 | Brings back what was removed                                          |

## Composition

Use the following composition to build a tag input:

```text
t0TokenInput
├── t0TokenInputEditor
└── *t0TokenInputTokenDef
    └── t0TokenInputToken
        └── t0TokenInputTokenRemove
```

Put the template of a token beside the editor, not inside it. A new tag fades and grows in, and a removed one shrinks away behind the text that takes its place. The tags the page opens with do not move. With reduced motion a tag only fades, and with the motion level at `none` it comes and goes at once.

## Validation

Return `null` from `createToken` for text that is not valid, and mark the field `invalid`. The text stays with the separator after it, so people can correct it. `separator` takes a string or a regular expression, so a space can end an address too.

::preview name="tag-input-emails"

## Disabled

`disabled` takes the field out of use. `readOnly` keeps it in the tab order and stops changes, and hides the remove buttons.

::preview name="tag-input-disabled"

## RTL

The tags follow the direction of the page.

::preview name="tag-input-rtl"

## API Reference

### TokenInput

The `t0TokenInput` directive goes on any element and wraps the ui-sdk token input.

| Input                 | Type                                 | Default    |
| --------------------- | ------------------------------------ | ---------- |
| `createToken`         | `(text: string) => Token \| null`    | -          |
| `separator`           | `string \| RegExp`                   | `/[,\n]/`  |
| `value`               | `(string \| Token)[]`                | -          |
| `defaultValue`        | `(string \| Token)[]`                | `[]`       |
| `submitShortcut`      | `"enter" \| "mod+enter"`             | `"enter"`  |
| `tokenDeletion`       | `"whole" \| "select" \| "revert"`    | `"whole"`  |
| `copy`                | `"codec" \| "label"`                 | `"codec"`  |
| `codec`               | `TokenCodec`                         | -          |
| `getTokenDescription` | `(token: Token) => string`           | -          |
| `history`             | `UndoStackOptions`                   | -          |
| `disabled`            | `boolean`                            | `false`    |
| `readOnly`            | `boolean`                            | `false`    |
| `required`            | `boolean`                            | `false`    |
| `name`                | `string`                             | -          |
| `form`                | `string`                             | -          |
| `controller`          | `TokenInputController`               | -          |
| `debug`               | `boolean`                            | `false`    |
| `class`               | `string`                             | -          |

`name` submits the value with a native form as text that `codec` writes. `tokenDeletion="select"` makes the first Backspace select a tag and the second remove it.

| Output                | Type                                             |
| --------------------- | ------------------------------------------------ |
| `(valueChange)`       | `(string \| Token)[]`                            |
| `(beforeValueChange)` | `{ value, reason, removed, cancel() }`           |
| `(submit)`            | `{ value }`                                      |
| `(touch)`             | `void`                                           |

`(submit)` runs on Enter. While you listen to it, Enter does not submit the form unless `createToken` is set. `(touch)` emits when focus leaves the field.

`[formField]` binds the field to a Signal Forms field that holds the list. The state of `readonly()` does not reach the field by itself, so write `[readOnly]="post.topics().readonly()"` beside `[formField]`.

### TokenInputEditor

The `t0TokenInputEditor` directive goes on an empty element inside a `t0TokenInput`. Give it an `aria-label`, or put the field in a [Field](/docs/components/field) whose label names it.

| Input         | Type     | Default |
| ------------- | -------- | ------- |
| `placeholder` | `string` | -       |
| `class`       | `string` | -       |

### TokenInputTokenDef

The `*t0TokenInputTokenDef` directive holds the template of a token. `let token` reads the token.

### TokenInputToken

The `t0TokenInputToken` directive goes on the `span` the template draws.

| Input   | Type     | Default |
| ------- | -------- | ------- |
| `class` | `string` | -       |

A token with `status: 'pending'` pulses, and one with `status: 'unresolved'` gets a red ring.

### TokenInputTokenRemove

The `t0TokenInputTokenRemove` directive goes on a `span` inside a token. It is hidden from assistive technology, because Backspace removes a tag from the keyboard.

| Input   | Type     | Default |
| ------- | -------- | ------- |
| `class` | `string` | -       |
