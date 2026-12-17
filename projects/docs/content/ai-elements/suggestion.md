---
title: Suggestion
description: A short prompt you can send to the agent in one click.
---

::preview name="ai-elements-suggestion" previewClass="h-auto"

Suggestion is a prompt you send without typing. Each one is a [Button](/docs/components/button) with the prompt as its label. Put a row of them above the [Prompt Input](/docs/ai-elements/prompt-input).

## Installation

Suggestion is built with the [Button](/docs/components/button) component.

```bash
npx shadcn@4.24.1 add @t0/button
```

## Usage

```ts showLineNumbers
import { Button } from '@/components/ui/button/button';
```

```angular-html showLineNumbers
<div class="flex scroll-fade-x no-scrollbar gap-2 overflow-x-auto overscroll-x-contain">
  @for (suggestion of suggestions; track suggestion) {
    <button t0Button variant="outline" size="sm" class="shrink-0" (action)="send(suggestion)">
      {{ suggestion }}
    </button>
  }
</div>
```

## Scrolling

The row scrolls sideways when the suggestions do not fit. [`scroll-fade-x`](/docs/utils/scroll-fade) fades the edge that has more to show, and `shrink-0` keeps each label on one line.

## AI SDK

The label is the message. Send it as is.

```ts showLineNumbers
this.chat.sendMessage({ text: suggestion });
```
