import { Component, computed, input, signal } from '@angular/core';
import { Chat } from '@ai-sdk/angular';
import { createChat } from '@shadcn/helpers/ai-sdk';
import type { UIMessage } from 'ai';
import { LucideCircleCheck, LucideCircleExclamationPoint, LucideLoaderCircle } from '@lucide/angular';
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

interface TaskData {
  title: string;
  steps: { title: string; status: 'done' | 'running' | 'error' }[];
}

type ChatMessage = UIMessage<unknown, { task: TaskData }>;

type TaskPart = Extract<ChatMessage['parts'][number], { type: 'data-task' }>;

type Status = 'running' | 'error' | undefined;

const TASKS = [
  {
    id: 'find',
    title: ['Finding the project files', 'Found the project files'],
    steps: [
      ['Searching for generateMetadata', 'Searched for generateMetadata'],
      ['Reading app/layout.tsx', 'Read app/layout.tsx'],
      ['Reading app/page.tsx', 'Read app/page.tsx'],
    ],
  },
  {
    id: 'update',
    title: ['Updating the page metadata', 'Updated the page metadata'],
    steps: [
      ['Editing app/layout.tsx', 'Edited app/layout.tsx'],
      ['Editing app/page.tsx', 'Edited app/page.tsx'],
    ],
  },
];

function taskAt(task: (typeof TASKS)[number], done: number): TaskData {
  return {
    title: task.title[done < task.steps.length ? 0 : 1],
    steps: task.steps.slice(0, done + 1).map(([running, finished], index) => ({
      title: index < done ? finished : running,
      status: index < done ? 'done' : 'running',
    })),
  };
}

const script = createChat<ChatMessage>()
  .user('Add Open Graph metadata to the home page.')
  .assistant(({ writer }) => {
    TASKS.forEach((task) => {
      for (let done = 0; done <= task.steps.length; done++) {
        writer.data({ type: 'data-task', id: task.id, data: taskAt(task, done) }).sleep(900);
      }
    });
    writer.text(
      'Added Open Graph defaults to app/layout.tsx and a title, description and image for the home page in app/page.tsx.',
    );
  });

const transcript = script.get();
const [question] = script.get(1);
const transport = script.transport({ delayMs: 20 });

function getStepStatus(status: TaskData['steps'][number]['status'], streaming: boolean): Status {
  if (status === 'done') {
    return undefined;
  }

  return status === 'running' && streaming ? 'running' : 'error';
}

/** One task. It is open while a step runs, until the person opens or closes it. */
@Component({
  selector: 'docs-ai-elements-task-row',
  imports: [
    LucideCircleCheck,
    LucideCircleExclamationPoint,
    LucideLoaderCircle,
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
    <div t0TraceCollapsible [open]="open() ?? status() === 'running'" (openChange)="open.set($event)">
      <button t0TraceCollapsibleTrigger>
        <span t0TraceLine [status]="status()">
          <span t0TraceIcon>
            @if (status() === 'running') {
              <svg lucideLoaderCircle class="animate-spin" />
            } @else if (status() === 'error') {
              <svg lucideCircleExclamationPoint />
            } @else {
              <svg lucideCircleCheck />
            }
          </span>
          <span t0TraceTitle>{{ task().title }}</span>
        </span>
      </button>
      <div t0TraceCollapsiblePanel keepMounted>
        <div t0Trace>
          @for (step of steps(); track step.title) {
            <span t0TraceLine [status]="step.status">
              <span t0TraceTitle>{{ step.title }}</span>
            </span>
          }
        </div>
      </div>
    </div>
  `,
})
class TaskRow {
  readonly task = input.required<TaskData>();
  readonly streaming = input(false);

  protected readonly open = signal<boolean | undefined>(undefined);
  protected readonly steps = computed(() =>
    this.task().steps.map((step) => ({ title: step.title, status: getStepStatus(step.status, this.streaming()) })),
  );
  protected readonly status = computed<Status>(() => {
    const steps = this.steps();
    return steps.some((step) => step.status === 'error')
      ? 'error'
      : steps.some((step) => step.status === 'running')
        ? 'running'
        : undefined;
  });
}

@Component({
  selector: 'docs-ai-elements-task-demo',
  imports: [Bubble, BubbleContent, Button, Message, MessageContent, TaskRow, Trace],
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
          @let tasks = tasksOf(message);
          @let text = textOf(message);
          <div t0Message>
            <div t0MessageContent class="gap-4">
              @if (tasks.length > 0) {
                <div t0Trace>
                  @for (part of tasks; track part.id) {
                    <docs-ai-elements-task-row [task]="part.data" [streaming]="streaming" />
                  }
                </div>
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
export class AiElementsTaskDemo {
  protected readonly chat = new Chat<ChatMessage>({ messages: transcript, transport });

  protected busy(): boolean {
    return this.chat.status === 'submitted' || this.chat.status === 'streaming';
  }

  protected textOf(message: ChatMessage): string {
    return message.parts.reduce((text, part) => (part.type === 'text' ? text + part.text : text), '');
  }

  protected tasksOf(message: ChatMessage): TaskPart[] {
    return message.parts.filter((part): part is TaskPart => part.type === 'data-task');
  }

  protected replay(): void {
    this.chat.messages = [];
    void this.chat.sendMessage(question);
  }
}
