---
title: Task
description: Displays the steps the agent takes, as it takes them.
---

::preview name="ai-elements-task" previewClass="h-auto"

Task is a piece of work the agent is doing, such as finding the project files or updating a page. Each step, like a search, a read or an edit, appears under the task when the agent takes it.

Task is built with `t0Trace` with a `t0TraceCollapsible` for each task.

## Task or Plan

Both are a list of steps under a collapsible line. The difference is when the steps are known.

Use [Plan](/docs/ai-elements/plan) when the agent decides the steps before it starts. Use Task when the steps come from the work itself, and the agent only knows the next one once it has taken the last.

|               | Plan                                   | Task                                            |
| ------------- | -------------------------------------- | ----------------------------------------------- |
| Steps         | Every step, from the start             | Each step, once the agent takes it              |
| Pending steps | Yes, waiting their turn                | None                                            |
| Title         | The goal, with progress: "2 of 4 done" | What the agent is doing, then what it did       |
| Per reply     | One plan                               | One or more tasks, each closing when it is done |

## Installation

Task is built with the [Trace](/docs/components/trace) component.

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
  <div t0TraceCollapsible defaultOpen>
    <button t0TraceCollapsibleTrigger>
      <span t0TraceLine>
        <span t0TraceTitle>Found the project files</span>
      </span>
    </button>
    <div t0TraceCollapsiblePanel keepMounted>
      <div t0Trace>
        <span t0TraceLine>
          <span t0TraceIcon><svg lucideSearch /></span>
          <span t0TraceTitle>Searched for app/page.tsx</span>
        </span>
        <a uiButton href="/files/app/page.tsx">
          <span t0TraceLine>
            <span t0TraceIcon><svg lucideFileText /></span>
            <span t0TraceTitle>Read app/page.tsx</span>
          </span>
        </a>
      </div>
    </div>
  </div>
</div>
```

## Status

Set the task's status from its steps. Write the title in the present tense while the task runs, and in the past tense once it is done.

| Steps                   | `status`    | Title                              |
| ----------------------- | ----------- | ---------------------------------- |
| A step is still running | `"running"` | Updating the page metadata         |
| A step failed           | `"error"`   | Failed to update the page metadata |
| Every step is done      | none        | Updated the page metadata          |

Put several tasks in one `t0Trace`. Keep the running task open, and close each task once it is done.

## AI SDK

Stream each task as a data part with its own `id`. The AI SDK replaces a data part with the same `id`, so writing a task again with a new step updates it in place.

```ts showLineNumbers title="app/api/chat/route.ts"
const stream = createUIMessageStream({
  execute: async ({ writer }) => {
    writer.write({ type: 'data-task', id: 'update', data: { title, steps } });
  },
});
```

Read the tasks from the parts of a [`Chat`](https://ai-sdk.dev/docs/getting-started/angular) message.

```ts showLineNumbers
const tasks = message.parts.filter((part) => part.type === 'data-task');
```

## API Reference

See [Trace](/docs/components/trace#api-reference).
