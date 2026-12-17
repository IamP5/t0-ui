import { Component, signal } from '@angular/core';
import { Chat } from '@ai-sdk/angular';
import { createChat } from '@shadcn/helpers/ai-sdk';
import type { UIMessage } from 'ai';
import { Bubble, BubbleContent } from '@/components/ui/bubble/bubble';
import { Button } from '@/components/ui/button/button';
import { Message, MessageContent } from '@/components/ui/message/message';
import {
  Trace,
  TraceCollapsible,
  TraceCollapsiblePanel,
  TraceCollapsibleTrigger,
  TraceLine,
  TraceTitle,
} from '@/components/ui/trace/trace';

const script = createChat()
  .user('Why is the checkout deploy so slow?')
  .assistant(({ writer }) => {
    writer.reasoning(
      'The deploy log has three phases. Install takes 38s and next build takes 52s, both normal for this repo.\n\nImage optimization takes 3m 50s. It reruns on every deploy because its cache key includes the commit hash, so the cache never hits.',
      { delayMs: 40 },
    );
    writer.sleep(400);
    writer.text(
      'Image optimization is the bottleneck. Key its cache on the lockfile and the image directory instead of the commit hash, and the deploy should take under two minutes.',
    );
  });

const transcript = script.get();
const [question] = script.get(1);
const transport = script.transport({ delayMs: 20 });

@Component({
  selector: 'docs-ai-elements-reasoning-demo',
  imports: [
    Bubble,
    BubbleContent,
    Button,
    Message,
    MessageContent,
    Trace,
    TraceCollapsible,
    TraceCollapsiblePanel,
    TraceCollapsibleTrigger,
    TraceLine,
    TraceTitle,
  ],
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
          @let reasoning = reasoningOf(message);
          @let text = textOf(message);
          <div t0Message>
            <div t0MessageContent class="gap-4">
              @if (reasoning.length > 0) {
                <div t0Trace>
                  @for (part of reasoning; track $index) {
                    @let running = streaming && part.state === 'streaming';
                    @if (part.text === '') {
                      <span t0TraceLine [status]="running ? 'running' : undefined">
                        <span t0TraceTitle>{{ running ? 'Thinking' : 'Thought for 5s' }}</span>
                      </span>
                    } @else {
                      <!-- The person's choice wins. Until they make one, the line is open while the model thinks. -->
                      <div t0TraceCollapsible [open]="open() ?? (replayed() ? running : true)" (openChange)="open.set($event)">
                        <button t0TraceCollapsibleTrigger>
                          <span t0TraceLine [status]="running ? 'running' : undefined">
                            <span t0TraceTitle>{{ running ? 'Thinking' : 'Thought for 5s' }}</span>
                          </span>
                        </button>
                        <div t0TraceCollapsiblePanel class="whitespace-pre-wrap">{{ part.text }}</div>
                      </div>
                    }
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
export class AiElementsReasoningDemo {
  protected readonly chat = new Chat({ messages: transcript, transport });
  /** Whether the person opened or closed the line. Unset until they do. */
  protected readonly open = signal<boolean | undefined>(undefined);
  /** The first transcript is shown open. A replay opens the line only while it streams. */
  protected readonly replayed = signal(false);

  protected busy(): boolean {
    return this.chat.status === 'submitted' || this.chat.status === 'streaming';
  }

  protected textOf(message: UIMessage): string {
    return message.parts.reduce((text, part) => (part.type === 'text' ? text + part.text : text), '');
  }

  protected reasoningOf(message: UIMessage) {
    return message.parts.filter((part) => part.type === 'reasoning');
  }

  protected replay(): void {
    this.open.set(undefined);
    this.replayed.set(true);
    this.chat.messages = [];
    void this.chat.sendMessage(question);
  }
}
