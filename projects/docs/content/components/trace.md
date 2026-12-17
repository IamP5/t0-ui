---
title: Trace
description: The building block for reasoning, tool calls, sources and more.
---

::preview name="trace" style="rhea" previewClass="h-auto"

`Trace` is a list of lines. Each line has an icon, a title, and an optional description and status. A line can expand to show more detail, link to a page, or open a dialog or sheet.

Every line has the same shape, so reasoning, tool calls, sources and plans built from `Trace` look and behave the same.

Use `Trace` for the steps an agent takes, like calling a tool, running a subagent or editing a file. Use [Message](/docs/components/message) for its reply, and [Marker](/docs/components/marker) for notes and dividers between turns.

## Built with Trace

Every [AI Elements](/docs/ai-elements) pattern below is a composition of `Trace` parts.

| Pattern                                               | Shows                                                            |
| ----------------------------------------------------- | ---------------------------------------------------------------- |
| [Chain of Thought](/docs/ai-elements/chain-of-thought) | A summary that expands into the steps behind it.                 |
| [Plan](/docs/ai-elements/plan)                        | The steps the agent plans to take, and how far it has got.       |
| [Queue](/docs/ai-elements/queue)                      | The agent's todo list, split into what is left and what is done. |
| [Reasoning](/docs/ai-elements/reasoning)              | The agent's thinking as it streams.                              |
| [Sources](/docs/ai-elements/sources)                  | The links the agent used for a reply.                            |
| [Stack Trace](/docs/ai-elements/stack-trace)          | A failed tool call and its stack frames.                         |
| [Subagent](/docs/ai-elements/subagent)                | A subagent run, with its tool calls and result.                  |
| [Task](/docs/ai-elements/task)                        | The steps the agent takes, as it takes them.                     |
| [Terminal](/docs/ai-elements/terminal)                | A command the agent runs, with its output as it streams.         |
| [Test Results](/docs/ai-elements/test-results)        | A test run by the agent, with its suites and failures.           |
| [Tool](/docs/ai-elements/tool)                        | A tool call the agent makes, from input to output.               |

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/trace
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @lucide/angular @ui-sdk/angular@0.1.0-beta.25 @ui-sdk/core@0.1.0-beta.25 clsx tailwind-merge
```

::step Copy and paste the following code into your project.

::source name="trace" title="components/ui/trace/trace.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

Use a `t0TraceLine` for a single step:

```ts showLineNumbers
import { Trace, TraceIcon, TraceLine, TraceTitle } from '@/components/ui/trace/trace';
```

```angular-html showLineNumbers
<div t0Trace>
  <span t0TraceLine>
    <span t0TraceIcon><svg lucideSearch /></span>
    <span t0TraceTitle>Searched for minimumReleaseAge</span>
  </span>
</div>
```

Wrap the line in a `t0TraceCollapsible` to show more detail when it expands:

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
        <span t0TraceIcon><svg lucideTerminal /></span>
        <span t0TraceTitle>Ran node --version</span>
      </span>
    </button>
    <div t0TraceCollapsiblePanel>v24.18.0</div>
  </div>
</div>
```

## Composition

Use the following composition to build a trace line:

```text
t0Trace
└── t0TraceLine
    ├── t0TraceIcon
    ├── t0TraceTitle
    ├── t0TraceDescription
    └── t0TraceIcon
```

Wrap the line in a `t0TraceCollapsible` to show more detail when it expands:

```text
t0Trace
└── t0TraceCollapsible
    ├── t0TraceCollapsibleTrigger
    │   └── t0TraceLine
    └── t0TraceCollapsiblePanel
```

`t0TraceLine` is always the line. To make a line do something, wrap it in that thing's trigger.

## Features

- One row for reasoning, tool calls, sources, plans and tasks
- Rows that expand, link out, or open a dialog, sheet, drawer or popover
- `running`, `error` and `pending` states, with a shimmer while running
- Nested rows, so a summary expands into steps and a step into its output
- Renders reasoning, tool and source parts from any chat stream, such as the AI SDK's
- Keyboard and screen reader support from the trigger that wraps each row
- Customizable styling through the `class` input on every part

