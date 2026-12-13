---
title: Reasoning
description: Displays the agent's thinking as it streams.
---

::preview name="ai-elements-reasoning" previewClass="h-auto"

Reasoning is a line for the agent's thinking. It reads "Thinking" and opens while the model thinks, then reads "Thought" and closes when it is done. The thinking itself sits inside, and the line can show how long it took.

Reasoning is built with `t0Trace` with a `t0TraceCollapsible` for the thinking.

## Installation

Reasoning is built with the [Trace](/docs/components/trace) component.

```bash
npx shadcn@4.24.1 add @t0/trace
```

## Usage

```ts showLineNumbers
import {
  Trace,
  TraceCollapsible,
  TraceCollapsiblePanel,
  TraceCollapsibleTrigger,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from '@/components/ui/trace/trace';
```

```angular-html showLineNumbers
<div t0Trace>
  <div t0TraceCollapsible>
    <button t0TraceCollapsibleTrigger>
      <span t0TraceLine>
        <span t0TraceIcon><svg lucideCircleCheck /></span>
        <span t0TraceTitle>Thought</span>
      </span>
    </button>
    <div t0TraceCollapsiblePanel class="whitespace-pre-wrap">{{ text }}</div>
  </div>
</div>
```

## Duration

The AI SDK does not time reasoning. Measure it on the server, send it as message metadata, and show it in a `t0TraceDescription` after the title.

::preview name="ai-elements-reasoning-duration" previewClass="h-auto"

```angular-html showLineNumbers
<span t0TraceLine>
  <span t0TraceIcon><svg lucideCircleCheck /></span>
  <span t0TraceTitle>Thought</span>
  <span t0TraceDescription>{{ seconds }}s</span>
</span>
```

## AI SDK

Render each `reasoning` part of a [`Chat`](https://ai-sdk.dev/docs/getting-started/angular) message as a line. It starts as a plain `t0TraceLine` and becomes a `t0TraceCollapsible` once text arrives, so there is nothing to open before the model has written anything. It opens while the model thinks and closes when it finishes. If the person opens or closes it, their choice wins. See [Open State](/docs/components/trace#open-state).

```ts showLineNumbers
import { Component, input, signal } from '@angular/core';

@Component({
  selector: 'app-reasoning-line',
  imports: [LucideCircleCheck, LucideLoaderCircle, TraceCollapsible, TraceCollapsiblePanel, TraceCollapsibleTrigger, TraceIcon, TraceLine, TraceTitle],
  host: { class: 'contents' },
  template: `
    <ng-template #line>
      <span t0TraceLine [status]="running() ? 'running' : undefined">
        <span t0TraceIcon>
          @if (running()) {
            <svg lucideLoaderCircle class="animate-spin" />
          } @else {
            <svg lucideCircleCheck />
          }
        </span>
        <span t0TraceTitle>{{ running() ? 'Thinking' : 'Thought' }}</span>
      </span>
    </ng-template>

    @if (text() === '') {
      <ng-container [ngTemplateOutlet]="line" />
    } @else {
      <div t0TraceCollapsible [open]="open() ?? running()" (openChange)="open.set($event)">
        <button t0TraceCollapsibleTrigger><ng-container [ngTemplateOutlet]="line" /></button>
        <div t0TraceCollapsiblePanel class="whitespace-pre-wrap">{{ text() }}</div>
      </div>
    }
  `,
})
export class ReasoningLine {
  readonly text = input.required<string>();
  readonly running = input(false);
  protected readonly open = signal<boolean | undefined>(undefined);
}
```

```angular-html showLineNumbers
<div t0Trace>
  @for (part of message.parts; track $index) {
    @if (part.type === 'reasoning') {
      <app-reasoning-line [text]="part.text" [running]="streaming && part.state === 'streaming'" />
    }
  }
</div>
```

`streaming` is true for the last message while `chat.status` is `submitted` or `streaming`. Some models send several reasoning parts in one message. Each one is a line in the same `t0Trace`.

## API Reference

See [Trace](/docs/components/trace#api-reference).
