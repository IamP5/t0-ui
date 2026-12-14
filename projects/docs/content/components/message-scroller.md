---
title: Message Scroller
description: A chat scroll container that anchors turns, opens saved transcripts, follows streamed responses, loads history without jumping, and jumps to any message.
---

::preview name="message-scroller" style="rhea" previewClass="h-auto theme-blue bg-surface dark:bg-background p-4 min-[480px]:p-8 min-[560px]:p-10 sm:px-10 sm:py-16"

## What Makes a Great Streaming Chat Experience

Building a chat interface used to be simple. You create an inverted list with an input. Type a message, it appends at the bottom. When a reply comes in, the list grows and scrolls. Done.

Streaming breaks that model. Messages arrive in chunks while you may still be reading, scrolling, or looking somewhere else entirely.

Now the challenge is preserving the reader's place while the conversation keeps changing. Get that wrong and the experience feels jumpy: people are pulled to the bottom, lose context, and have to find their way back.

In practice, this comes down to scroll: when to follow, when to hold, and when to let the reader decide. A great streaming chat should:

1. **Move only when the reader asked to move.** If someone is reading, don't pull them somewhere else. Auto-scroll should never be the default.
2. **Follow only while they're following.** If they're at the live edge, keep the stream in view. If they scroll away, leave them there.
3. **Every interaction is a signal.** Scrolling is not the only one. Selecting text, using the keyboard, opening a link, or searching should all stop the interface from moving.
4. **Start a new turn near the top of the viewport.** This gives the new turn somewhere it can be read from the beginning.
5. **Then stream in the answer.** The answer should grow into the screen, not immediately push everything away.
6. **Keep part of the previous conversation in context.** The prompt and reply should stay visually connected, and enough of the previous turn should remain visible so the reader knows where they are.
7. **Let new content arrive offscreen.** The conversation can keep streaming without changing what the reader is looking at.
8. **Show what's happening out of view.** Make it clear when a response is still streaming or when new messages have arrived.
9. **Make it easy to return to the latest reply.** A "Jump to latest" action should bring the reader back and resume following.
10. **Let people jump anywhere in the conversation.** Long threads need message links, search, unread markers, and direct navigation.
11. **Reopen where the reader left off.** A saved conversation should open at the last meaningful turn. Often this is the last user message. Not the absolute bottom.
12. **Keep the reader's place when layout changes.** Images load. Markdown expands. Code blocks render. Older messages appear above. None of that should make the reader lose their place.
13. **Handle interruptions without stealing position.** Stopping, retrying, regenerating, branching, or errors should not unexpectedly move the conversation.
14. **Stay responsive in long threads.** Streaming text, markdown, code, images, and long history should still feel responsive.
15. **Be accessible without the noise.** Keep the transcript navigable, preserve keyboard focus, and announce important events at a comfortable pace.

**Never move the reader against their intent.**

## MessageScroller

MessageScroller is a chat transcript scroller built for these behaviors. `t0MessageScrollerProvider` owns the scroll state and row behavior: opening position, new-turn anchoring, prepended history, visibility, and scroll controls. `t0MessageScroller` is the styled frame inside it, and follows streamed output with `stickToEnd`.

The scroller is scoped to the scroll viewport. It does not own messages, AI state, transport, persistence, branching, or model state. Your code stays focused on composing messages, markers, tools, attachments, and prompt inputs.

It gives you the scroll behavior that chat needs, without taking over the rest of the chat UI. And it stays fast in long conversations with rich markdown.

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/message-scroller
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
npx shadcn@4.24.1 add @t0/button
```

::step Copy and paste the following code into your project.

::source name="message-scroller" title="components/ui/message-scroller/message-scroller.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts showLineNumbers
import { Message } from '@/components/ui/message/message';
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  ScrollAreaViewport,
} from '@/components/ui/message-scroller/message-scroller';
```

```angular-html showLineNumbers
<div t0MessageScrollerProvider>
  <div t0MessageScroller>
    <section t0ScrollAreaViewport>
      <div t0MessageScrollerContent aria-label="Transcript">
        @for (message of messages(); track message.id) {
          <div t0MessageScrollerItem [messageId]="message.id" [scrollAnchor]="message.role === 'user'">
            <div t0Message>...</div>
          </div>
        }
      </div>
    </section>
    <button t0MessageScrollerButton></button>
  </div>
</div>
```

`t0MessageScroller` fills its parent, so place it inside a container with a height.