## Trace Line

Use a `t0TraceLine` on its own for a step with no detail to show. It reads as plain text.

::preview name="trace-static" style="rhea" previewClass="h-auto"

## Status

Set `status` on `t0TraceLine` when a step is running, has failed or hasn't started yet.

::preview name="trace-status" style="rhea" previewClass="h-auto"

| Status      | Use for                                                                       |
| ----------- | ----------------------------------------------------------------------------- |
| none        | Work that is done: "Ran pnpm install".                                        |
| `"error"`   | Work that failed. Say so in the title: "Failed to run pnpm lint".             |
| `"running"` | Work in progress. Write the title in the present tense: "Running pnpm build". |
| `"pending"` | Work that has not started, such as a plan step: "Run pnpm test".              |

## Description

Put secondary text such as a diff stat, a duration or a count in a `t0TraceDescription` after the `t0TraceTitle`. It does not truncate.

::preview name="trace-description" style="rhea" previewClass="h-auto"

## Collapsible

Wrap the line in a `t0TraceCollapsible` to show more detail when it expands. Put the `t0TraceLine` inside a `<button t0TraceCollapsibleTrigger>` and the detail in `t0TraceCollapsiblePanel`.

::preview name="trace-collapsible" style="rhea" previewClass="h-auto"

## Open State

Rows start closed. Use `defaultOpen` on `t0TraceCollapsible` to start open, or bind `[(open)]` to a signal to control a row.

::preview name="trace-open" style="rhea" previewClass="h-auto"

To open a row while it streams and let the reader's click win, bind `[open]` to `open() ?? running()` and write the click back in `(openChange)`.

```ts showLineNumbers
protected readonly open = signal<boolean | undefined>(undefined);
```

```angular-html showLineNumbers
<div t0TraceCollapsible [open]="open() ?? running()" (openChange)="open.set($event)">
  <button t0TraceCollapsibleTrigger>
    <span t0TraceLine [status]="running() ? 'running' : undefined">…</span>
  </button>
  <div t0TraceCollapsiblePanel>{{ text() }}</div>
</div>
```

## Link

Wrap the `t0TraceLine` in an `<a uiButton>`, with `Button` from `@ui-sdk/angular/button`, so an agent can follow it too. For a new tab, use an arrow-up-right icon and sr-only "(opens in a new tab)".

::preview name="trace-link" style="rhea" previewClass="h-auto"

```angular-html showLineNumbers
<a uiButton href="https://docs.astro.build" target="_blank" rel="noreferrer">
  <span t0TraceLine>
    <span t0TraceTitle>
      Install Astro
      <span class="sr-only"> (opens in a new tab)</span>
    </span>
    <span t0TraceIcon><svg lucideArrowUpRight /></span>
  </span>
</a>
```

## Dialog

Wrap the `t0TraceLine` in the dialog's trigger. The dialog owns its open state, Escape and focus return. A `t0DialogTrigger` with no `variant` draws no button styles of its own.

::preview name="trace-dialog" style="rhea" previewClass="h-auto"

```angular-html showLineNumbers
<ng-container t0Dialog>
  <button t0DialogTrigger>
    <span t0TraceLine>
      <span t0TraceTitle>Searched the web for cache keys</span>
      <span t0TraceIcon><svg lucideChevronRight /></span>
    </span>
  </button>
  <div t0DialogBackdrop></div>
  <div t0DialogContent>…</div>
</ng-container>
```

## Sheet

The same shape as the dialog. Drawer and Popover work the same way.

::preview name="trace-sheet" style="rhea" previewClass="h-auto"

## Group

Put rows that sit next to each other in a `t0Trace`. It also styles any trigger or link that wraps a `t0TraceLine`.

::preview name="trace-group" style="rhea" previewClass="h-auto"

## Sources

A collapsible row whose detail is a `t0Trace` of link rows.

::preview name="trace-sources" style="rhea" previewClass="h-auto"

## Chain of Thought

