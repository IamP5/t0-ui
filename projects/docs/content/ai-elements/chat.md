---
title: Chat
description: The thread. Message Scroller keeps your place while the reply streams.
---

::preview name="ai-elements-chat" previewClass="h-auto bg-background [&>div]:p-0! theme-blue p-4 min-[480px]:p-8 min-[560px]:p-10 sm:px-10 sm:pt-16 sm:pb-8"

Chat is the thread of a conversation with the agent. Each turn is a [Message](/docs/ai-elements/message) inside [Message Scroller](/docs/components/message-scroller). The person's message is the scroll anchor, so a new question settles near the top and the reply streams in under it. The field is a [Prompt Input](/docs/ai-elements/prompt-input).

## Installation

Chat is built with the [Message Scroller](/docs/components/message-scroller), [Message](/docs/components/message), [Bubble](/docs/components/bubble), and [Input Group](/docs/components/input-group) components.

```bash
npx shadcn@4.24.1 add @t0/message-scroller @t0/message @t0/bubble @t0/input-group
```

## Usage

```ts showLineNumbers
import { Bubble, BubbleContent } from '@/components/ui/bubble/bubble';
import { Message, MessageContent } from '@/components/ui/message/message';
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
  <div t0MessageScroller stickToEnd>
    <section t0ScrollAreaViewport>
      <div t0MessageScrollerContent>
        <div t0MessageScrollerItem [messageId]="id" scrollAnchor>
          <div t0Message align="end">
            <div t0MessageContent>
              <div t0Bubble align="end" variant="muted">
                <div t0BubbleContent>{{ text }}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
    <button t0MessageScrollerButton></button>
  </div>
</div>
```

`scrollAnchor` goes on the person's turn. `stickToEnd` follows the reply while the person stays at the live edge.

See [Message Scroller](/docs/components/message-scroller).

## AI SDK

Create a `Chat` from [`@ai-sdk/angular`](https://ai-sdk.dev/docs/getting-started/angular) and render `chat.messages`. `Chat` keeps its state in signals, so the template reads it directly. The thread is busy while `chat.status` is `submitted` or `streaming`.

```ts showLineNumbers
import { Component, signal } from '@angular/core';
import { Chat } from '@ai-sdk/angular';
import type { UIMessage } from 'ai';

@Component({
  selector: 'app-chat',
  templateUrl: './chat.html',
})
export class ChatPage {
  protected readonly chat = new Chat({});
  protected readonly draft = signal('');

  protected busy(): boolean {
    return this.chat.status === 'submitted' || this.chat.status === 'streaming';
  }

  protected textOf(message: UIMessage): string {
    return message.parts.reduce((text, part) => (part.type === 'text' ? text + part.text : text), '');
  }

  protected send(): void {
    const text = this.draft().trim();
    if (!text || this.busy()) return;
    void this.chat.sendMessage({ text });
    this.draft.set('');
  }
}
```

```angular-html showLineNumbers
<div t0MessageScrollerProvider>
  <div t0MessageScroller stickToEnd>
    <section t0ScrollAreaViewport>
      <div t0MessageScrollerContent [attr.aria-busy]="busy()">
        @for (message of chat.messages; track message.id) {
          <div t0MessageScrollerItem [messageId]="message.id" [scrollAnchor]="message.role === 'user'">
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
                <div t0MessageContent>
                  <p class="whitespace-pre-wrap">{{ textOf(message) }}</p>
                </div>
              </div>
            }
          </div>
        }
      </div>
    </section>
    <button t0MessageScrollerButton></button>
  </div>
</div>

<form (submit)="$event.preventDefault(); send()">
  <div t0InputGroup>
    <textarea
      t0InputGroupTextarea
      submitShortcut="enter"
      aria-label="Message"
      placeholder="Ask the agent..."
      [value]="draft()"
      (valueChange)="draft.set($event)"
    ></textarea>
    <div t0InputGroupAddon align="block-end">
      <button t0InputGroupButton type="submit" variant="default" size="icon-sm" class="ml-auto" [disabled]="busy()">
        <svg lucideArrowUp />
        <span class="sr-only">Send</span>
      </button>
    </div>
  </div>
</form>
```

`submitShortcut="enter"` submits the form on Enter and keeps Shift+Enter for a new line. Draw the steps of the agent's turn with [Reasoning](/docs/ai-elements/reasoning) and [Tool](/docs/ai-elements/tool), above the reply.

## AI SDK Helper

To build without a model, script the conversation with [`createChat`](https://ui.shadcn.com/docs/helpers/ai-sdk) from `@shadcn/helpers/ai-sdk`. Each agent turn streams reasoning, a tool call and a reply. `script.next()` gives the next scripted message for the field, and a string `fallback` replies once the script runs out.

```ts showLineNumbers
import { Chat } from '@ai-sdk/angular';
import { createChat } from '@shadcn/helpers/ai-sdk';

const script = createChat()
  .user('Add a dark mode toggle to the settings page.')
  .assistant(({ writer }) => {
    writer.reasoning('I need to know how themes are set up first.');
    writer
      .tool('runCommand', { input: { command: 'rg -l ThemeService src/app' } })
      .output({ stdout: 'src/app/theme.service.ts' });
    writer.text('A ThemeService already exists, so I added a mode toggle that calls it.');
  });

const transport = script.transport({
  fallback: 'This demo only knows the scripted turns. Press reset to start over.',
});

const chat = new Chat({ messages: script.get(0), transport });

const nextMessage = script.next(chat.messages);
```
