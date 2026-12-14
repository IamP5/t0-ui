---
title: Message
description: Displays a message in a conversation, with optional avatar, header, footer, and alignment.
---

::preview name="message" style="rhea" previewClass="h-auto theme-blue bg-surface dark:bg-background"

The `t0Message` directive lays out a single message in a conversation. It handles the avatar, alignment, header, and footer around the message surface.

For AI apps, you can render reasoning steps, tool calls and assistant messages using the `t0Message` directive.

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/message
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install clsx tailwind-merge
```

::step Copy and paste the following code into your project.

::source name="message" title="components/ui/message/message.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar/avatar';
import { Bubble, BubbleContent } from '@/components/ui/bubble/bubble';
import { Message, MessageAvatar, MessageContent } from '@/components/ui/message/message';
```

```angular-html showLineNumbers
<div t0Message>
  <div t0MessageAvatar>
    <span t0Avatar>
      <img t0AvatarImage src="https://github.com/shadcn.png" alt="@shadcn" />
      <span t0AvatarFallback>CN</span>
    </span>
  </div>
  <div t0MessageContent>
    <div t0Bubble>
      <div t0BubbleContent>How can I help you today?</div>
    </div>
  </div>
</div>
```

**Note:** `t0Message` owns the row layout: avatar, alignment, header, and footer. Render the visible message surface inside it with [`t0Bubble`](/docs/components/bubble). For the scroll container around a conversation, use [`t0MessageScroller`](/docs/components/message-scroller).

## Composition

Use the following composition to build a message:

```text
t0Message
├── t0MessageAvatar
└── t0MessageContent
    ├── t0MessageHeader
    ├── t0Bubble
    └── t0MessageFooter
```

Use `t0MessageGroup` to stack consecutive messages from the same sender:

```text
t0MessageGroup
├── t0Message
└── t0Message
```

## Features

- Start and end alignment for sender and receiver rows through the `align` input
- Avatar slot that anchors to the bottom of the message and stays clear of the footer
- Header and footer slots for sender names, status, and message actions
- Footer follows the message side; actions stay aligned on `align="end"` rows
- Group wrapper for stacking consecutive messages from the same sender
- Customizable styling through the `class` input on every part

## Avatar

Use `t0MessageAvatar` to render an avatar next to the message. Set `align="end"` on the message to align the avatar to the end of the message. Write the avatar first in the template either way: `align="end"` reverses the row.

::preview name="message-avatar" style="rhea" previewClass="h-auto theme-blue bg-surface dark:bg-background"

| align   | Description                                         |
| ------- | --------------------------------------------------- |
| `start` | Align the message to the start of the conversation. |
| `end`   | Align the message to the end of the conversation.   |

## Group

Use `t0MessageGroup` to stack consecutive messages from the same sender. Render an empty `t0MessageAvatar` on the earlier messages to keep them aligned with the avatar on the last one.

::preview name="message-group" style="rhea" previewClass="h-auto theme-blue bg-surface dark:bg-background"

## Header and Footer

Use `t0MessageHeader` for a sender name and `t0MessageFooter` for metadata such as a delivery or read status.

::preview name="message-header-footer" style="rhea" previewClass="h-auto theme-blue bg-surface dark:bg-background"

## Actions

Place message-level actions in `t0MessageFooter`, such as copy, retry, or feedback buttons.

::preview name="message-actions" style="rhea" previewClass="h-auto theme-blue bg-surface dark:bg-background"

## Attachment

::preview name="message-attachment" style="rhea" previewClass="h-auto theme-blue bg-surface dark:bg-background"

## Accessibility

The message parts are presentational layout directives: none of them sets a role or a name, and none is a control. Accessibility comes from the content you place inside them.

### Label icon-only actions

Action buttons in `t0MessageFooter` are usually icon-only, so give each one an `aria-label`.

```angular-html showLineNumbers
<div t0MessageFooter>
  <button t0Button variant="ghost" size="icon" aria-label="Copy">
    <svg lucideCopy />
  </button>
</div>
```

`t0MessageAvatar` is the round frame only. Name the avatar inside it: give its image an `alt`, or put `role="img"` and an `aria-label` on a `t0Avatar` that has no image and hide its initials with `aria-hidden="true"`.