A chain of thought is a collapsible row with step rows inside. Set the parent's status and title from its children.

::preview name="trace-steps" style="rhea" previewClass="h-auto"

## Commit

A commit is a collapsible row with a line for each changed file. Say what changed in the title, Added, Edited or Deleted, and put the line counts in the description. Each file opens its diff in a [Sheet](#sheet).

::preview name="trace-commit" style="rhea" previewClass="h-auto"

## Whole Turn

Three levels: the turn, a summary, and the rows. Text between steps sits between two `t0Trace` lists.

::preview name="trace-turn" style="rhea" previewClass="h-auto"

## Reasoning

Render a reasoning part as it streams. The row is a `t0TraceLine` until the first text arrives. See [Open State](#open-state). The demo plays a recorded stream with timers; with a chat client such as the AI SDK, map the part's text and streaming state onto the same inputs.

::preview name="trace-thinking" style="rhea" previewClass="h-auto"

## Tool

Render tool calls as they run: a running `t0TraceLine` while the call has no output, then a collapsible row that holds the output or the error.

::preview name="trace-tool-calls" style="rhea" previewClass="h-auto"

## Stagger

Set `stagger` on `t0Trace` and its rows come in one after the other when the list appears, such as when the row around it opens. A row you add later fades in on its own. Set `pulse` on a `t0TraceIcon` and the icon fades out and in while the `status` of its line is `running`.

::preview name="trace-stagger" style="rhea" previewClass="h-auto"

- A list that is open when the page loads plays as well. Leave `stagger` off there.
- A row that is added to an open list comes in at once. Rows that are added together come in one after the other.
- Track the rows by a stable key, so a row that changes its status keeps its element and does not come in again.
- The order comes from the CSS function `sibling-index()`. Where a browser lacks it, every row comes in at once. To stagger them there too, bind `[style.--motion-index]="$index"` on each row.
- With reduced motion the rows fade in together and nothing moves or pulses.

```angular-html showLineNumbers
<div t0Trace stagger>
  @for (step of steps(); track step.id) {
    <span t0TraceLine [status]="step.status" [style.--motion-index]="$index">
      <span t0TraceIcon pulse><svg lucideSearch /></span>
      <span t0TraceTitle>{{ step.title }}</span>
    </span>
  }
</div>
```

## Accessibility

`t0Trace` adds no roles of its own. Each line gets its semantics from the element that wraps it.

- A `t0TraceLine` on its own is a `span`. It is read as text and is not a tab stop.
- Wrap it in a `t0TraceCollapsibleTrigger` and it becomes a button with `aria-expanded`. Wrap it in a link, or in the trigger for a dialog or sheet, and it takes the keyboard and focus behavior of that element.
- `t0TraceIcon` is hidden from assistive tech, so `t0TraceTitle` is the accessible name. Write it as a sentence that says what happened, like "Edited trace.ts", not just "trace.ts".
- When a link opens a new tab, add "(opens in a new tab)" to the title with `sr-only`.
- Status is shown with color and motion, so put it in the title too. Write "Running pnpm build" while it runs and "Failed to run pnpm build" when it errors.
- The shimmer on a running title stops when the reader prefers reduced motion. The title still says what is happening.
- Inside a [Message Scroller](/docs/components/message-scroller), each line is announced once when it is added.
- `t0TraceCollapsiblePanel` mutes its text. If you put a block with a muted background inside it, give the block `text-foreground` so it keeps its contrast. `t0CodeBlock` sets its own text color.

## API Reference

### Trace

The `t0Trace` directive is a list of rows. It also styles any trigger or link that wraps a `t0TraceLine`.

| Input     | Type      | Default | Description                                                       |
| --------- | --------- | ------- | ----------------------------------------------------------------- |
| `stagger` | `boolean` | `false` | Brings the rows in one after the other. shadcn/ui has no such prop. |
| `class`   | `string`  | -       | Additional classes to apply to the list.                          |

### TraceLine

The `t0TraceLine` directive is one line: an icon and a title. Put it on a `span`, so it is not a button or a tab stop. Wrap it in a trigger or a link to make it do something. The status is written to `data-status`.

| Input    | Type                                | Default | Description                              |
| -------- | ----------------------------------- | ------- | ---------------------------------------- |
| `status` | `"running" \| "error" \| "pending"` | -       | The state of the work the line reports.  |
| `class`  | `string`                            | -       | Additional classes to apply to the line. |

### TraceIcon

The `t0TraceIcon` directive is a decorative icon slot, hidden from assistive tech with `aria-hidden`. Before the title it names the action; after it, it is the indicator.

| Input   | Type      | Default | Description                                                                       |
| ------- | --------- | ------- | --------------------------------------------------------------------------------- |
| `pulse` | `boolean` | `false` | Fades the icon out and in while its line is running. shadcn/ui has no such prop. |
| `class` | `string`  | -       | Additional classes to apply to the icon slot.                                     |

### TraceTitle

The `t0TraceTitle` directive is one sentence on one line. It truncates and shimmers while the line is running.

| Input   | Type     | Default | Description                               |
| ------- | -------- | ------- | ----------------------------------------- |
| `class` | `string` | -       | Additional classes to apply to the title. |

### TraceDescription

The `t0TraceDescription` directive is secondary text after the title, such as a count or a duration. It does not truncate.

| Input   | Type     | Default | Description                                     |
| ------- | -------- | ------- | ----------------------------------------------- |
| `class` | `string` | -       | Additional classes to apply to the description. |

### TraceCollapsible

The `t0TraceCollapsible` directive is a row that expands. It carries ui-sdk's `uiCollapsible`, so it takes the inputs and outputs of [Collapsible](/docs/components/collapsible), and its element has `data-slot="collapsible"`.

| Input or output        | Type                                       | Default | Description                                               |
| ---------------------- | ------------------------------------------ | ------- | --------------------------------------------------------- |
| `open`                 | `boolean`                                  | -       | The controlled open state. Bind `[(open)]` to a signal.   |
| `defaultOpen`          | `boolean`                                  | `false` | Whether the row starts open.                              |
| `disabled`             | `boolean`                                  | `false` | Whether the row stays closed. Its trigger stays focusable. |
| `controller`           | `CollapsibleController`                    | -       | Opens and closes the row from code.                       |
| `(openChange)`         | `boolean`                                  | -       | Emits when the open state changes.                        |
| `(beforeOpenChange)`   | `{ value, reason, source, cancel() }`      | -       | Emits before a change, and `cancel()` stops it.           |
| `(openChangeComplete)` | `boolean`                                  | -       | Emits when the open or close animation has finished.      |
| `class`                | `string`                                   | -       | Additional classes to apply to the row.                   |

### TraceCollapsibleTrigger

The `t0TraceCollapsibleTrigger` component goes on a `<button>` that opens and closes the row. Put a `t0TraceLine` inside it. It adds a chevron after the line, and the title of the line is its accessible name. Its element has `data-slot="collapsible-trigger"`.

| Input   | Type     | Default | Description                                 |
| ------- | -------- | ------- | ------------------------------------------- |
| `class` | `string` | -       | Additional classes to apply to the trigger. |

### TraceCollapsibleContent

shadcn's `TraceCollapsibleContent` is the `t0TraceCollapsiblePanel` component here, after ui-sdk's `uiCollapsiblePanel`, and its element has `data-slot="collapsible-panel"`. It holds the detail of a row that expands, and puts your `class` on the element inside it, so the panel itself can collapse to nothing. Bind the class as `[class]` when it sets padding, a margin or `flex`, because Angular also leaves a static `class` attribute on the panel.

| Input              | Type      | Default | Description                                                                 |
| ------------------ | --------- | ------- | --------------------------------------------------------------------------- |
| `keepMounted`      | `boolean` | `false` | Keep the detail mounted while closed, so nested rows keep their open state. |
| `hiddenUntilFound` | `boolean` | `false` | Keep the closed detail findable with the browser's find in page.            |
| `class`            | `string`  | -       | Additional classes to apply to the content.                                 |
