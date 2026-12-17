---
title: Subagent
description: Displays a subagent run, with its tool calls and result.
---

::preview name="ai-elements-subagent" previewClass="h-auto"

Subagent is a line for work the agent hands to a subagent. The run is the title, like "Ran the research agent". Open it for the tool calls the subagent made and what it found.

Subagent is built with `t0Trace` with a `t0TraceCollapsible` for the run and a nested `t0Trace` for its tool calls.

## Installation

Subagent is built with the [Trace](/docs/components/trace), [Code Block](/docs/components/code-block) and [Badge](/docs/components/badge) components.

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
  <div t0TraceCollapsible>
    <button t0TraceCollapsibleTrigger>
      <span t0TraceLine>
        <span t0TraceIcon><svg lucideCircleCheck /></span>
        <span t0TraceTitle>Ran the research agent</span>
      </span>
    </button>
    <div t0TraceCollapsiblePanel keepMounted [class]="'flex flex-col gap-3'">
      <div t0Trace>
        <span t0TraceLine>
          <span t0TraceIcon><svg lucideCircleCheck /></span>
          <span t0TraceTitle>Ran grep -rn cacheKey scripts</span>
        </span>
      </div>
      <p>The cache is keyed on the commit SHA.</p>
    </div>
  </div>
</div>
```

## Running

While the subagent runs, the line has `status="running"` and its content shows the tool calls so far. Add the result when the subagent finishes.

::preview name="ai-elements-subagent-running" previewClass="h-auto"

## Details

Put the task the subagent was given at the top of the content, with its model and tools as [Badge](/docs/components/badge) items. Show how long it ran in a `t0TraceDescription` after the title.

::preview name="ai-elements-subagent-details" previewClass="h-auto"

## AI SDK

With the AI SDK, a subagent is a tool whose `execute` yields the subagent's `UIMessage` as it streams. Render the tool part as the line and `part.output.parts` as the nested `t0Trace`. Map each nested tool part as in [Tool](/docs/ai-elements/tool#states).

Each yield is a preliminary output: the part is `output-available` with `preliminary: true`. The final output replaces it, so check `preliminary` before you show "Ran".

| Tool part state                                         | `t0TraceLine` status               | Title           |
| ------------------------------------------------------- | ---------------------------------- | --------------- |
| `input-streaming`, `input-available`                    | `'running'` while the chat streams | Running …       |
| `output-available` with `preliminary: true`             | `'running'` while the chat streams | Running …       |
| `output-available`                                      | none                               | Ran …           |
| `output-error`, or a running state after the chat stops | `'error'`                          | Failed to run … |

## API Reference

See [Trace](/docs/components/trace#api-reference).