### Status updates

For in-progress messages, use a [`t0Marker`](/docs/components/marker) with `role="status"` so assistive tech announces the update as it appears.

```angular-html showLineNumbers
<div t0Message>
  <div t0Marker role="status">
    <span t0MarkerIcon>
      <svg t0Spinner></svg>
    </span>
    <span t0MarkerContent>Checking the logs...</span>
  </div>
</div>
```

## New Messages

A new message can rise into its place while it fades in. Add `t0Presence` and four motion classes to the `t0Message`. `presenceList` says which messages came after its first reading of the list, so the messages that are there then stay still. `t0Flip` moves the older messages up to make room.

::preview name="message-new-messages" style="rhea" previewClass="h-auto theme-blue bg-surface dark:bg-background"

Install them with `npx shadcn@4.24.1 add @t0/presence @t0/flip`.

```ts showLineNumbers
import { presenceList } from '@/lib/presence';

readonly rows = presenceList(this.messages, (message) => message.id);
```

```angular-html showLineNumbers
<div t0Flip>
  @for (row of rows(); track row.item.id) {
    <div
      t0Message
      class="motion-presence motion-fade motion-slide motion-slide-from-bottom"
      [t0FlipItem]="row.item.id"
      [t0Presence]="row.present"
      [presenceEnter]="row.added"
      (exited)="row.done()"
    >
      <div t0MessageContent>...</div>
    </div>
  }
</div>
```

A saved conversation that comes from a server is not there yet when the page opens, and a list that starts empty counts all of it as new. Put the messages in a component of their own and create it once they have arrived, so its first reading holds them all:

```angular-html showLineNumbers
@if (messages.hasValue()) {
  <app-transcript [messages]="messages.value()" />
}
```

With reduced motion the message only fades. With the motion level at `none` it is there at once. Inside a [`t0MessageScroller`](/docs/components/message-scroller), put the attributes of `t0Presence` on the `t0MessageScrollerItem` and not on the message: a row cuts off what its content draws below its edge. Leave `t0Flip` out there, because the scroller moves the older messages itself.

Do not animate the words of a reply that streams. The text already moves as it arrives.

## Typing

Show three dots in a bubble while the other side writes. `motion-pulse` fades each dot, and `--motion-index` sets its turn. Put the reply in the same bubble, so the row keeps its place when the text arrives. `t0AutoSize` of `@t0/auto-size` with `motion-morph` grows the bubble to the width of the text.

::preview name="message-typing" style="rhea" previewClass="h-auto theme-blue bg-surface dark:bg-background"

The dots are hidden from screen readers. The bubble has `role="status"`, which announces the hidden text "Olivia is typing" and then the reply. Leave the role out when the messages are in a `t0MessageScrollerContent`, which is a live region itself. With reduced motion the dots stand still.

## API Reference

### Message

The `t0Message` directive goes on the `div` of one row. It sets `data-align`, which the avatar, content and footer style from, and removes the `align` attribute from the element, so a `div`'s legacy `align` does not set `text-align`.

| Input   | Type               | Default   |
| ------- | ------------------ | --------- |
| `align` | `"start" \| "end"` | `"start"` |
| `class` | `ClassValue`       | -         |

### MessageGroup

The `t0MessageGroup` directive stacks consecutive messages from the same sender with a smaller gap. It takes a `class`.

### MessageAvatar

The `t0MessageAvatar` directive is the avatar slot, aligned to the bottom of the message. When the message has a `t0MessageFooter`, the avatar shifts up to stay aligned with the message surface instead of the footer. It takes a `class`.

### MessageContent

The `t0MessageContent` directive wraps the header, message surface, and footer. On an `align="end"` row it aligns each part inside it, every child with a `data-slot`, to the end, so a `t0Bubble` needs no `align` of its own. It takes a `class`.

### MessageHeader

The `t0MessageHeader` directive displays content above the message, such as a sender name. Like every part inside `t0MessageContent`, it moves to the end on an `align="end"` row. It loses its side padding when the message holds a `variant="ghost"` bubble. It takes a `class`.

### MessageFooter

The `t0MessageFooter` directive displays content below the message, such as status or actions. It aligns to the message side, and loses its side padding when the message holds a `variant="ghost"` bubble. It takes a `class`.
