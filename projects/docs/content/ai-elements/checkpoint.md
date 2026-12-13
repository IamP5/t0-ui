---
title: Checkpoint
description: Marks a point in the conversation you can return to.
---

::preview name="ai-elements-checkpoint" previewClass="h-auto"

Checkpoint is a point in the conversation you can return to. It is a [Marker](/docs/components/marker) after a turn, with a Restore button. Restore keeps that turn and drops every message after it.

## Installation

Checkpoint is built with the [Marker](/docs/components/marker) and [Button](/docs/components/button) components.

```bash
npx shadcn@4.24.1 add @t0/marker @t0/button
```

## Usage

Render a marker after the turn, with a button that restores it.

```angular-html showLineNumbers
<div t0Marker variant="separator">
  <span t0MarkerContent class="inline-flex items-center gap-2">
    {{ label }}
    <button t0Button size="xs" variant="outline" (action)="restore()">Restore</button>
  </span>
</div>
```

See [Marker](/docs/components/marker#separator).

## AI SDK

Restore replaces the thread with the messages up to and including that turn. Every later turn is removed. Send a new message to continue from there. With [`Chat`](https://ai-sdk.dev/docs/getting-started/angular), assign the shorter list to `chat.messages`.

```ts showLineNumbers
protected restore(messageId: string): void {
  const messages = this.chat.messages;
  const index = messages.findIndex((message) => message.id === messageId);
  this.chat.messages = messages.slice(0, index + 1);
}
```

## AI SDK Helper

To script a checkpoint with [`createChat`](https://ui.shadcn.com/docs/helpers/ai-sdk), write it as a data part on the agent's turn. Send the same `id` again only when you mean to update that checkpoint.

```ts showLineNumbers
const chat = createChat()
  .user('Rename the button component to action.')
  .assistant(({ writer }) => {
    writer.text('Renamed Button to Action in components/ui/button.tsx.');
    writer.data({
      type: 'data-checkpoint',
      id: 'rename',
      data: { label: 'Button renamed' },
    });
  })
  .user('Update the docs to match.')
  .assistant(({ writer }) => {
    writer.text('Updated the Button page to say Action.');
  });
```
