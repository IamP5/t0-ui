---
title: Confirmation
description: Asks for approval before a tool runs.
---

::preview name="ai-elements-confirmation" previewClass="h-auto"

Confirmation asks the person for a yes or no before a tool runs. The question is an [Item](/docs/components/item) with Deny and Approve buttons. Once the person answers, the call becomes a [Tool](/docs/ai-elements/tool) line.

## Installation

Confirmation is built with the [Item](/docs/components/item) and [Button](/docs/components/button) components.

```bash
npx shadcn@4.24.1 add @t0/item @t0/button
```

## Usage

```angular-html showLineNumbers
<div t0Item variant="outline" size="sm">
  <div t0ItemMedia variant="icon"><svg lucideTerminal /></div>
  <div t0ItemContent>
    <div t0ItemTitle>Run {{ part.input.command }}?</div>
    <p t0ItemDescription>The command runs in this project.</p>
  </div>
  <div t0ItemActions>
    <button t0Button size="sm" variant="outline" (action)="deny()">Deny</button>
    <button t0Button size="sm" (action)="approve()">Approve</button>
  </div>
</div>
```

## AI SDK

While the part is `approval-requested`, answer with the approval id. Pass `sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses` to [`Chat`](https://ai-sdk.dev/docs/getting-started/angular) so the chat continues once every approval has an answer.

```ts showLineNumbers
this.chat.addToolApprovalResponse({
  id: part.approval.id,
  approved: true,
});
```

```ts showLineNumbers
import { Chat } from '@ai-sdk/angular';
import { lastAssistantMessageIsCompleteWithApprovalResponses } from 'ai';

protected readonly chat = new Chat({
  sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses,
});
```

Approve streams the tool output. Deny streams `output-denied`. Either way, the part becomes a Tool line.

See [Tool](/docs/ai-elements/tool#approval).

## AI SDK Helper

To script an approval with [`createChat`](https://ui.shadcn.com/docs/helpers/ai-sdk), set `needsApproval` on the tool. The `output` streams after approval, and the next agent turn reads `toolCall.approved`.

```ts showLineNumbers
const chat = createChat()
  .user('Clean up the build folder.')
  .assistant(({ writer }) => {
    writer.tool('runCommand', {
      input: { command: 'rm -rf dist' },
      needsApproval: true,
      output: { stdout: '' },
    });
  })
  .assistant(({ writer, toolCall }) => {
    writer.text(toolCall?.approved ? 'Removed the dist folder.' : 'Okay, I left the dist folder in place.');
  });
```