```angular-html showLineNumbers
<div class="flex h-screen flex-col">
  <div t0MessageScrollerProvider class="flex min-h-0 flex-1 flex-col">
    <div t0MessageScroller class="flex-1"><!-- transcript --></div>
  </div>
</div>
```

## Composition

```text
t0MessageScrollerProvider
└── t0MessageScroller
    ├── section t0ScrollAreaViewport
    │   └── t0MessageScrollerContent
    │       ├── t0MessageScrollerItem   (a message, marker, or row)
    │       ├── t0MessageScrollerItem
    │       └── t0MessageScrollerItem
    └── button t0MessageScrollerButton
```

- **`t0MessageScrollerProvider`**: the headless root. It owns the scroll state and the inputs for the opening position, anchoring and the edge threshold, and it holds the scroll commands and the visibility signals.
- **`t0MessageScroller`**: the styled frame. It is ui-sdk's scroll area, so it takes `stickToEnd`, and it lays out the viewport and the button inside the provider.
- **`t0ScrollAreaViewport`**: the scrollable element, on a `<section>`. It receives native scroll events and keeps the visible row in place when older messages are added above. It renders ui-sdk's scroll area content element around your log, with a line at each end that measures the edges. Each end of it fades while messages are scrolled under it, so an edge never cuts a line of text in two.
- **`t0MessageScrollerContent`**: the transcript container. It holds the rows and is a live region for new messages.
- **`t0MessageScrollerItem`**: the transcript row. Wrap every direct child of the content so the scroller can measure, anchor, keep the place of, track the visibility of, and jump to it. An item can be a message, marker, typing indicator, separator, join or leave event, or "load earlier" row.
- **`t0MessageScrollerButton`**: the scroll control. It scrolls to the start or end of the transcript and is inert until there is content in its direction. The button to the end also waits while the scroller itself scrolls there, with a new turn or after a press.

## Core Concepts

### Anchoring Turns

A turn is the part of the conversation that starts a new exchange. In a simple AI chat, that is usually the user's message and the assistant reply that follows.

An anchor is the row the viewport should treat as the start of that turn. Mark that row with `scrollAnchor`. When a new anchor is added at the end, the viewport moves it near the top and keeps a peek of the previous item above it, so the new turn does not feel detached from its context.

```angular-html showLineNumbers
<!-- This tells the scroller to anchor the user's message for the next turn. -->
<div t0MessageScrollerItem [messageId]="message.id" [scrollAnchor]="message.role === 'user'"></div>
```

Scroll anchors are not tied to message role. You can turn any row into an anchor: a user message, a system marker, a handoff event, or anything else that starts a meaningful turn. The scroller only needs to know which row should anchor the viewport.

In the following example, the user's message is anchored. When you send a new message, the viewport anchors it near the top and adds the assistant reply below it. Toggle the anchor to the assistant's message to see the difference.

::preview name="message-scroller-anchoring" style="rhea" previewClass="h-auto theme-blue bg-surface dark:bg-background p-4 min-[480px]:p-8 min-[560px]:p-10 sm:px-10 sm:py-16"

### Group Chat

In a group chat, the turn boundary is more specific than "the user message". It is often the message that asks the model to respond, or a marker like "Marcus joined the chat". Typing indicators and history controls usually should not anchor.

Because anchoring is role-independent, you can anchor a marker just as easily as a message.

```angular-html showLineNumbers
<div t0MessageScrollerItem messageId="marcus-joined" scrollAnchor>
  <div t0Marker variant="separator">
    <span t0MarkerContent>Marcus joined the chat</span>
  </div>
</div>
```

::preview name="message-scroller-group-chat" style="rhea" previewClass="h-auto theme-blue bg-surface dark:bg-background p-4 min-[480px]:p-8 min-[560px]:p-10 sm:px-10 sm:py-16"

### Keeping Context Visible

When a new turn starts, it should still feel like part of the same continuous thread. `scrollPreviousItemPeek` keeps a slice of the previous item visible above the anchor, so the reader keeps their context instead of feeling like the conversation restarted on a blank page.

```angular-html showLineNumbers
<!-- Keep 64px of the previous turn visible above the newly anchored row. -->
<div t0MessageScrollerProvider scrollPreviousItemPeek="64">
  <div t0MessageScroller><!-- anchored turns --></div>
</div>
```

The peek is 64 pixels by default. `scrollMargin` on the provider adds space above the anchored row as well. Adjust the peek amount in the example below to see how it affects the conversation.

