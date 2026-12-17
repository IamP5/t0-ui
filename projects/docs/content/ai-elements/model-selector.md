---
title: Model Selector
description: Two menus. One picks the model the agent runs, the other picks how hard it thinks.
---

::preview name="ai-elements-model-selector" previewClass="h-auto"

## Installation

Model Selector is built with the [Dropdown Menu](/docs/components/dropdown-menu) and [Input Group](/docs/components/input-group) components.

```bash
npx shadcn@4.24.1 add @t0/dropdown-menu @t0/input-group
```

## Usage

```ts showLineNumbers
import { LucideArrowUp, LucideChevronDown } from '@lucide/angular';
import { buttonVariants } from '@/components/ui/button/button';
import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuGroupLabel,
  MenuRadioGroup,
  MenuRadioItem,
  MenuTrigger,
} from '@/components/ui/dropdown-menu/dropdown-menu';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
  inputGroupButtonVariants,
} from '@/components/ui/input-group/input-group';
import { cn } from '@/lib/utils';
```

A menu trigger is a ui-sdk part, so it cannot also be a `t0InputGroupButton`. Give it the input group button's classes instead.

```ts showLineNumbers
protected readonly trigger = cn(buttonVariants({ variant: 'ghost' }), inputGroupButtonVariants({ size: 'sm' }));
```

```angular-html showLineNumbers
<div t0InputGroup>
  <textarea t0InputGroupTextarea placeholder="Ask the agent to change your code..."></textarea>
  <div t0InputGroupAddon align="block-end">
    <ng-container t0Menu>
      <button t0MenuTrigger type="button" [class]="trigger">
        GPT-5
        <svg lucideChevronDown />
      </button>
      <div t0MenuContent align="start">
        <div t0MenuRadioGroup [(value)]="model">
          <div t0MenuGroup>
            <div t0MenuGroupLabel>OpenAI</div>
            <div t0MenuRadioItem value="gpt-5" [closeOnSelect]="true">GPT-5</div>
            <div t0MenuRadioItem value="gpt-5-mini" [closeOnSelect]="true">GPT-5 mini</div>
          </div>
        </div>
      </div>
    </ng-container>
    <ng-container t0Menu>
      <button t0MenuTrigger type="button" [class]="trigger">
        Medium
        <svg lucideChevronDown />
      </button>
      <div t0MenuContent align="start">
        <div t0MenuRadioGroup [(value)]="effort">
          <div t0MenuRadioItem value="low" [closeOnSelect]="true">Low</div>
          <div t0MenuRadioItem value="medium" [closeOnSelect]="true">Medium</div>
          <div t0MenuRadioItem value="high" [closeOnSelect]="true">High</div>
        </div>
      </div>
    </ng-container>
    <button t0InputGroupButton type="submit" variant="default" class="ml-auto" aria-label="Send">
      <svg lucideArrowUp />
    </button>
  </div>
</div>
```

## AI SDK

Send the model and the effort with the message. Map them to a model and provider options in the route. The [Angular guide](https://ai-sdk.dev/docs/getting-started/angular) serves it with Express.

```ts showLineNumbers
this.chat.sendMessage({ text }, { body: { model: this.model(), effort: this.effort() } });
```

```ts showLineNumbers
import { anthropic } from '@ai-sdk/anthropic';
import { openai } from '@ai-sdk/openai';
import { convertToModelMessages, streamText, type UIMessage } from 'ai';

const models = {
  'gpt-5': openai('gpt-5'),
  'gpt-5-mini': openai('gpt-5-mini'),
  'claude-sonnet-4-5': anthropic('claude-sonnet-4-5'),
  'claude-haiku-4-5': anthropic('claude-haiku-4-5'),
};

app.post('/api/chat', async (req, res) => {
  const { messages, model, effort } = req.body as {
    messages: UIMessage[];
    model: keyof typeof models;
    effort: 'low' | 'medium' | 'high';
  };

  const result = streamText({
    model: models[model] ?? models['gpt-5'],
    messages: await convertToModelMessages(messages),
    providerOptions: {
      openai: { reasoningEffort: effort },
      anthropic: { effort },
    },
  });

  result.pipeUIMessageStreamToResponse(res);
});
```

Each provider reads its own key in `providerOptions` and ignores the rest.
