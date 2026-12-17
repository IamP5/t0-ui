---
title: Inline Citation
description: A source in the sentence that opens on hover.
---

::preview name="ai-elements-inline-citation" previewClass="h-auto"

Inline Citation is a source that sits in the sentence it supports. It is a [Hover Card](/docs/components/hover-card) on a [Button](/docs/components/button).

To show a list of sources after the reply, use [Sources](/docs/ai-elements/sources).

## Installation

Inline Citation is built with the [Hover Card](/docs/components/hover-card) and [Button](/docs/components/button) components.

```bash
npx shadcn@4.24.1 add @t0/hover-card @t0/button
```

## Usage

```angular-html showLineNumbers
<ng-container t0HoverCard [delay]="10" [closeDelay]="100">
  <button t0HoverCardTrigger type="button" variant="secondary" size="xs">{{ hostname }}</button>
  <div t0HoverCardContent class="flex w-64 flex-col gap-1">
    <div class="font-medium">{{ title }}</div>
    <a [href]="url" target="_blank" rel="noreferrer">
      {{ hostname }}
      <span class="sr-only"> (opens in a new tab)</span>
    </a>
  </div>
</ng-container>
```

## AI SDK

A `source-url` part is the citation. Set `sendSources: true` on `toUIMessageStreamResponse()`, or write the part yourself.

```ts showLineNumbers title="app/api/chat/route.ts"
writer.write({
  type: 'source-url',
  sourceId: 'shadcn',
  url: 'https://ui.shadcn.com',
  title: 'shadcn/ui',
});
```

```ts showLineNumbers
const sources = message.parts.filter((part) => part.type === 'source-url');
```

`title` is optional. Fall back to the URL's hostname.
