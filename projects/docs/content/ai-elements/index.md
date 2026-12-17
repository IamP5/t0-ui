---
title: AI Elements
description: Patterns for agentic interfaces, built from t0-ui components.
---

AI Elements are patterns for building agentic interfaces. Each one is a composition of t0-ui components that you copy into your project. There is no package to install. The code is yours.

A [Chat](/docs/ai-elements/chat) is a list of [Message](/docs/ai-elements/message) turns inside a [Message Scroller](/docs/components/message-scroller). The steps an agent takes inside a turn, like [Reasoning](/docs/ai-elements/reasoning), [Tool](/docs/ai-elements/tool) and [Plan](/docs/ai-elements/plan), are built on [Trace](/docs/components/trace), so every step has the same shape.

**Building a chatbot?** Follow the AI SDK's [Angular guide](https://ai-sdk.dev/docs/getting-started/angular) to stream a reply from a model, then draw the thread with these patterns. Every pattern page shows how to render the parts of a `Chat` from `@ai-sdk/angular`.

## Patterns

:::linked-cards
::linked-card href="/docs/ai-elements/chain-of-thought" title="Chain of Thought" description="A summary that expands into the steps an agent took."
::linked-card href="/docs/ai-elements/chat" title="Chat" description="The thread. Message Scroller keeps your place while the reply streams."
::linked-card href="/docs/ai-elements/checkpoint" title="Checkpoint" description="A point in the conversation you can return to."
::linked-card href="/docs/ai-elements/confirmation" title="Confirmation" description="A prompt to approve or deny a tool before it runs."
::linked-card href="/docs/ai-elements/context" title="Context" description="How much of the context window the conversation has used."
::linked-card href="/docs/ai-elements/file-tree" title="File Tree" description="The files the agent changed, as a folder tree."
::linked-card href="/docs/ai-elements/inline-citation" title="Inline Citation" description="A source in the sentence that opens on hover."
::linked-card href="/docs/ai-elements/message" title="Message" description="One turn. The person's message, and the agent's reply with its actions."
::linked-card href="/docs/ai-elements/model-selector" title="Model Selector" description="Two menus. One picks the model the agent runs, the other picks how hard it thinks."
::linked-card href="/docs/ai-elements/plan" title="Plan" description="The steps the agent plans to take, and how far it has got."
::linked-card href="/docs/ai-elements/prompt-input" title="Prompt Input" description="A message field with attachments and a send button."
::linked-card href="/docs/ai-elements/queue" title="Queue" description="The agent's todo list, split into what is left and what is done."
::linked-card href="/docs/ai-elements/reasoning" title="Reasoning" description="The agent's thinking as it streams."
::linked-card href="/docs/ai-elements/sources" title="Sources" description="The links the agent used for a reply."
::linked-card href="/docs/ai-elements/stack-trace" title="Stack Trace" description="A failed tool call and its stack frames."
::linked-card href="/docs/ai-elements/subagent" title="Subagent" description="A subagent run, with its tool calls and result."
::linked-card href="/docs/ai-elements/suggestion" title="Suggestion" description="A short prompt you can send to the agent in one click."
::linked-card href="/docs/ai-elements/task" title="Task" description="The steps the agent takes, as it takes them."
::linked-card href="/docs/ai-elements/terminal" title="Terminal" description="A command the agent runs, with its output as it streams."
::linked-card href="/docs/ai-elements/test-results" title="Test Results" description="A test run by the agent, with its suites and failures."
::linked-card href="/docs/ai-elements/tool" title="Tool" description="A tool call the agent makes, from input to output."
:::

## AI SDK

