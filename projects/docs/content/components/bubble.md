---
title: Bubble
description: Displays conversational content in a message bubble. Supports variants, alignment, grouping, reactions, and collapsible content.
---

::preview name="bubble" style="rhea" previewClass="h-auto theme-blue"

The `t0Bubble` directive displays framed conversational content. Use it for chat text, short structured output, quoted replies, suggestions, and reactions.

For full-featured chat interfaces, use the [`Message`](/docs/components/message) component. `t0Bubble` is intentionally scoped to the bubble surface. Place avatars, names, timestamps, metadata, and message-level actions in [`Message`](/docs/components/message).

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/bubble
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install class-variance-authority clsx tailwind-merge
```

::step Copy and paste the following code into your project.

::source name="bubble" title="components/ui/bubble/bubble.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { Bubble, BubbleContent, BubbleReactions } from '@/components/ui/bubble/bubble';
```

```angular-html
<div t0Bubble>
  <div t0BubbleContent>I checked the registry output and removed the stale route.</div>
  <div t0BubbleReactions role="img" aria-label="Reaction: thumbs up">
    <span>👍</span>
  </div>
</div>
```

## Composition

Use the following composition to build a bubble:

```text
t0Bubble
├── t0BubbleContent
└── t0BubbleReactions
```

Use `t0BubbleGroup` to group consecutive bubbles from the same sender:

```text
t0BubbleGroup
├── t0Bubble
│   └── t0BubbleContent
└── t0Bubble
    └── t0BubbleContent
```

## Features

- Seven visual variants, from a strong primary bubble to unframed ghost content
- Start and end alignment for sender and receiver bubbles
- Reactions that anchor to the bubble edge with configurable side and alignment
- Bubbles size to their content, up to 80% of the container width
- Pressable content: put `t0BubbleContent` on a `<button>` or an `<a>` for link and button bubbles
- Customizable styling through the `class` input on every part

## Variants

Use the `variant` input to change the visual treatment of the bubble.

::preview name="bubble-variants" style="rhea" previewClass="h-auto theme-blue"

| Variant       | Description                                            |
| ------------- | ------------------------------------------------------ |
| `default`     | A strong primary bubble, usually for the current user. |
| `secondary`   | The standard neutral bubble for conversation content.  |
| `muted`       | A lower-emphasis bubble for quiet supporting content.  |
| `tinted`      | A subtle primary-tinted bubble.                        |
| `outline`     | A bordered bubble for secondary or rich content.       |
| `ghost`       | Unframed content for assistant text or rich content.   |
| `destructive` | A destructive bubble for error or failed actions.      |

A bubble sizes to its content, up to 80% of the container width. The `ghost` variant removes the max-width so assistant text and rich content can span the full row.

## Alignment

Use the `align` input on `t0Bubble` to align the bubble to the start or end of the conversation. The bubble moves within a column that is `flex flex-col`, as `t0BubbleGroup` is.

::preview name="bubble-alignment" style="rhea" previewClass="h-auto theme-blue"

| align   | Description                                        |
| ------- | -------------------------------------------------- |
| `start` | Align the bubble to the start of the conversation. |
| `end`   | Align the bubble to the end of the conversation.   |

**Note:** When building chat interfaces, you probably want to use alignment on the `Message` component itself, not the bubble. Set `align="end"` on the `t0Message` around a bubble and the bubble moves to the end with it.

## Bubble Group

Use `t0BubbleGroup` to group consecutive bubbles from the same sender. Note the `align` input should be set on each `t0Bubble`, not on the `t0BubbleGroup`.

```text
t0BubbleGroup
├── t0Bubble
│   └── t0BubbleContent
└── t0Bubble
    └── t0BubbleContent
```

::preview name="bubble-group" style="rhea" previewClass="h-auto theme-blue"

## Links and Buttons

You can turn a bubble into a link or button by putting `t0BubbleContent` on a `<button>` or an `<a>`. Add `uiButton` from `@ui-sdk/angular/button` to the same element: it reports the press through `(action)`, and an agent finds the bubble by its text and can press it.

::preview name="bubble-link-button" style="rhea" previewClass="h-auto theme-blue"

```ts showLineNumbers
import { Component } from '@angular/core';
import { Button } from '@ui-sdk/angular/button';
import { Bubble, BubbleContent } from '@/components/ui/bubble/bubble';

@Component({
  selector: 'app-bubble-link-demo',
  imports: [Bubble, BubbleContent, Button],
  template: `
    <div t0Bubble variant="muted">
      <button t0BubbleContent uiButton>Click here</button>
    </div>
  `,
})
export class BubbleLinkDemo {}
```

## Reactions

