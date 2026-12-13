---
title: Stack Trace
description: Displays a failed tool call and its stack frames.
---

::preview name="ai-elements-stack-trace" previewClass="h-auto"

Stack Trace is a line for a tool call that failed. The error is the title, like "Failed: TypeError". Open it for the stack frames, which can link to the file and line.

Stack Trace is built with `t0Trace` with a `t0TraceCollapsible` for the frames.

## Installation

Stack Trace is built with the [Trace](/docs/components/trace) and [Code Block](/docs/components/code-block) components.

```bash
npx shadcn@4.24.1 add @t0/trace @t0/code-block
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

```ts showLineNumbers
const [error, ...frames] = stack.split('\n').map((line) => line.trim());
```

```angular-html showLineNumbers
<div t0Trace>
  <div t0TraceCollapsible>
    <button t0TraceCollapsibleTrigger>
      <span t0TraceLine status="error">
        <span t0TraceIcon><svg lucideCircleX /></span>
        <span t0TraceTitle>Failed: {{ error }}</span>
      </span>
    </button>
    <div t0TraceCollapsiblePanel>
      <div class="flex flex-col gap-2 rounded-md bg-muted p-3 font-mono text-xs">
        <p class="text-destructive">{{ error }}</p>
        <ol>
          @for (frame of frames; track $index) {
            <li [class.text-foreground]="!frame.includes('node_modules')">{{ frame }}</li>
          }
        </ol>
      </div>
    </div>
  </div>
</div>
```

The title truncates, so repeat the full error at the top of the content. Frames from `node_modules` stay muted, so your own frames stand out.

## Frame Links

Turn your own frames into links that open the file at the line. Fold the framework frames into a collapsible line of their own, so the frames you can fix come first.

::preview name="ai-elements-stack-trace-frames" previewClass="h-auto"

## AI SDK

When a tool throws, its part is `output-error`. By default `errorText` is only the error message, with no frames. Return `error.stack` from `onError` in `toUIMessageStreamResponse` to send them.

```ts showLineNumbers title="app/api/chat/route.ts"
return result.toUIMessageStreamResponse({
  onError: (error) => (error instanceof Error ? (error.stack ?? error.message) : String(error)),
});
```

A stack shows file paths from your server, so only send it in development.

```angular-html showLineNumbers
@if (part.state === 'output-error') {
  <app-stack-trace [stack]="part.errorText" />
}
```

```ts showLineNumbers
@Component({
  selector: 'app-stack-trace',
  imports: [TraceCollapsible, TraceCollapsiblePanel, TraceCollapsibleTrigger, TraceIcon, TraceLine, TraceTitle],
  host: { class: 'contents' },
  template: `
    <div t0TraceCollapsible>…</div>
  `,
})
export class StackTrace {
  readonly stack = input.required<string>();

  protected readonly lines = computed(() => this.stack().split('\n').map((line) => line.trim()));
  protected readonly error = computed(() => this.lines()[0]);
  protected readonly frames = computed(() => this.lines().slice(1));
}
```

Map the other tool states as in [Tool](/docs/ai-elements/tool#states).

## API Reference

See [Trace](/docs/components/trace#api-reference).
