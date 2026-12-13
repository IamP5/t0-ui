---
title: Prompt Input
description: A message field with attachments and a send button.
---

::preview name="ai-elements-prompt-input" previewClass="h-auto"

Prompt Input is the field the person types into to message the agent. It is an [Input Group](/docs/components/input-group) with a textarea, an attach button, the [Model Selector](/docs/ai-elements/model-selector) menus and a send button. Attached files show as [Attachment](/docs/components/attachment) chips above the text.

## Installation

Prompt Input is built with the [Input Group](/docs/components/input-group), [Attachment](/docs/components/attachment) and [Dropdown Menu](/docs/components/dropdown-menu) components.

```bash
npx shadcn@4.24.1 add @t0/input-group @t0/attachment @t0/dropdown-menu
```

## Usage

```ts showLineNumbers
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from '@/components/ui/input-group/input-group';
```

```angular-html showLineNumbers
<form (submit)="onSubmit($event)">
  <div t0InputGroup>
    <textarea
      t0InputGroupTextarea
      [(value)]="text"
      placeholder="Ask the agent to change your code..."
      class="p-3"
    ></textarea>
    <div t0InputGroupAddon align="block-end">
      <button
        t0InputGroupButton
        size="icon-sm"
        variant="outline"
        class="rounded-full"
        aria-label="Attach files"
        (action)="fileInput.click()"
      >
        <svg lucidePlus />
      </button>
      <button
        t0InputGroupButton
        type="submit"
        size="icon-sm"
        variant="default"
        class="ml-auto rounded-full"
        [disabled]="!canSend()"
        aria-label="Send"
      >
        <svg lucideArrowUp />
      </button>
    </div>
  </div>
</form>
```

## Attachments

The attach button opens a hidden file input. Show each file as an [Attachment](/docs/components/attachment) in an addon with `align="block-start"`, with a button to remove it.

## Model and Effort

Put the two [Model Selector](/docs/ai-elements/model-selector) menus in the `block-end` addon, between the attach and send buttons. Move `ml-auto` from the send button to the first menu trigger, so both menus sit next to the send button.

## Keyboard

Enter sends the message. Shift+Enter adds a new line.

```angular-html showLineNumbers
<textarea t0InputGroupTextarea [(value)]="text" submitShortcut="enter"></textarea>
```

With no `(submit)` listener on the textarea, the shortcut submits the form it is in.

## AI SDK

Send the text and the `FileList` from the file input.

```ts showLineNumbers
this.chat.sendMessage({ text, files });
```

The route streams the reply with `result.pipeUIMessageStreamToResponse(res)`.
