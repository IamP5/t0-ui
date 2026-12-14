---
title: Text Reveal
description: A headline whose words, characters or lines appear one after another when it scrolls into view.
---

::preview name="text-reveal"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/text-reveal
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install class-variance-authority clsx tailwind-merge
```

::step Install the required t0-ui dependencies:

```bash
npx shadcn@4.24.1 add @t0/in-view @t0/text
```

::step Copy and paste the following code into your project.

::source name="text-reveal" title="components/ui/text-reveal/text-reveal.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { TextReveal } from '@/components/ui/text-reveal/text-reveal';
```

```angular-html
<h2 t0TextReveal text="Ship the parts your users see" class="text-4xl font-semibold"></h2>
```

Use it for headlines only. Body copy that moves is hard to read, and a long text becomes an element per word. Use one or two on a page.

The headline plays once, when it scrolls into view. A headline that is on the screen when the page loads is shown as it is, so nobody waits for the first text of a page.

## Composition

Put `t0TextReveal` on the heading itself. It draws all of the content from `text`, so write nothing between the tags. A link or a bold word inside the headline is not possible.

```text
t0TextReveal
```

## Variants

Use the `variant` input to choose the entrance. `rise` moves each part up, `fade` only fades it in, and `blur` makes it sharp.

::preview name="text-reveal-variants"

## Parts

Use the `by` input to choose what enters as one: a word, a character, or a line. A line is one you ended with a newline in `text`, and not one the browser wrapped.

::preview name="text-reveal-parts"

The parts start 30 ms after one another. When there are more than eleven, the steps get shorter, so that the last part starts after 300 ms. Change both on the headline:

```angular-html
<h2 t0TextReveal text="Slow and steady" class="[--motion-stagger:60ms] [--motion-stagger-max:600ms]"></h2>
```

## Play Again

Call `replay()` to play the entrance from the start, also on a headline that was on the screen at load.

```angular-html
<h2 t0TextReveal #headline="t0TextReveal" text="Once more"></h2>
<button t0Button (action)="headline.replay()">Play again</button>
```

## Accessibility

- A screen reader reads the whole headline once. The moving parts are hidden from it.
- With reduced motion the headline is shown at once, and `replay()` only fades it in. With the motion level at `none` nothing moves or fades.
- The headline is visible on the server, in print, and in a page whose scripts did not run.
- The letters of a script that joins them, such as Arabic, stay together in their word. A headline that mixes right-to-left and left-to-right letters enters as one.

## API Reference

The `t0TextReveal` component goes on a heading.

| Input     | Type                           | Default              |
| --------- | ------------------------------ | -------------------- |
| `text`    | `string`                       | required             |
| `by`      | `"word" \| "char" \| "line"`   | `"word"`             |
| `variant` | `"rise" \| "fade" \| "blur"`   | `"rise"`             |
| `margin`  | `string`                       | `"0px 0px -10% 0px"` |
| `class`   | `string`                       | -                    |

`margin` grows the screen that the headline has to enter, or shrinks it with a negative value. By default the headline plays once it is past the bottom 10% of the screen.

When `text` changes after the entrance has played, the parts that differ enter again. For a text that changes often, use `t0TextSplit` of `@/lib/text`.
