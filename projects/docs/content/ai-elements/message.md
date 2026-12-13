---
title: Message
description: One turn. The person's message, and the agent's reply with its actions.
---

::preview name="ai-elements-message-pattern" previewClass="h-auto"

Use Message for one turn in a thread. The person's text is a [Bubble](/docs/components/bubble) on a [Message](/docs/components/message) with `align="end"`. The agent's reply is markdown on a Message, with actions under it. A thread of these turns is [Chat](/docs/ai-elements/chat).

## Installation

Message is built with the [Message](/docs/components/message), [Bubble](/docs/components/bubble), and [Tooltip](/docs/components/tooltip) components.

```bash
npx shadcn@4.24.1 add @t0/message @t0/bubble @t0/tooltip
```

## Usage

```ts showLineNumbers
import { LucideCopy } from '@lucide/angular';
import { Bubble, BubbleContent } from '@/components/ui/bubble/bubble';
import { Button } from '@/components/ui/button/button';
import { Message, MessageContent, MessageFooter } from '@/components/ui/message/message';
```

```angular-html showLineNumbers
<div t0Message align="end">
  <div t0MessageContent>
    <div t0Bubble align="end" variant="muted">
      <div t0BubbleContent>How do I add a settings dialog?</div>
    </div>
  </div>
</div>
<div t0Message>
  <div t0MessageContent class="gap-2">
    <p>Install Dialog, then open it from the gear button.</p>
    <div t0MessageFooter>
      <button t0Button variant="ghost" size="icon-sm" aria-label="Copy">
        <svg lucideCopy />
      </button>
    </div>
  </div>
</div>
```

See [Message](/docs/components/message).

## Actions

Put actions in `t0MessageFooter`. It follows the message alignment, so on the person's turn the actions sit on the right. Use ghost icon buttons with a tooltip for each.

- **Copy** writes the reply to the clipboard and swaps to a check for two seconds.
- **Good response** and **Bad response** are toggles. Set `aria-pressed` so screen readers announce the state.
- **Retry** runs the turn again.
- **Edit** on the person's turn puts the text back in the field.

When two actions on a page do the same thing to different messages, name each for its message, such as "Copy question" and "Copy reply", so a screen reader user and an agent can tell them apart.

## Markdown

The reply streams as markdown. Parse it on every chunk, draw it with Angular templates instead of `innerHTML`, so no HTML from the model reaches the page, and route fenced code to a [Code Block](/docs/components/code-block#streaming), so code in the reply gets line numbers and a copy button. The demo above does this with the lexer of [marked](https://marked.js.org) and `highlightedCode`.

## AI SDK

Branch on the message role. The person's turn is the bubble. The agent's turn is the reply, and `chat.regenerate` with the message id runs it again.

```ts showLineNumbers
protected readonly chat = new Chat({});

protected textOf(message: UIMessage): string {
  return message.parts.reduce((text, part) => (part.type === 'text' ? text + part.text : text), '');
}
```

```angular-html showLineNumbers
@for (message of chat.messages; track message.id) {
  @if (message.role === 'user') {
    <div t0Message align="end">
      <div t0MessageContent>
        <div t0Bubble align="end" variant="muted">
          <div t0BubbleContent>{{ textOf(message) }}</div>
        </div>
      </div>
    </div>
  } @else {
    <div t0Message>
      <div t0MessageContent class="gap-2">
        <app-markdown [text]="textOf(message)" />
        <div t0MessageFooter>
          <button t0Button variant="ghost" size="icon-sm" aria-label="Retry" (action)="chat.regenerate({ messageId: message.id })">
            <svg lucideRefreshCcw />
          </button>
        </div>
      </div>
    </div>
  }
}
```

## API Reference

See [Message](/docs/components/message#api-reference) and [Bubble](/docs/components/bubble#api-reference).
