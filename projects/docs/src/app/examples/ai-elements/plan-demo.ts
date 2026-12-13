import { Component, computed, input } from '@angular/core';
import { Chat } from '@ai-sdk/angular';
import { createChat } from '@shadcn/helpers/ai-sdk';
import type { UIMessage } from 'ai';
import { LucideCircle, LucideCircleCheck, LucideCircleDot, LucideRoute } from '@lucide/angular';
import { Bubble, BubbleContent } from '@/components/ui/bubble/bubble';
import { Button } from '@/components/ui/button/button';
import { Message, MessageContent } from '@/components/ui/message/message';
import {
  Trace,
  TraceCollapsible,
  TraceCollapsiblePanel,
  TraceCollapsibleTrigger,
  TraceDescription,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from '@/components/ui/trace/trace';

interface PlanData {
  title: string;
  steps: { title: string; status: 'done' | 'running' | 'pending' }[];
}

type ChatMessage = UIMessage<unknown, { plan: PlanData }>;

type PlanPart = Extract<ChatMessage['parts'][number], { type: 'data-plan' }>;

const STEPS = ['Install @base-ui/react', 'Replace the Radix imports', 'Rename asChild to render', 'Run the type checker'];

function planAt(current: number): PlanData {
  return {
    title: 'Plan: migrate to Base UI',
    steps: STEPS.map((title, index) => ({
      title,
      status: index < current ? 'done' : index === current ? 'running' : 'pending',
    })),
  };
}

const script = createChat<ChatMessage>()
  .user('Migrate the dialog components to Base UI.')
  .assistant(({ writer }) => {
    STEPS.forEach((_, index) => {
      writer.data({ type: 'data-plan', id: 'plan', data: planAt(index) }).sleep(1200);
    });
    writer.data({ type: 'data-plan', id: 'plan', data: planAt(STEPS.length) });
    writer.text('Migrated Dialog and AlertDialog. The type checker passes.');
  });

const transcript = script.get();
const [question] = script.get(1);
const transport = script.transport({ delayMs: 20 });

/** The plan line, which opens to its steps. */
@Component({
  selector: 'docs-ai-elements-plan-row',
  imports: [
    LucideCircle,
    LucideCircleCheck,
    LucideCircleDot,
    LucideRoute,
    Trace,
    TraceCollapsible,
    TraceCollapsiblePanel,
    TraceCollapsibleTrigger,
    TraceDescription,
    TraceIcon,
    TraceLine,
    TraceTitle,
  ],
  host: { class: 'contents' },
  template: `
    <div t0TraceCollapsible defaultOpen>
      <button t0TraceCollapsibleTrigger>
        <span t0TraceLine [status]="running() ? 'running' : undefined">
          <span t0TraceIcon><svg lucideRoute /></span>
          <span t0TraceTitle>{{ plan().title }}</span>
          <span t0TraceDescription>{{ done() }} of {{ plan().steps.length }} done</span>
        </span>
      </button>
      <div t0TraceCollapsiblePanel>
        <div t0Trace>
          @for (step of plan().steps; track step.title) {
            <span
              t0TraceLine
              [status]="step.status === 'pending' ? 'pending' : streaming() && step.status === 'running' ? 'running' : undefined"
            >
              <span t0TraceIcon>
                @if (step.status === 'done') {
                  <svg lucideCircleCheck />
                } @else if (step.status === 'running') {
                  <svg lucideCircleDot />
                } @else {
                  <svg lucideCircle />
                }
              </span>
              <span t0TraceTitle>{{ step.title }}</span>
            </span>
          }
        </div>
      </div>
    </div>
  `,
})
class PlanRow {
  readonly plan = input.required<PlanData>();
  readonly streaming = input(false);

  protected readonly done = computed(() => this.plan().steps.filter((step) => step.status === 'done').length);
  protected readonly running = computed(() => this.streaming() && this.done() < this.plan().steps.length);
}

@Component({
  selector: 'docs-ai-elements-plan-demo',
  imports: [Bubble, BubbleContent, Button, Message, MessageContent, PlanRow, Trace],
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
          @let plan = planOf(message);
          @let text = textOf(message);
          <div t0Message>
            <div t0MessageContent class="gap-4">
              @if (plan) {
                <div t0Trace>
                  <docs-ai-elements-plan-row [plan]="plan.data" [streaming]="streaming" />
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
export class AiElementsPlanDemo {
  protected readonly chat = new Chat<ChatMessage>({ messages: transcript, transport });

  protected busy(): boolean {
    return this.chat.status === 'submitted' || this.chat.status === 'streaming';
  }

  protected textOf(message: ChatMessage): string {
    return message.parts.reduce((text, part) => (part.type === 'text' ? text + part.text : text), '');
  }

  protected planOf(message: ChatMessage): PlanPart | undefined {
    return message.parts.find((part): part is PlanPart => part.type === 'data-plan');
  }

  protected replay(): void {
    this.chat.messages = [];
    void this.chat.sendMessage(question);
  }
}
