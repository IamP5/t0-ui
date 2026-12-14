---
title: Code Block
description: Displays code, terminal output and diffs with an optional header, line numbers and a copy button.
---

::preview name="code-block" style="rhea" previewClass="h-auto"

`t0CodeBlock` displays code, terminal output, logs and diffs. It has a header with a title and actions, line numbers, wrapping, diff and highlighted lines, and a small size for tool output in a [Trace](/docs/components/trace).

Syntax highlighting is optional and lives in a separate item, so a block that only shows plain output stays small.

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/code-block
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @lucide/angular @ui-sdk/angular@0.1.0-beta.25 @ui-sdk/core@0.1.0-beta.25 class-variance-authority clsx tailwind-merge
```

::step Install the required t0-ui dependencies:

```bash
npx shadcn@4.24.1 add @t0/button
```

::step Copy and paste the following code into your project.

::source name="code-block" title="components/ui/code-block/code-block.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

`code-block` does not install the highlighter. For [syntax highlighting](#syntax-highlighting), add `use-highlighted-code`, which brings `lib/highlighter.ts` and `shiki` with it:

```bash
npx shadcn@4.24.1 add @t0/use-highlighted-code
```

## Usage

```ts showLineNumbers
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockFooter,
  CodeBlockHeader,
  CodeBlockLine,
  CodeBlockTitle,
} from '@/components/ui/code-block/code-block';
```

```angular-html showLineNumbers
<div t0CodeBlock>
  <div t0CodeBlockHeader>
    <div t0CodeBlockTitle>Terminal</div>
    <div t0CodeBlockActions>
      <button t0CodeBlockCopyButton [value]="output"></button>
    </div>
  </div>
  <pre t0CodeBlockContent [code]="output"></pre>
</div>
```

## Composition

```text
t0CodeBlock
├── t0CodeBlockHeader
│   ├── t0CodeBlockTitle
│   └── t0CodeBlockActions
│       └── t0CodeBlockCopyButton
├── t0CodeBlockActions (floating, when there is no header)
├── t0CodeBlockContent
│   └── t0CodeBlockLine
└── t0CodeBlockFooter
```

`t0CodeBlockContent` takes plain code in its `code` input, or a list of `t0CodeBlockLine` as content. Use lines when you need line variants or highlighted tokens.

Angular keeps the whitespace inside a `<pre>`. Write the `@for` blocks and the spans of the content on one line, with no space or line break between them, or the space shows in the code.

## Features

- **It streams cheaply.** Code passed to `code` renders as one text node, and `highlightedCode` tokenizes only the new lines as code arrives.
- **It copies cleanly.** Line numbers and diff markers are left out of a selection, and blank lines survive the copy.
- **It reads left to right.** The content is always `dir="ltr"`. The header follows the page direction.
- **It highlights without WASM.** `highlightedCode` uses Shiki's JavaScript engine, loads each language on first use and renders ANSI colors in terminal output. Shiki, its themes and every language are dynamic imports, so an app pays for them on the first highlight.
- **It fits where code shows up.** Use it in a message, a Trace line, Tabs, a Dialog or a `typeset` container.
- **It scrolls by keyboard.** The content is focusable, and floating actions show on focus as well as on hover.

## Basic

Pass the code to the `code` input of `t0CodeBlockContent`. It renders as one text node, so it stays cheap while output streams.

::preview name="code-block-basic" style="rhea" previewClass="h-auto"

## Header

`t0CodeBlockHeader` holds a `t0CodeBlockTitle` and `t0CodeBlockActions`. `t0CodeBlockCopyButton` copies its `value`.

::preview name="code-block-header" style="rhea" previewClass="h-auto"

A long title truncates. To link the title to a file, wrap `t0CodeBlockTitle` in an anchor.

```angular-html showLineNumbers
<div t0CodeBlockHeader>
  <a href="/files/route.ts">
    <div t0CodeBlockTitle>app/api/chat/route.ts</div>
  </a>
</div>
```

## Actions

`t0CodeBlockActions` holds any number of buttons. For a wrap toggle, keep the state in a signal and pass it to `wrap`.

::preview name="code-block-actions" style="rhea" previewClass="h-auto"

```angular-html showLineNumbers
<div t0CodeBlockActions>
  <button
    t0Button
    variant="ghost"
    size="icon-xs"
    aria-label="Wrap lines"
    [attr.aria-pressed]="wrap()"
    (action)="wrap.set(!wrap())"
  >
    <svg lucideTextWrap />
  </button>
  <button t0CodeBlockCopyButton [value]="output"></button>