::preview name="message-scroller-previous-context" style="rhea" previewClass="h-auto theme-blue bg-surface dark:bg-background p-4 min-[480px]:p-8 min-[560px]:p-10 sm:px-10 sm:py-16"

### Following the Live Edge

When the reader is at the live edge, either because they stayed there or returned there, `stickToEnd` keeps streamed replies in view as they grow. It is an input of ui-sdk's scroll area, so it goes on `t0MessageScroller`, where shadcn sets `autoScroll` on the provider. Scrolling toward the top releases the view, by wheel, touch, keyboard or the scrollbar, and scrolling back to the end follows again. New chunks can arrive without moving a reader who scrolled away.

`stickToEnd` composes with turn anchoring. When a new turn anchors near the top, the log gets the height that lets the turn sit there, so the end of the transcript is where the turn sits. The view stays put while the reply streams into the room below the turn, and once the reply fills the viewport the view follows the end again.

```angular-html showLineNumbers
<div t0MessageScrollerProvider>
  <div t0MessageScroller stickToEnd><!-- streamed turns --></div>
</div>
```

::preview name="message-scroller-streaming" style="rhea" previewClass="h-auto theme-blue bg-surface dark:bg-background p-4 min-[480px]:p-8 min-[560px]:p-10 sm:px-10 sm:py-16"

Calling `scrollToEnd()` on the provider, or pressing `t0MessageScrollerButton`, follows the end again when `stickToEnd` is set, so a reader who scrolled away can return to the live edge and keep following. The root and the viewport have `data-autoscrolling` while that scroll to the latest message runs, so you can style the transition. The viewport hides its scrollbar during it, and the button to the end stays away until the scroll ends or the reader stops it.

### Opening Saved Threads

It can seem reasonable to reopen a saved thread at the absolute end of the transcript, but that often drops the reader into the conversation without enough context. A better choice is `"last-anchor"`: show the last meaningful turn, like the user's latest message, with the reply below it.

That gives the reader an immediate place in the thread. They can see what they asked, where the answer starts, and continue from there without reconstructing the conversation from the bottom edge.

```angular-html showLineNumbers
<div t0MessageScrollerProvider defaultScrollPosition="last-anchor">
  <div t0MessageScroller><!-- transcript --></div>
</div>
```

::preview name="message-scroller-opening-position" style="rhea" previewClass="h-auto theme-blue bg-surface dark:bg-background p-4 min-[480px]:p-8 min-[560px]:p-10 sm:px-10 sm:py-16" hideCode

`"last-anchor"` is keyed on `scrollAnchor`, not message role. It scrolls the last row with `scrollAnchor` to the top of the viewport, as far as the transcript lets it scroll. If no row has `scrollAnchor`, it opens at the end. The default is `"end"`.

Use `"start"` when you want to resume at the beginning of a conversation, or `"end"` when the absolute latest message is the right place to land. The position is applied once, when the first rows render: to open a transcript at a new position, render a new provider, as the example does for each tab.

### Avoiding a Flash on Reload

A scroll container always opens at the top. HTML has no way to set `scrollTop`, so a transcript rendered on the server shows the oldest messages first. After the app starts, `defaultScrollPosition` moves the view, and you see a jump.

When `defaultScrollPosition` is `"end"` or `"last-anchor"`, the root and the viewport have `data-pending-scroll` until that position is applied. The styled viewport stays invisible while the attribute is present, so you see the frame instead of the jump. `"start"` does not need this.

shadcn's page adds an inline script after the viewport to show `"end"` on the first paint. Angular removes `<script>` elements from component templates, so t0 has no form of that script: the viewport stays invisible until the app has started and applied the position, which is one frame after the first rows render.

### Loading Earlier Messages

Loading earlier messages should not move the conversation the reader is already looking at. When older rows are added above the current transcript, `t0ScrollAreaViewport` keeps the first visible row where it was, so the reader stays in the same place while history loads above them.

This is on by default through the `preserveScrollOnPrepend` input of the viewport.

::preview name="message-scroller-load-history" style="rhea" previewClass="h-auto theme-blue bg-surface dark:bg-background p-4 min-[480px]:p-8 min-[560px]:p-10 sm:px-10 sm:py-16"

Track rows by a stable id in `@for`, such as `track message.id`. Angular then keeps each row's element when history is added, and the scroller keeps that element in place instead of guessing from whichever pixel happens to sit at the viewport edge.

### Animating New Messages

