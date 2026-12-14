---
title: Text Morph
description: A short label that changes by moving the letters it keeps and fading the rest, such as Publish into Published.
---

::preview name="text-morph"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/text-morph
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install clsx tailwind-merge
```

::step Install the required t0-ui dependencies:

```bash
npx shadcn@4.24.1 add @t0/auto-size @t0/motion-policy
```

::step Copy and paste the following code into your project.

::source name="text-morph" title="components/ui/text-morph/text-morph.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { TextMorph } from '@/components/ui/text-morph/text-morph';
```

```angular-html
<button t0Button (action)="following.set(!following())">
  <span t0TextMorph [text]="following() ? 'Following' : 'Follow'"></span>
</button>
```

The first text is drawn as it is. When `text` changes, the letters that both texts have move to their new places, the new ones fade in and the old ones fade out. The width follows, so a button or the text beside it moves along.

Use it for a label of one to four words that keeps most of its letters. Two labels that share few letters are easier to read as an [Action Swap](/docs/components/action-swap), which fades one into the other.

## Composition

The component draws all the content of its element from `text`, so the element has no children. Put it on any element that holds text, such as a `span`, a `p` or a heading. Its size, weight, color and underline are those of the text around it, and you change them with classes.

```text
t0TextMorph
```

With reduced motion the letters that stay and the width change at once, and the others fade. With the motion level at `none` everything changes at once.

## Beside Other Content

Put an icon or a badge beside the component and not inside it. It moves with the width.

::preview name="text-morph-icon"

## Status

For a text that reports a status, put `aria-live="polite"` on the element around it, so a screen reader reads each new text.

::preview name="text-morph-status"

## Heading

In a centered layout the text keeps its middle while it grows.

::preview name="text-morph-heading"

## Languages

A letter is what a reader sees as one, such as an emoji or a letter with an accent. The letters of a script that joins them, such as Arabic or Devanagari, stay together, so a word moves as one. Text from right to left keeps its order.

With `class="capitalize"` a word moves as one too, because the browser would give each letter a capital.

## Accessibility

- The element holds the text once, as plain text. The moving letters are `aria-hidden`, and they are gone when the motion ends.
- A button takes its name from the text. Do not add an `aria-label`, because it would hide the change.
- A screen reader does not always read a new name on the button that has focus. Call `announce('Published')` from `@ui-sdk/core` when the work is done.

## API Reference

### TextMorph

The `t0TextMorph` component goes on any element.

| Input   | Type     | Default  |
| ------- | -------- | -------- |
| `text`  | `string` | required |
| `class` | `string` | -        |

The text stays on one line and is never cut off, so keep it shorter than its container on a phone.

The letters and the width take the morph timing. To make one label slower, set that timing on it: `class="[--motion-duration-morph:var(--motion-duration-slower)]"`.
