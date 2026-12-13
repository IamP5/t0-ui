import { Component, computed, input } from '@angular/core';
import { Chat } from '@ai-sdk/angular';
import { createChat } from '@shadcn/helpers/ai-sdk';
import type { UIDataTypes, UIMessage } from 'ai';
import { LucideCircle, LucideCircleCheck, LucideCircleDot, LucideListChecks, LucideListTodo } from '@lucide/angular';
import { Bubble, BubbleContent } from '@/components/ui/bubble/bubble';
import { Button } from '@/components/ui/button/button';
import { Message, MessageContent } from '@/components/ui/message/message';
import {
  Trace,
  TraceCollapsible,
  TraceCollapsiblePanel,
  TraceCollapsibleTrigger,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from '@/components/ui/trace/trace';

interface Todo {
  content: string;
  status: 'pending' | 'in_progress' | 'completed';
}

type ChatMessage = UIMessage<
  unknown,
  UIDataTypes,
  {
    writeTodos: {
      input: { todos: Todo[] };
      output: string;
    };
  }
>;

type WriteTodosPart = Extract<ChatMessage['parts'][number], { type: 'tool-writeTodos' }>;

const TODOS = [
  'Add a dark variant to the theme tokens',
  'Read the theme from a cookie',
  'Add a toggle to the settings page',
  'Check contrast on the charts',
];

function todosAt(current: number): Todo[] {
  return TODOS.map((content, index) => ({
    content,
    status: index < current ? 'completed' : index === current ? 'in_progress' : 'pending',
  }));
}

const script = createChat<ChatMessage>()
  .user('Add dark mode to the settings page.')
  .assistant(({ writer }) => {
    TODOS.forEach((_, index) => {
      writer.tool('writeTodos', { input: { todos: todosAt(index) } }).output('Updated the todo list.');
      writer.sleep(1400);
    });
    writer.tool('writeTodos', { input: { todos: todosAt(TODOS.length) } }).output('Updated the todo list.');
    writer.text('Dark mode is in. The toggle is under Settings, Appearance.');
  });

const transcript = script.get();
const [question] = script.get(1);
const transport = script.transport({ delayMs: 20 });

/** One todo. The icon shows its status, and the todo in progress shimmers while the chat streams. */
@Component({
  selector: 'docs-ai-elements-queue-todo',
  imports: [LucideCircle, LucideCircleCheck, LucideCircleDot, TraceIcon, TraceLine, TraceTitle],
  host: { class: 'contents' },
  template: `
    <span t0TraceLine [status]="streaming() && todo().status === 'in_progress' ? 'running' : undefined">
      <span t0TraceIcon>
        @if (todo().status === 'completed') {
          <svg lucideCircleCheck />
        } @else if (todo().status === 'in_progress') {
          <svg lucideCircleDot />
        } @else {
          <svg lucideCircle />
        }
      </span>
      <span t0TraceTitle>{{ todo().content }}</span>
    </span>
  `,
})
class TodoLine {
  readonly todo = input.required<Todo>();
  readonly streaming = input(false);
}

/** The two sections, To do and Completed. A section with no todos is left out. */
@Component({
  selector: 'docs-ai-elements-queue-list',
  imports: [
    LucideListChecks,
    LucideListTodo,
    TodoLine,
    Trace,
    TraceCollapsible,
    TraceCollapsiblePanel,
    TraceCollapsibleTrigger,
    TraceIcon,
    TraceLine,
    TraceTitle,
  ],
  host: { class: 'contents' },
  template: `
    <div t0Trace>
      @if (pending().length > 0) {
        <div t0TraceCollapsible defaultOpen>
          <button t0TraceCollapsibleTrigger>
            <span t0TraceLine>
              <span t0TraceIcon><svg lucideListTodo /></span>
              <span t0TraceTitle>{{ pending().length }} to do</span>
            </span>
          </button>
          <div t0TraceCollapsiblePanel>
            <div t0Trace>
              @for (todo of pending(); track todo.content) {
                <docs-ai-elements-queue-todo [todo]="todo" [streaming]="streaming()" />
              }
            </div>
          </div>
        </div>
      }
      @if (completed().length > 0) {
        <div t0TraceCollapsible defaultOpen>
          <button t0TraceCollapsibleTrigger>
            <span t0TraceLine>
              <span t0TraceIcon><svg lucideListChecks /></span>
              <span t0TraceTitle>{{ completed().length }} completed</span>
            </span>
          </button>
          <div t0TraceCollapsiblePanel>
            <div t0Trace>
              @for (todo of completed(); track todo.content) {
                <docs-ai-elements-queue-todo [todo]="todo" [streaming]="streaming()" />
              }
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
class TodoQueue {
  readonly todos = input.required<Todo[]>();
  readonly streaming = input(false);

  protected readonly pending = computed(() => this.todos().filter((todo) => todo.status !== 'completed'));
  protected readonly completed = computed(() => this.todos().filter((todo) => todo.status === 'completed'));
}

@Component({
  selector: 'docs-ai-elements-queue-demo',
  imports: [Bubble, BubbleContent, Button, Message, MessageContent, TodoQueue],
  template: `
    <div class="flex min-h-72 w-full max-w-sm flex-col gap-4 py-6 text-sm">
      @for (message of chat.messages; track message.id) {
        @if (message.role === 'user') {
          <div t0Message align="end">
            <div t0MessageContent>
              <div t0Bubble align="end" variant="muted">
                <div t0BubbleContent>{{ textOf(message) }}</div>
              </div>
            </div>
          </div>
        } @else {
          @let streaming = busy() && $last;
          @let todos = todosOf(message);
          @let text = textOf(message);
          <div t0Message>
            <div t0MessageContent class="gap-4">
              @if (todos) {
                <docs-ai-elements-queue-list [todos]="todos" [streaming]="streaming" />
              }
              @if (text) {
                <p>{{ text }}</p>
              }
            </div>
          </div>
        }
      }
      @if (!busy()) {
        <button t0Button variant="outline" size="sm" class="mt-auto self-start" (action)="replay()">Replay</button>
      }
    </div>
  `,
})
export class AiElementsQueueDemo {
  protected readonly chat = new Chat<ChatMessage>({ messages: transcript, transport });

  protected busy(): boolean {
    return this.chat.status === 'submitted' || this.chat.status === 'streaming';
  }

  protected textOf(message: ChatMessage): string {
    return message.parts.reduce((text, part) => (part.type === 'text' ? text + part.text : text), '');
  }

  /** Each call sends the whole list, so the last call wins. A call whose input still streams is skipped. */
  protected todosOf(message: ChatMessage): Todo[] | undefined {
    const part = message.parts
      .filter((part): part is WriteTodosPart => part.type === 'tool-writeTodos')
      .filter((part) => part.state !== 'input-streaming')
      .at(-1);
    return part?.input?.todos as Todo[] | undefined;
  }

  protected replay(): void {
    this.chat.messages = [];
    void this.chat.sendMessage(question);
  }
}