Use `t0BubbleReactions` for bubble reactions. You can use it to display reactions or quick action buttons. Use the `side` and `align` inputs to position the row — `side="top"` anchors it to the upper edge. Reactions overlap the bubble edge, so leave vertical space between rows — the examples below use a larger `gap` for this reason.

::preview name="bubble-reactions" style="rhea" previewClass="h-auto theme-blue"

## Show More / Collapsible

Long bubble content can be composed with [`Collapsible`](/docs/components/collapsible) to allow for a show more or show less interaction. Use the `t0CollapsibleTrigger` directive to trigger the collapsible content.

::preview name="bubble-collapsible" style="rhea" previewClass="h-auto theme-blue"

## Tooltip

Wrap a bubble in a [`Tooltip`](/docs/components/tooltip) to reveal metadata on hover, such as when a message was read.

::preview name="bubble-tooltip" style="rhea" previewClass="h-auto theme-blue"

## Popover

Pair a bubble with a [`Popover`](/docs/components/popover) to surface more information on demand, such as the full error message for a failed action.

::preview name="bubble-popover" style="rhea" previewClass="h-auto theme-blue"

## Accessibility

`t0Bubble` renders the presentational message surface. Keep conversation-level semantics on the surrounding container and follow the guidelines below.

### Labeling Reactions

Reactions render as a row of emoji. A screen reader reads each glyph with no context, and counters like `+8` are announced as "plus eight". Group the row as a single image with a descriptive `aria-label` so it announces once. `role="img"` also hides the individual emoji from assistive tech, so no `aria-hidden` is needed.

```angular-html showLineNumbers
<div t0BubbleReactions role="img" aria-label="Reactions: thumbs up, fire, and 8 more">
  <span>👍</span>
  <span>🔥</span>
  <span>+8</span>
</div>
```

When reactions are interactive, render buttons instead, leave the role out, and give icon-only buttons an `aria-label`.

```angular-html showLineNumbers
<div t0BubbleReactions>
  <button t0Button aria-label="Thumbs up" variant="secondary" size="icon-xs">
    <svg lucideThumbsUp></svg>
  </button>
</div>
```

### Interactive Bubbles

When a bubble is clickable, put `t0BubbleContent` on a real `<button>` or `<a>` with `uiButton` so it is focusable and exposes the correct role. `t0BubbleContent` ships a visible focus ring for interactive elements, and the accessible name comes from the bubble text. No extra label is needed.

```angular-html showLineNumbers
<div t0Bubble variant="muted" align="end">
  <button t0BubbleContent uiButton (action)="reply()">I forgot my password</button>
</div>
```

### Meaning Beyond Color

Bubble variants signal role and tone with color. Pair them with text, alignment, or icons so meaning is not conveyed by color alone. For a `destructive` bubble, keep the error context in the message text rather than relying on the color treatment.

## API Reference

### Bubble

The `t0Bubble` directive is the root bubble wrapper.

| Input     | Type                                                                                       | Default     | Description                                      |
| --------- | ------------------------------------------------------------------------------------------ | ----------- | ------------------------------------------------ |
| `variant` | `"default" \| "secondary" \| "muted" \| "tinted" \| "outline" \| "ghost" \| "destructive"` | `"default"` | The bubble visual treatment.                     |
| `align`   | `"start" \| "end"`                                                                         | `"start"`   | The inline alignment of the bubble.              |
| `class`   | `ClassValue`                                                                               | -           | Additional classes to apply to the root element. |

### BubbleContent

The `t0BubbleContent` directive is the bubble content wrapper. It takes its colors from the `variant` of the `t0Bubble` around it. On a `<button>` or an `<a>` with `uiButton`, it also takes the inputs and the `(action)` output of a ui-sdk button.

| Input   | Type         | Default | Description                                         |
| ------- | ------------ | ------- | --------------------------------------------------- |
| `class` | `ClassValue` | -       | Additional classes to apply to the content element. |

### BubbleReactions

The `t0BubbleReactions` directive displays overlapped reactions for a bubble. Place it inside the `t0Bubble`, after the content.

| Input   | Type                | Default    | Description                                      |
| ------- | ------------------- | ---------- | ------------------------------------------------ |
| `side`  | `"top" \| "bottom"` | `"bottom"` | The side of the bubble to anchor the reactions.  |
| `align` | `"start" \| "end"`  | `"end"`    | The inline alignment of the reactions.           |
| `class` | `ClassValue`        | -          | Additional classes to apply to the reaction row. |

### BubbleGroup

The `t0BubbleGroup` directive groups consecutive bubbles from the same sender.

| Input   | Type         | Default | Description                                    |
| ------- | ------------ | ------- | ---------------------------------------------- |
| `class` | `ClassValue` | -       | Additional classes to apply to the group root. |
