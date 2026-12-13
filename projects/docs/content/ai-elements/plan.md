---
title: Plan
description: Displays the steps the agent plans to take, and how far it has got.
---

::preview name="ai-elements-plan" previewClass="h-auto"

Plan is the list of steps the agent decides on before it starts, such as the steps of a migration. Each step is done, running or pending, and the title counts how many are done.

Plan is built with `t0Trace` with a `t0TraceCollapsible` for the plan.

When the steps are not known up front, use [Task](/docs/ai-elements/task#task-or-plan) instead.

## Installation

Plan is built with the [Trace](/docs/components/trace) component.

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
  TraceDescription,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from '@/components/ui/trace/trace';
```

```angular-html showLineNumbers
<div t0Trace>
  <div t0TraceCollapsible defaultOpen>
    <button t0TraceCollapsibleTrigger>
      <span t0TraceLine status="running">
        <span t0TraceIcon><svg lucideRoute /></span>
        <span t0TraceTitle>Plan: migrate to Base UI</span>
        <span t0TraceDescription>2 of 5 done</span>
      </span>
    </button>
    <div t0TraceCollapsiblePanel>
      <div t0Trace>
        <span t0TraceLine>
          <span t0TraceIcon><svg lucideCircleCheck /></span>
          <span t0TraceTitle>Replace the Radix imports</span>
        </span>
        <span t0TraceLine status="running">
          <span t0TraceIcon><svg lucideCircleDot /></span>
          <span t0TraceTitle>Rename asChild to render</span>
        </span>
        <span t0TraceLine status="pending">
          <span t0TraceIcon><svg lucideCircle /></span>
          <span t0TraceTitle>Run the type checker</span>
        </span>
      </div>
    </div>
  </div>
</div>
```

## Details

Put a description above the steps, inside `t0TraceCollapsiblePanel`.

::preview name="ai-elements-plan-description" previewClass="h-auto"

## AI SDK

Stream the plan as a data part with a fixed `id`. The AI SDK replaces a data part with the same `id`, so it updates in place.

```ts showLineNumbers title="app/api/chat/route.ts"
const stream = createUIMessageStream({
  execute: async ({ writer }) => {
    writer.write({ type: 'data-plan', id: 'plan', data: { title, steps } });
  },
});
```

Find it among the parts of a [`Chat`](https://ai-sdk.dev/docs/getting-started/angular) message.

```ts showLineNumbers
const plan = message.parts.find((part) => part.type === 'data-plan');
```

## API Reference

See [Trace](/docs/components/trace#api-reference).
