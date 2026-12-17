---
title: Queue
description: Displays the agent's todo list, split into what is left and what is done.
---

::preview name="ai-elements-queue" previewClass="h-auto"

Queue is the agent's todo list. Todos sit in two sections, To do and Completed, and the icon on each todo shows its status. The agent updates the list as it works, so a todo moves from one section to the other when it is done.

Queue is built with `t0Trace` with a `t0TraceCollapsible` for each section.

## Installation

Queue is built with the [Trace](/docs/components/trace) component.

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
        <span t0TraceIcon><svg lucideListTodo /></span>
        <span t0TraceTitle>2 to do</span>
      </span>
    </button>
    <div t0TraceCollapsiblePanel>
      <div t0Trace>
        <span t0TraceLine>
          <span t0TraceIcon><svg lucideCircle /></span>
          <span t0TraceTitle>Update the registry snapshots</span>
        </span>
        <span t0TraceLine>
          <span t0TraceIcon><svg lucideCircle /></span>
          <span t0TraceTitle>Add tests for the combobox</span>
        </span>
      </div>
    </div>
  </div>
  <div t0TraceCollapsible>
    <button t0TraceCollapsibleTrigger>
      <span t0TraceLine>
        <span t0TraceIcon><svg lucideListChecks /></span>
        <span t0TraceTitle>1 completed</span>
      </span>
    </button>
    <div t0TraceCollapsiblePanel>
      <div t0Trace>
        <span t0TraceLine>
          <span t0TraceIcon><svg lucideCircleCheck /></span>
          <span t0TraceTitle>Add a changeset</span>
        </span>
      </div>
    </div>
  </div>
</div>
```

## Descriptions

A todo with a description is a `t0TraceCollapsible` that opens to show it. A todo without one stays a `t0TraceLine`.

::preview name="ai-elements-queue-descriptions" previewClass="h-auto"

```angular-html showLineNumbers
<div t0TraceCollapsible>
  <button t0TraceCollapsibleTrigger>
    <span t0TraceLine>
      <span t0TraceIcon><svg lucideCircle /></span>
      <span t0TraceTitle>Fix the focus ring on the select trigger</span>
    </span>
  </button>
  <div t0TraceCollapsiblePanel>It is clipped by overflow-hidden on the field.</div>
</div>
```

## AI SDK

The agent writes its todos with a tool, `writeTodos` in this example. Each call sends the whole list, so render the last call of a [`Chat`](https://ai-sdk.dev/docs/getting-started/angular) message and skip one whose input is still streaming.

```ts showLineNumbers
const todos = message.parts
  .filter((part) => part.type === 'tool-writeTodos')
  .filter((part) => part.state !== 'input-streaming')
  .at(-1)?.input?.todos;
```

Map each todo status to a section, an icon and a `t0TraceLine` status. Set `"running"` on the todo in progress only while the chat streams, so its title stops shimmering when the agent stops.

| Todo status   | Section   | Icon                        | `t0TraceLine` status               |
| ------------- | --------- | --------------------------- | ---------------------------------- |
| `pending`     | To do     | `<svg lucideCircle />`      | none                               |
| `in_progress` | To do     | `<svg lucideCircleDot />`   | `"running"` while the chat streams |
| `completed`   | Completed | `<svg lucideCircleCheck />` | none                               |

## API Reference

See [Trace](/docs/components/trace#api-reference).
