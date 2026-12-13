---
title: Terminal
description: Displays a command the agent runs, with its output as it streams.
---

::preview name="ai-elements-terminal" previewClass="h-auto"

Terminal is a shell command the agent runs, such as a lint, a test run or a build. The line shows the command, and its output streams in underneath while it runs.

Terminal is built with `t0Trace` with a `t0TraceCollapsible` for each command.

## Installation

Terminal is built with the [Trace](/docs/components/trace) and [Code Block](/docs/components/code-block) components.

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
        <span t0TraceTitle>Ran pnpm build</span>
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

## Exit Code

A command that exits with any code other than `0` failed. Set `status="error"`.

::preview name="ai-elements-terminal-error" previewClass="h-auto"

| Command                  | `status`    | Title                        |
| ------------------------ | ----------- | ---------------------------- |
| Running                  | `"running"` | Running pnpm build           |
| Exited with `0`          | none        | Ran pnpm build               |
| Exited with another code | `"error"`   | pnpm lint exited with code 1 |

The command is a tool call, so its states map the same way as in [Tool](/docs/ai-elements/tool#states).

## Open While Running

Open the line once the first output arrives, so the output is visible while the command runs. Leave it open or closed after that, as in [Trace](/docs/components/trace#open-state).

## AI SDK

A tool result arrives only once the command exits. To stream the output while it runs, write it from the tool as a data part with the tool call's id. The AI SDK replaces a data part that has the same id, so the output grows in place.

```ts showLineNumbers
writer.write({
  type: 'data-terminal',
  id: toolCallId,
  data: { output },
});
```

On the client, find the data part that matches each tool part.

```ts showLineNumbers
function getOutput(message: ChatMessage, toolCallId: string): string {
  for (const part of message.parts) {
    if (part.type === 'data-terminal' && part.id === toolCallId) {
      return part.data.output;
    }
  }

  return '';
}
```

## API Reference

See [Trace](/docs/components/trace#api-reference).
