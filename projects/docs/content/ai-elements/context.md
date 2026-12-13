---
title: Context
description: How much of the context window the conversation has used.
---

::preview name="ai-elements-context" previewClass="h-auto"

Context shows how much of the model's context window the conversation has used. It is a [Hover Card](/docs/components/hover-card) with a [Progress](/docs/components/progress) bar.

## Installation

Context is built with the [Hover Card](/docs/components/hover-card) and [Progress](/docs/components/progress) components.

```bash
npx shadcn@4.24.1 add @t0/hover-card @t0/progress
```

## Usage

```ts showLineNumbers
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card/hover-card';
import { Progress } from '@/components/ui/progress/progress';
```

```angular-html showLineNumbers
<ng-container t0HoverCard [delay]="10" [closeDelay]="100">
  <button t0HoverCardTrigger type="button" variant="outline" size="sm">{{ percent }}% context</button>
  <div t0HoverCardContent class="flex w-64 flex-col gap-3">
    <div class="flex items-center justify-between gap-3 text-sm">
      <span class="font-medium">Context</span>
      <span class="text-muted-foreground">{{ used }} / {{ limit }}</span>
    </div>
    <div t0Progress [value]="percent" aria-label="Context used"></div>
  </div>
</ng-container>
```

## AI SDK

Read usage from the metadata on the agent's message. `messageMetadata` runs when the stream finishes.

```ts showLineNumbers
result.pipeUIMessageStreamToResponse(res, {
  messageMetadata: ({ part }) => {
    if (part.type === 'finish') {
      return { usage: part.totalUsage };
    }
  },
});
```

```ts showLineNumbers
import { Component, computed } from '@angular/core';
import { Chat } from '@ai-sdk/angular';
import type { LanguageModelUsage, UIMessage } from 'ai';

type ChatMessage = UIMessage<{ usage?: LanguageModelUsage }>;

@Component({
  /* ... */
})
export class ChatContext {
  protected readonly chat = new Chat<ChatMessage>({});
  protected readonly limit = 128000;

  protected readonly used = computed(() => {
    const message = this.chat.messages.findLast((message) => message.role === 'assistant');
    const usage = message?.metadata?.usage;
    return (usage?.inputTokens ?? 0) + (usage?.outputTokens ?? 0);
  });

  protected readonly percent = computed(() => Math.round((this.used() / this.limit) * 100));
}
```

`limit` is the model's context window. The AI SDK does not send it, so set it from the model you use.