The patterns read the messages of a `Chat` from [`@ai-sdk/angular`](https://ai-sdk.dev/docs/getting-started/angular). `Chat` keeps its state in signals, so a template reads `chat.messages`, `chat.status` and `chat.error` directly, and the view updates as the reply streams.

```bash
npm install ai @ai-sdk/angular
```

```ts showLineNumbers
import { Component } from '@angular/core';
import { Chat } from '@ai-sdk/angular';

@Component({
  selector: 'app-chat',
  template: `
    @for (message of chat.messages; track message.id) {
      @for (part of message.parts; track $index) {
        @switch (part.type) {
          @case ('text') {
            <p>{{ part.text }}</p>
          }
          @case ('reasoning') {
            <!-- A Reasoning line. -->
          }
        }
      }
    }
  `,
})
export class ChatPage {
  // Posts to /api/chat by default. Pass a transport to reach another backend.
  protected readonly chat = new Chat({});
}
```

A message is a list of parts. Each pattern draws one kind of part:

| Part                  | Pattern                                                                                      |
| --------------------- | -------------------------------------------------------------------------------------------- |
| `text`                | [Message](/docs/ai-elements/message)                                                         |
| `reasoning`           | [Reasoning](/docs/ai-elements/reasoning)                                                     |
| `tool-*`              | [Tool](/docs/ai-elements/tool), [Terminal](/docs/ai-elements/terminal), [Task](/docs/ai-elements/task) |
| `tool-*` that asks    | [Confirmation](/docs/ai-elements/confirmation)                                               |
| `source-url`          | [Sources](/docs/ai-elements/sources), [Inline Citation](/docs/ai-elements/inline-citation)   |
| `file`                | [Attachment](/docs/components/attachment)                                                    |

### Demos without a model

The demos on these pages run with no model, API route or API key. Each one scripts its conversation with `createChat` from [`@shadcn/helpers/ai-sdk`](https://ui.shadcn.com/docs/helpers/ai-sdk) and streams it through the real `Chat`, so the parts arrive as they would from a model. The helper has no React code in it. It returns AI SDK messages and a transport.

```bash
npm install @shadcn/helpers
```

```ts showLineNumbers
import { Chat } from '@ai-sdk/angular';
import { createChat } from '@shadcn/helpers/ai-sdk';

const script = createChat()
  .user('Why is the checkout deploy so slow?')
  .assistant(({ writer }) => {
    writer.reasoning('The deploy log has three phases. Image optimization takes the longest.');
    writer.text('Image optimization is the bottleneck.');
  });

// get(0) starts with no messages. sendMessage(script.next(chat.messages)) sends the next scripted turn.
const chat = new Chat({ messages: script.get(0), transport: script.transport() });
```

Use it to build a pattern before the backend exists, and to test one against a stream that is the same on every run.

## Coming from AI SDK Elements

[AI SDK Elements](https://elements.ai-sdk.dev) is a set of React components. If you are moving a React chat to Angular, this is the pattern or component that replaces each file.

| AI SDK Elements        | t0-ui                                                |
| ---------------------- | ---------------------------------------------------- |
| `agent.tsx`            | [Subagent](/docs/ai-elements/subagent)               |
| `attachments.tsx`      | [Attachment](/docs/components/attachment)            |
| `chain-of-thought.tsx` | [Chain of Thought](/docs/ai-elements/chain-of-thought) |
| `checkpoint.tsx`       | [Checkpoint](/docs/ai-elements/checkpoint)           |
| `code-block.tsx`       | [Code Block](/docs/components/code-block)            |
| `commit.tsx`           | [Trace](/docs/components/trace#commit)               |
| `confirmation.tsx`     | [Confirmation](/docs/ai-elements/confirmation)       |
| `context.tsx`          | [Context](/docs/ai-elements/context)                 |
| `conversation.tsx`     | [Chat](/docs/ai-elements/chat)                       |
| `file-tree.tsx`        | [File Tree](/docs/ai-elements/file-tree)             |
| `inline-citation.tsx`  | [Inline Citation](/docs/ai-elements/inline-citation) |
| `message.tsx`          | [Message](/docs/ai-elements/message)                 |
| `model-selector.tsx`   | [Model Selector](/docs/ai-elements/model-selector)   |
| `plan.tsx`             | [Plan](/docs/ai-elements/plan)                       |
| `prompt-input.tsx`     | [Prompt Input](/docs/ai-elements/prompt-input)       |
| `question.tsx`         | [Questionnaire](/docs/components/questionnaire)      |
| `queue.tsx`            | [Queue](/docs/ai-elements/queue)                     |
| `reasoning.tsx`        | [Reasoning](/docs/ai-elements/reasoning)             |
| `shimmer.tsx`          | [shimmer](/docs/utils/shimmer)                       |
| `sources.tsx`          | [Sources](/docs/ai-elements/sources)                 |
| `stack-trace.tsx`      | [Stack Trace](/docs/ai-elements/stack-trace)         |
| `suggestion.tsx`       | [Suggestion](/docs/ai-elements/suggestion)           |
| `task.tsx`             | [Task](/docs/ai-elements/task)                       |
| `terminal.tsx`         | [Terminal](/docs/ai-elements/terminal)               |
| `test-results.tsx`     | [Test Results](/docs/ai-elements/test-results)       |
| `tool.tsx`             | [Tool](/docs/ai-elements/tool)                       |

## New projects

:::steps

::step Add the components

```bash
npx shadcn@4.24.1 add @t0/trace @t0/code-block
```

::step Copy a pattern

Open a pattern above and copy its code into your project. Each page lists any other components it needs.

Or ask your coding agent to do it:

```txt title="Prompt"
Add the Reasoning pattern from <registry-url>/docs/ai-elements/reasoning to my chat.
```

:::
