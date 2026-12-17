---
title: Chain of Thought
description: Displays a summary that expands into the steps an agent took.
---

::preview name="ai-elements-chain-of-thought" previewClass="h-auto"

Chain of Thought is a summary line that expands into the steps an agent took. The summary says what happened, like "Researched in 3 steps". The steps sit inside it, each one a line of its own.

Chain of Thought is built with `t0Trace` with a `t0TraceCollapsible` for the summary.

## Installation

Chain of Thought is built with the [Trace](/docs/components/trace), [Code Block](/docs/components/code-block) and [Badge](/docs/components/badge) components.

```bash
npx shadcn@4.24.1 add @t0/trace @t0/code-block @t0/badge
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
  <div t0TraceCollapsible defaultOpen>
    <button t0TraceCollapsibleTrigger>
      <span t0TraceLine>
        <span t0TraceIcon><svg lucideCircleCheck /></span>
        <span t0TraceTitle>Researched in 3 steps</span>
      </span>
    </button>
    <div t0TraceCollapsiblePanel keepMounted>
      <div t0Trace>
        <span t0TraceLine>
          <span t0TraceIcon><svg lucideCircleCheck /></span>
          <span t0TraceTitle>Read the build log for dpl_8Kx2</span>
        </span>
        <span t0TraceLine>
          <span t0TraceIcon><svg lucideCircleCheck /></span>
          <span t0TraceTitle>Searched the web for next.js image cache key</span>
        </span>
        <span t0TraceLine>
          <span t0TraceIcon><svg lucideCircleCheck /></span>
          <span t0TraceTitle>Searched the code for cacheKey</span>
        </span>
      </div>
    </div>
  </div>
</div>
```

## Steps

Each step is a `t0TraceLine`. Set its `status` and write the title in the matching tense.

| Step              | `status`    | Title                         |
| ----------------- | ----------- | ----------------------------- |
| Running           | `"running"` | Searching for …               |
| Done, with detail | none        | Searched for …                |
| Done, links out   | none        | Read the Image component docs |
| Failed            | `"error"`   | Failed to search for …        |

Add `keepMounted` to the summary's `t0TraceCollapsiblePanel`. Steps keep their open state when the summary closes.

## Search Results

When a step runs a web search, show the results as a `t0Badge` for each hostname in the step's content.

```angular-html showLineNumbers
<div t0TraceCollapsiblePanel [class]="'flex flex-wrap gap-1.5'">
  @for (result of results; track result.url) {
    <span t0Badge variant="secondary">{{ hostname(result.url) }}</span>
  }
</div>
```

`hostname(url)` returns `new URL(url).hostname`.

## AI SDK

Render each tool part of a [`Chat`](https://ai-sdk.dev/docs/getting-started/angular) message as a step. `running` is true while tool parts stream and before the reply starts. Set the summary's status and title from the steps. The summary opens while the steps run, as in [Trace](/docs/components/trace#open-state).

```ts showLineNumbers
readonly steps = input.required<StepPart[]>();
readonly streaming = input(false);
readonly answering = input(false);

protected readonly open = signal<boolean | undefined>(undefined);
protected readonly running = computed(() => this.streaming() && !this.answering());
protected readonly failed = computed(() => this.steps().filter((part) => part.state === 'output-error').length);
```

```angular-html showLineNumbers
<div t0TraceCollapsible [open]="open() ?? running()" (openChange)="open.set($event)">
  <button t0TraceCollapsibleTrigger>
    <span t0TraceLine [status]="running() ? 'running' : failed() > 0 ? 'error' : undefined">
      <span t0TraceTitle>{{ running() ? 'Researching' : 'Researched in ' + steps().length + ' steps' }}</span>
    </span>
  </button>
  <div t0TraceCollapsiblePanel keepMounted>
    <div t0Trace>
      @for (part of steps(); track part.toolCallId) {
        <app-step-line [part]="part" [streaming]="streaming()" />
      }
    </div>
  </div>
</div>
```

`app-step-line` renders one tool part as a `t0TraceLine`, as in [Tool](/docs/ai-elements/tool#states). Give its host `class: 'contents'` so its line sits in the `t0Trace`.

## API Reference

See [Trace](/docs/components/trace#api-reference).