`t0MessageScrollerItem` can be animated directly. Put the theme's motion utilities on the item's `class`, keep `messageId` and `scrollAnchor` on it, and use transform and opacity for the entrance.

A common chat pattern is to animate the user's message when it is sent, then let the assistant reply stream into a regular row below it. Start the user row below its final position so it feels like it rises from the live edge of the viewport.

```angular-html showLineNumbers
<div
  t0MessageScrollerItem
  [messageId]="message.id"
  [scrollAnchor]="message.role === 'user'"
  [class]="message.role === 'user' ? 'motion-enter motion-fade motion-slide' : ''"
></div>
```

::preview name="message-scroller-animation" style="rhea" previewClass="h-auto theme-blue bg-surface dark:bg-background p-4 min-[480px]:p-8 min-[560px]:p-10 sm:px-10 sm:py-16"

Avoid animating height, margin, or padding for row entrances; those changes can fight the scroller's positioning work. The motion utilities animate only transform, opacity and filter, and they hold still when the reader prefers reduced motion, while the scroll behavior stays the same.

`motion-enter` plays each time a row is created, also for the saved messages a page opens with and for history that loads above. To play it only for a message that is added later, use `t0Presence` with the rows of `presenceList`, as [Message](/docs/components/message#new-messages) shows, and put them on the `t0MessageScrollerItem`.

`row.added` is also true for history that loads above, because those rows are new to the list. Leave them out with a condition of your own, such as the id or the time of the newest message the page opened with:

```angular-html showLineNumbers
<div
  t0MessageScrollerItem
  class="motion-presence motion-fade motion-slide motion-slide-from-bottom"
  [messageId]="row.item.id"
  [t0Presence]="row.present"
  [presenceEnter]="row.added && row.item.sentAt > openedAt"
  (exited)="row.done()"
></div>
```

### Jumping to Messages

Search results, permalinks, outline items, and toolbar buttons often need to drive the transcript from outside the message list. Take the provider for those controls, with a template reference or with `inject(MessageScrollerProvider)` in a component inside it. Both work anywhere inside the provider, including controls rendered outside the `t0MessageScroller` frame.

```angular-html showLineNumbers
<div t0MessageScrollerProvider #chat="t0MessageScrollerProvider">
  <button t0Button (click)="chat.scrollToMessage('intro', { align: 'start', behavior: 'smooth' })">Intro</button>
</div>
```

```ts showLineNumbers
readonly chat = inject(MessageScrollerProvider);
// this.chat.scrollToMessage(id), this.chat.scrollToEnd(), this.chat.scrollToStart()
```

::preview name="message-scroller-commands" style="rhea" previewClass="h-auto theme-blue bg-surface dark:bg-background p-4 min-[480px]:p-8 min-[560px]:p-10 sm:px-10 sm:py-16" hideCode

`scrollToMessage` targets the `messageId` on `t0MessageScrollerItem`, so rows that need to be addressable should have stable ids. It takes `align` (`"start"`, `"center"`, `"end"` or `"nearest"`), `behavior` and `scrollMargin`.

`scrollToMessage` returns `false` when no mounted row has that id, and `true` when the scroll ran. It does not queue a target for rows that mount later, as shadcn's does: call it once the row has rendered. Call the three commands on the provider, as above, rather than destructuring them, since they read the provider as `this`.

### Tracking the Reader's Position

Use the `visibility()` signal of the provider to track the reader's position in the conversation. A common example is a table of contents or a jump menu that highlights the current anchored turn.

```ts showLineNumbers
const { currentAnchorId, visibleMessageIds } = this.chat.visibility();
```

::preview name="message-scroller-visibility" style="rhea" previewClass="h-auto theme-blue bg-surface dark:bg-background p-4 min-[480px]:p-8 min-[560px]:p-10 sm:px-10 sm:py-16" hideCode

`currentAnchorId` answers "where am I" by reporting the anchored turn at or above the first visible row, and it stays set after that anchor scrolls above the viewport. `visibleMessageIds` answers "what is on screen", in document order.

Rows need a `messageId` to take part. The provider tracks visibility whether or not anything reads the signal, with one `IntersectionObserver` for all the rows, where shadcn starts tracking only when something subscribes.

### Reading Scroll State

Use the `scrollable()` signal of the provider when you need scroll state in code, such as a status indicator or a custom "jump to latest" control. It reports which edges the viewport can still scroll toward; "at the start or end" is the negation (`!start`, `!end`), and "scrollable at all" is `start || end`. A position within `scrollEdgeThreshold` pixels of an edge, 8 by default, counts as at that edge. For styling the scroller itself, prefer the `data-scrollable` attribute.

```ts showLineNumbers
const { start, end } = this.chat.scrollable();
```

::preview name="message-scroller-scrollable" style="rhea" previewClass="h-auto theme-blue bg-surface dark:bg-background p-4 min-[480px]:p-8 min-[560px]:p-10 sm:px-10 sm:py-16"

## Performance

The scroller keeps its work outside the rows: scrolling and streaming do not render the transcript rows again, there is no forced layout on every scroll, and the browser can skip painting rows far off screen.

The scroll position, anchoring and the edges are tracked by a ui-sdk primitive and mirrored onto the root and the viewport through `data-*` attributes and the provider's signals. The edges are measured by two `IntersectionObserver`-watched lines at the ends of the content, not by reading the scroll position on each scroll event.

The styled `t0MessageScrollerItem` also ships with `content-visibility: auto` and `contain-intrinsic-size`. Rows stay in the DOM for selection, copy, find in page, server rendering, and assistive tech, but the browser can skip rendering work for rows far outside the viewport.

Visibility is tracked with one `IntersectionObserver` for every row, and the provider updates its `visibility()` signal only when the visible rows or the current anchor change.

This is comfortable for the expected range of a chat transcript: hundreds to low thousands of turns, including messages with markdown and composed components.

## Virtualization

Virtualization is left outside the parts. The scroller renders real DOM rows and stays fast in long transcripts (see [Performance](#performance)), so most transcripts never need it, and t0 ships no virtualizer.

When a transcript is large enough to need virtualization, use the element of `t0ScrollAreaViewport` as the scroll element of your virtualizer, and let the virtualizer own the rows inside `t0MessageScrollerContent`.

```ts showLineNumbers
import { Component, ElementRef, viewChild } from '@angular/core';
import { ScrollAreaViewport } from '@/components/ui/message-scroller/message-scroller';

@Component({
  // ...
  template: `
    <div t0MessageScrollerProvider>
      <div t0MessageScroller>
        <section t0ScrollAreaViewport>
          <div t0MessageScrollerContent aria-label="Transcript" class="block min-h-full">
            <!-- the rows your virtualizer renders -->
          </div>
        </section>
        <button t0MessageScrollerButton></button>
      </div>
    </div>
  `,
})
export class VirtualizedTranscript {
  // The element that scrolls: hand it to your virtualizer.
  readonly viewport = viewChild.required(ScrollAreaViewport, { read: ElementRef });
}
```

Rows the virtualizer removes are no longer anchored, measured or tracked, since the scroller only knows the `t0MessageScrollerItem` rows in the DOM.

## Accessibility

The scroller keeps the scroll container keyboard reachable and the transcript announceable without forcing a specific message UI.

`t0ScrollAreaViewport` goes on a `<section>` with `aria-label="Messages"`, which you change with its `label` input, so it is a region landmark. It is a tab stop while it holds nothing focusable, so keyboard users can focus the transcript and scroll it directly.

`t0MessageScrollerContent` marks the transcript as a live region with `role="log"` and `aria-relevant="additions"`. New rows can be announced, but streamed text changes do not have to be announced token by token. Give it an `aria-label` that differs from the viewport's.

```angular-html showLineNumbers
<div t0MessageScrollerContent aria-label="Transcript" [attr.aria-busy]="status() === 'streaming'">
  <!-- messages -->
</div>
```

Bind `aria-busy` while a turn streams if announcements should wait for the completed message row.

`t0MessageScrollerButton` is a real button with a screen reader label, "Scroll to end" or "Scroll to start". When there is nothing to scroll toward, and while the scroller is on its own way to the end, it sets `inert`, uses `tabindex="-1"`, and exposes `data-active="false"`, so inactive scroll controls do not create extra focus stops. If it has focus when it goes inert, focus moves to the viewport.

## Unstyled

The behavior of the parts comes from `messageScroller`, a ui-sdk primitive that `message-scroller.ts` exports beside the parts. To use it with your own markup and styles, keep `t0MessageScrollerProvider`, which drives that primitive, and write your own frame, viewport, content and rows in place of the styled ones. The ui-sdk documentation on custom parts explains how a primitive's parts are put on elements with `usePrimitive` and `usePart`, which is how each part in that file is built.

## API Reference

Each part is a directive or a component that you put on an element you write. The frame and the viewport are ui-sdk's scroll area, and the button is ui-sdk's button.

**`t0MessageScrollerProvider`** is the headless root. It is shadcn's `MessageScrollerProvider`. Export it with `#chat="t0MessageScrollerProvider"`, or inject `MessageScrollerProvider`, to reach the commands and signals below.

| Input                    | Type                                | Default |
| ------------------------ | ----------------------------------- | ------- |
| `defaultScrollPosition`  | `"start" \| "end" \| "last-anchor"` | `"end"` |
| `scrollPreviousItemPeek` | `number`                            | `64`    |
| `scrollMargin`           | `number`                            | `0`     |
| `scrollEdgeThreshold`    | `number`                            | `8`     |

| Method or signal                        | Returns                                                       |
| --------------------------------------- | ------------------------------------------------------------- |
| `scrollToEnd(options?)`                 | `boolean`                                                     |
| `scrollToStart(options?)`               | `boolean`                                                     |
| `scrollToMessage(messageId, options?)`  | `boolean`                                                     |
| `scrollable()`                          | `{ start: boolean; end: boolean }`                            |
| `visibility()`                          | `{ currentAnchorId: string \| null; visibleMessageIds: string[] }` |

`options` takes `behavior` (`"smooth"` or `"instant"`), and for `scrollToMessage` also `align` and `scrollMargin`. shadcn's `useMessageScroller`, `useMessageScrollerScrollable` and `useMessageScrollerVisibility` hooks are these methods and signals.

**`t0MessageScroller`** is the styled frame. It is shadcn's `MessageScroller`, and it puts ui-sdk's scroll area on its element, so its `data-slot` is `"scroll-area"`. It has `data-scrollable` (`"start"`, `"end"` or both), `data-autoscrolling` and `data-pending-scroll`.

| Input             | Type                                         | Default   |
| ----------------- | -------------------------------------------- | --------- |
| `stickToEnd`      | `boolean`                                    | `false`   |
| `type`            | `"auto" \| "always" \| "scroll" \| "hover"` | `"hover"` |
| `scrollHideDelay` | `number`                                     | `600`     |
| `class`           | `ClassValue`                                 | -         |

**`t0ScrollAreaViewport`** is a component that goes on a `<section>`. It is shadcn's `MessageScrollerViewport`, and its `data-slot` is `"scroll-area-viewport"`. It has the same three data attributes as the frame.

| Input                     | Type         | Default      |
| ------------------------- | ------------ | ------------ |
| `label`                   | `string`     | `"Messages"` |
| `preserveScrollOnPrepend` | `boolean`    | `true`       |
| `class`                   | `ClassValue` | -            |

**`t0MessageScrollerContent`** is the log of rows. It is shadcn's `MessageScrollerContent`, with `role="log"` and `aria-relevant="additions"`. shadcn's `spacerClassName` has no counterpart: there is no spacer element, since the room under a new turn is a `min-height` the scroller writes on the log, so pad the log itself.

| Input   | Type         | Default |
| ------- | ------------ | ------- |
| `class` | `ClassValue` | -       |

**`t0MessageScrollerItem`** is one row. It is shadcn's `MessageScrollerItem`, with `data-message-id` and `data-scroll-anchor`.

| Input          | Type         | Default |
| -------------- | ------------ | ------- |
| `messageId`    | `string`     | -       |
| `scrollAnchor` | `boolean`    | `false` |
| `class`        | `ClassValue` | -       |

**`t0MessageScrollerButton`** is a component that goes on a `<button>`. It is shadcn's `MessageScrollerButton`, and it takes the variants of [Button](/docs/components/button). With no content it draws an arrow and a screen reader label. It has `data-direction` and `data-active`.

| Input or output | Type                                                                                 | Default       |
| --------------- | ------------------------------------------------------------------------------------ | ------------- |
| `direction`     | `"start" \| "end"`                                                                   | `"end"`       |
| `behavior`      | `"smooth" \| "instant" \| "auto"`                                                    | `"smooth"`    |
| `variant`       | `"default" \| "outline" \| "ghost" \| "destructive" \| "secondary" \| "link"`        | `"secondary"` |
| `size`          | `"default" \| "xs" \| "sm" \| "lg" \| "icon" \| "icon-xs" \| "icon-sm" \| "icon-lg"` | `"icon-sm"`   |
| `disabled`      | `boolean`                                                                            | `false`       |
| `class`         | `ClassValue`                                                                         | -             |
| `(action)`      | `Action`                                                                             | -             |
