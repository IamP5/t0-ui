---
title: Tool
description: Displays a tool call the agent makes, from input to output.
---

::preview name="ai-elements-tool" previewClass="h-auto"

Tool is a tool call the agent makes, such as running a command or reading a file. The line follows the call from input to output, including errors and calls that wait for approval.

Tool is built with `t0Trace` with a `t0TraceCollapsible` for each call that has output.

## Installation

Tool is built with the [Trace](/docs/components/trace) and [Code Block](/docs/components/code-block) components.

```bash
npx shadcn@4.24.1 add @t0/trace @t0/code-block
```

## Usage

```ts showLineNumbers
import { CodeBlock, CodeBlockContent } from '@/components/ui/code-block/code-block';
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
        <span t0TraceTitle>Ran git status --short</span>
      </span>
    </button>
    <div t0TraceCollapsiblePanel>
      <div t0CodeBlock size="sm">
        <pre t0CodeBlockContent wrap class="max-h-64" [code]="output"></pre>
      </div>
    </div>
  </div>
</div>
```

## States

Trace does not read tool parts. Map each part's `state` to a `status` and a title.

::preview name="ai-elements-tool-states" previewClass="h-auto"

| Tool part state                                           | `status`                             | Title                                                                    |
| --------------------------------------------------------- | ------------------------------------ | ------------------------------------------------------------------------ |
| `input-streaming`, `input-available`                      | `'running'` while the chat streams   | Running …                                                                |
| `input-streaming`, `input-available` after the chat stops | `'error'`                            | Failed to run …                                                          |
| `approval-requested`                                      | -                                    | Not a line. A `t0Item` outside `t0Trace` with Approve and Deny buttons. |
| `approval-responded`                                      | `'running'` if approved, none if not | Running … if approved, Denied … if not                                   |
| `output-available`                                        | none                                 | Ran …                                                                    |
| `output-error`                                            | `'error'`                            | Failed to run …                                                          |
| `output-denied`                                           | none                                 | Denied …                                                                 |

A tool is a plain `t0TraceLine` while it runs, and a `t0TraceCollapsible` once its output arrives.

```ts showLineNumbers
import { Component, input } from '@angular/core';

@Component({
  selector: 'app-tool-line',
  imports: [CodeBlock, CodeBlockContent, LucideTerminal, TraceCollapsible, TraceCollapsiblePanel, TraceCollapsibleTrigger, TraceIcon, TraceLine, TraceTitle],
  host: { class: 'contents' },
  template: `
    @let tool = part();
    @let command = tool.input?.command;

    @if (tool.state === 'output-denied' || (tool.state === 'approval-responded' && !tool.approval.approved)) {
      <span t0TraceLine>
        <span t0TraceIcon><svg lucideTerminal /></span>
        <span t0TraceTitle>Denied {{ command }}</span>
      </span>
    } @else if (tool.state === 'output-available' || tool.state === 'output-error') {
      @let failed = tool.state === 'output-error';
      <div t0TraceCollapsible>
        <button t0TraceCollapsibleTrigger>
          <span t0TraceLine [status]="failed ? 'error' : undefined">
            <span t0TraceIcon><svg lucideTerminal /></span>
            <span t0TraceTitle>{{ failed ? 'Failed to run' : 'Ran' }} {{ command }}</span>
          </span>
        </button>
        <div t0TraceCollapsiblePanel>
          <div t0CodeBlock size="sm">
            <pre t0CodeBlockContent wrap class="max-h-64" [code]="tool.state === 'output-error' ? tool.errorText : tool.output.stdout"></pre>
          </div>
        </div>
      </div>
    } @else {
      <span t0TraceLine [status]="streaming() ? 'running' : 'error'">
        <span t0TraceIcon><svg lucideTerminal /></span>
        <span t0TraceTitle>{{ streaming() ? 'Running' : 'Failed to run' }} {{ command }}</span>
      </span>
    }
  `,
})
export class ToolLine {
  readonly part = input.required<ToolPart>();
  readonly streaming = input(false);
}
```

```angular-html showLineNumbers
<div t0Trace>
  @for (part of message.parts; track $index) {
    @if (part.type === 'tool-runCommand') {
      <app-tool-line [part]="part" [streaming]="streaming" />
    }
  }
</div>
```

`ToolPart` is the `tool-runCommand` part of your message type, and `streaming` is true for the last message while `chat.status` is `submitted` or `streaming`.

A tool that runs on the client stays `input-available` after the chat stops until you call `addToolOutput`. Treat it as waiting, not failed.

## Output in a Sheet

For long output, wrap the `t0TraceLine` in a `t0SheetTrigger` and show the output in the sheet.

::preview name="ai-elements-tool-sheet" previewClass="h-auto"

See [Trace](/docs/components/trace#dialog).

## Approval

A pending approval is a question for the person, not a step the agent took, so it sits outside `t0Trace` as a `t0Item`. Once the person answers, the tool goes back to being a line. See [Confirmation](/docs/ai-elements/confirmation).

::preview name="ai-elements-tool-approval" previewClass="h-auto"

```angular-html showLineNumbers
@if (part.state === 'approval-requested') {
  <div t0Item variant="outline" size="sm">
    <div t0ItemMedia variant="icon"><svg lucideTerminal /></div>
    <div t0ItemContent>
      <div t0ItemTitle>Run {{ part.input.command }}?</div>
    </div>
    <div t0ItemActions>
      <button t0Button size="sm" variant="outline" (action)="chat.addToolApprovalResponse({ id: part.approval.id, approved: false })">
        Deny
      </button>
      <button t0Button size="sm" (action)="chat.addToolApprovalResponse({ id: part.approval.id, approved: true })">
        Approve
      </button>
    </div>
  </div>
}
```

Pass `sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses` to [`Chat`](https://ai-sdk.dev/docs/getting-started/angular) so the chat continues once every approval has an answer.

## API Reference

See [Trace](/docs/components/trace#api-reference).