</div>
<pre t0CodeBlockContent [wrap]="wrap()" [code]="output"></pre>
```

## Floating Actions

Without a header, put `t0CodeBlockActions` directly inside `t0CodeBlock`. The actions float at the top end and stay hidden until the block is hovered or focused. They always show on touch screens.

::preview name="code-block-floating-actions" style="rhea" previewClass="h-auto"

## Line Numbers

Add `lineNumbers` to `t0CodeBlockContent`. Code passed to `code` is split into lines, and the numbers are not copied with a selection.

::preview name="code-block-line-numbers" style="rhea" previewClass="h-auto"

## Start Line

Set `startLine` to number lines from a given line, for a snippet from the middle of a file. The gutter grows to fit the widest number.

::preview name="code-block-start-line" style="rhea" previewClass="h-auto"

## Wrap

Long lines scroll by default. Add `wrap` to wrap them, which suits tool output and error messages. To let the reader toggle it, see [Actions](#actions).

::preview name="code-block-wrap" style="rhea" previewClass="h-auto"

## Highlighted Lines

Render each line as a `t0CodeBlockLine` and set `variant="highlighted"` on the lines to call out.

::preview name="code-block-highlighted-lines" style="rhea" previewClass="h-auto"

## Diff

Set `variant="added"` or `variant="removed"` on a `t0CodeBlockLine`. Each one adds a `+` or `−` marker.

::preview name="code-block-diff" style="rhea" previewClass="h-auto"

## Height

Cap the height with a `max-h-*` class on `t0CodeBlockContent`. The content scrolls inside the block.

::preview name="code-block-height" style="rhea" previewClass="h-auto"

`t0CodeBlockContent` fades its edges with [`scroll-fade`](/docs/utils/scroll-fade) as it scrolls: left and right by default, top and bottom when it wraps. Add `scroll-fade-y` to a capped block that does not wrap.

## Show More

`t0CodeBlockFooter` is a slot below the content. For Show More, cap the content while it is collapsed and put a ghost `xs` `t0Button` in the footer.

::preview name="code-block-show-more" style="rhea" previewClass="h-auto"

```angular-html showLineNumbers
<pre
  t0CodeBlockContent
  [id]="id"
  [class]="expanded() ? '' : 'max-h-64 overflow-y-hidden scroll-fade-y'"
  [code]="code"
></pre>
<div t0CodeBlockFooter class="justify-center">
  <button
    t0Button
    variant="ghost"
    size="xs"
    [attr.aria-expanded]="expanded()"
    [attr.aria-controls]="id"
    (action)="expanded.set(!expanded())"
  >
    {{ expanded() ? 'Show less' : 'Show more' }}
  </button>
</div>
```

### Max Height

To keep a long block from taking over the page, raise the cap instead of removing it. The expanded content scrolls, and the edges fade as you scroll.

::preview name="code-block-show-more-scroll" style="rhea" previewClass="h-auto"

## Size

Use `size="sm"` for tool and [Trace](#trace) output. It has tighter padding and `text-xs` text.

::preview name="code-block-size" style="rhea" previewClass="h-auto"

## Destructive

Use `variant="destructive"` for errors and failed output.

::preview name="code-block-destructive" style="rhea" previewClass="h-auto"

## Trace

Put a `t0CodeBlock` with `size="sm"` in `t0TraceCollapsiblePanel` for tool and terminal output. Add `wrap` and a `max-h-64` class to `t0CodeBlockContent` so long output wraps and scrolls inside the trace. The block sets its own text color, so `t0TraceCollapsiblePanel` does not mute it.

::preview name="code-block-trace" style="rhea" previewClass="h-auto"

## Tabs

Show several files with [Tabs](/docs/components/tabs), one `t0CodeBlock` in each `t0TabsPanel`.

::preview name="code-block-tabs" style="rhea" previewClass="h-auto"

## Message

Put a `t0CodeBlock` between paragraphs inside a [Message](/docs/components/message).

::preview name="code-block-chat" style="rhea" previewClass="h-auto"

## Typeset

A `t0CodeBlock` inside a [`typeset`](/docs/typeset) container keeps its own styles and gets the same space above as a paragraph.

::preview name="code-block-typeset" style="rhea" previewClass="h-auto"

## RTL

To enable RTL support in t0-ui, see the [RTL configuration guide](/docs/rtl). Code always reads left to right. The header follows the page direction.

::preview name="code-block-rtl" style="rhea" direction="rtl"

## Syntax Highlighting

`highlightedCode` from `@/lib/use-highlighted-code` highlights with [Shiki](https://shiki.style) and returns a signal with one entry per line. Each line is a list of tokens. Draw each token as a span with `HIGHLIGHT_TOKEN_CLASS` from `@/lib/highlighter` and the token's `style`, which carries the colors of the light and the dark theme.

::preview name="code-block-highlighting" style="rhea" previewClass="h-auto"

```ts showLineNumbers
import { HIGHLIGHT_TOKEN_CLASS } from '@/lib/highlighter';
import { highlightedCode } from '@/lib/use-highlighted-code';

export class JsonOutput {
  protected readonly tokenClass = HIGHLIGHT_TOKEN_CLASS;
  protected readonly lines = highlightedCode(
    () => code,
    () => 'json',
  );
}
```

```angular-html showLineNumbers
<div t0CodeBlock>
  <pre t0CodeBlockContent>@for (line of lines(); track $index) {<span t0CodeBlockLine>@for (token of line; track $index) {<span [class]="tokenClass" [style]="token.style">{{ token.content }}</span>}</span>}</pre>
</div>
```

Shiki uses its JavaScript regex engine, so there is no WASM to load. Call `highlightedCode` in an injection context, such as a field initializer.

### Languages

Each language loads the first time it is used. Edit the list in `lib/highlighter.ts`. A language that is not in the list renders as plain text.

::preview name="code-block-languages" style="rhea" previewClass="h-auto"

The list ships with `bash`, `css`, `diff`, `html`, `javascript`, `json`, `jsx`, `markdown`, `python`, `sql`, `tsx`, `typescript` and `yaml`, plus aliases such as `ts`, `js`, `sh` and `yml`.

### Terminal Output

Pass `'ansi'` as the language to render the colors in terminal output. Without it, escape codes show as text.

::preview name="code-block-ansi" style="rhea" previewClass="h-auto"

ANSI colors do not carry from one line to the next.

### Streaming

While the code streams, `highlightedCode` tokenizes only the new lines, starting where the last line left off. Each complete line is tokenized once, and only the last line, which is still being written, is tokenized again.

::preview name="code-block-streaming" style="rhea" previewClass="h-auto"

## Accessibility

- `t0CodeBlockContent` goes on a `pre`, renders a `code` element inside it and always sets `dir="ltr"`, so code reads left to right on an RTL page.
- `t0CodeBlockContent` sets `tabindex="0"`, so keyboard users can focus it and scroll it.
- Floating actions show when focus is inside the block, not only on hover, so keyboard users can reach them.
- Line numbers are drawn by CSS with empty alternative text, so they are not copied and screen readers skip them.
- Diff lines carry a `+` or `−` marker as well as a tint, so the change does not rely on color.
- `t0CodeBlockCopyButton` is named "Copy", then "Copied" for two seconds after a successful copy, and ui-sdk's shared live region announces "Copied". On a page with more than one copy button, give each an `aria-label` with a word the others lack.
- Give a wrap toggle `aria-pressed` so its state is announced.
- Give a Show More button `aria-expanded` and point `aria-controls` at the `id` of `t0CodeBlockContent`.

## API Reference

### CodeBlock

The `t0CodeBlock` directive goes on a `div`. It is the surface that holds the header, the content and the footer.

| Input     | Type                         | Default     | Description                                                     |
| --------- | ---------------------------- | ----------- | --------------------------------------------------------------- |
| `variant` | `"default" \| "destructive"` | `"default"` | The tone of the block.                                          |
| `size`    | `"default" \| "sm"`          | `"default"` | `"sm"` has tighter padding and `text-xs` code, for tool output. |
| `class`   | `string`                     | -           | Additional classes to apply to the block.                       |

### CodeBlockHeader

The `t0CodeBlockHeader` directive goes on a `div`. It is a row above the content for a title and actions.

| Input   | Type     | Default | Description                                |
| ------- | -------- | ------- | ------------------------------------------ |
| `class` | `string` | -       | Additional classes to apply to the header. |

### CodeBlockTitle

The `t0CodeBlockTitle` directive goes on a `div`. It holds a filename or a label, with an optional icon, and truncates.

| Input   | Type     | Default | Description                               |
| ------- | -------- | ------- | ----------------------------------------- |
| `class` | `string` | -       | Additional classes to apply to the title. |

### CodeBlockActions

The `t0CodeBlockActions` directive goes on a `div`. It holds buttons at the end of the header. As a direct child of `t0CodeBlock`, it floats.

| Input   | Type     | Default | Description                                 |
| ------- | -------- | ------- | ------------------------------------------- |
| `class` | `string` | -       | Additional classes to apply to the actions. |

### CodeBlockCopyButton

The `t0CodeBlockCopyButton` component goes on a `button` and draws its own icons. It copies `value` to the clipboard and sets `data-copied` for two seconds. The check fades in where the copy icon fades out, and with the motion level at `none` it changes at once. It is a ui-sdk button, so it carries `data-slot="button"`.

| Input or output         | Type            | Default                   | Description                                                    |
| ----------------------- | --------------- | ------------------------- | -------------------------------------------------------------- |
| `value`                 | `string`        | -                         | Required. The text to copy.                                    |
| `variant`               | `ButtonVariant` | `"ghost"`                 | A `variant` of [Button](/docs/components/button).              |
| `size`                  | `ButtonSize`    | `"icon-xs"`               | A `size` of [Button](/docs/components/button).                 |
| `aria-label`            | `string`        | `"Copy"`, then `"Copied"` | A name of your own, for a page with more than one copy button. |
| `disabled`              | `boolean`       | `false`                   | Disables the button, such as while the code still streams.     |
| `focusableWhenDisabled` | `boolean`       | `false`                   | Keeps a disabled button in the tab order.                      |
| `class`                 | `string`        | -                         | Additional classes to apply to the button.                     |
| `(action)`              | `Action`        | -                         | Emits when the button is pressed.                              |

### CodeBlockContent

The `t0CodeBlockContent` component goes on a `pre`. It scrolls or wraps.

| Input         | Type      | Default | Description                                                                                      |
| ------------- | --------- | ------- | ------------------------------------------------------------------------------------------------ |
| `code`        | `string`  | -       | The code as text, in place of content. With `lineNumbers` each line becomes a `t0CodeBlockLine`. |
| `wrap`        | `boolean` | `false` | Wrap long lines instead of scrolling.                                                            |
| `lineNumbers` | `boolean` | `false` | Number each line.                                                                                |
| `startLine`   | `number`  | `1`     | The number of the first line, when `lineNumbers` is set.                                         |
| `class`       | `string`  | -       | Additional classes to apply to the content, such as `max-h-72`.                                  |

Without `code`, the content of the `pre` is drawn inside its `code` element: a list of `t0CodeBlockLine`, or plain text.

### CodeBlockLine

The `t0CodeBlockLine` component goes on a `span`. It is one line of code.

| Input     | Type                                                 | Default     | Description                              |
| --------- | ---------------------------------------------------- | ----------- | ---------------------------------------- |
| `variant` | `"default" \| "added" \| "removed" \| "highlighted"` | `"default"` | The state of the line.                   |
| `class`   | `string`                                             | -           | Additional classes to apply to the line. |

### CodeBlockFooter

The `t0CodeBlockFooter` directive goes on a `div`. It is a row below the content, such as for a Show More button.

| Input   | Type     | Default | Description                                |
| ------- | -------- | ------- | ------------------------------------------ |
| `class` | `string` | -       | Additional classes to apply to the footer. |

### highlightedCode

```ts
const lines = highlightedCode(() => code, () => language);
```

Returns a signal with one entry per line, each a list of tokens with `content` and `style`. It holds plain lines until the language has loaded, and for a language that is not in the list. Call it in an injection context.

| Argument   | Type           | Description                                                 |
| ---------- | -------------- | ----------------------------------------------------------- |
| `value`    | `() => string` | The code to highlight. A trailing newline is ignored.       |
| `language` | `() => string` | A language or alias from `lib/highlighter.ts`, or `"ansi"`. |
