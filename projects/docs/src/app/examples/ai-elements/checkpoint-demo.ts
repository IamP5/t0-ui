import { Component } from '@angular/core';
import { Chat } from '@ai-sdk/angular';
import { createChat } from '@shadcn/helpers/ai-sdk';
import type { UIMessage } from 'ai';
import { Bubble, BubbleContent } from '@/components/ui/bubble/bubble';
import { Button } from '@/components/ui/button/button';
import { Marker, MarkerContent } from '@/components/ui/marker/marker';
import { Message, MessageContent } from '@/components/ui/message/message';

type ChatMessage = UIMessage<
  unknown,
  {
    checkpoint: {
      label: string;
    };
  }
>;

type CheckpointPart = Extract<ChatMessage['parts'][number], { type: 'data-checkpoint' }>;

const script = createChat<ChatMessage>()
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

const transcript = script.get();
const transport = script.transport({ delayMs: 20 });

@Component({
  selector: 'docs-ai-elements-checkpoint-demo',
  imports: [Bubble, BubbleContent, Button, Marker, MarkerContent, Message, MessageContent],
  template: `
    <div class="flex min-h-72 w-full max-w-sm flex-col gap-4 py-6 text-sm">
      @for (message of chat.messages; track message.id) {
        @let checkpoint = checkpointOf(message);
        @if (message.role === 'user') {
          <div t0Message align="end">
            <div t0MessageContent>
              <div t0Bubble align="end" variant="muted">
                <div t0BubbleContent>{{ textOf(message) }}</div>
              </div>
            </div>
          </div>
        } @else {
          <div t0Message>
            <div t0MessageContent>
              <p>{{ textOf(message) }}</p>
            </div>
          </div>
        }
        @if (checkpoint) {
          <div t0Marker variant="separator">
            <span t0MarkerContent class="inline-flex items-center gap-2">
              {{ checkpoint.data.label }}
              @if (!$last) {
                <button t0Button size="xs" variant="outline" [attr.aria-label]="'Restore to ' + checkpoint.data.label" (action)="restore(message.id)">
                  Restore
                </button>
              }
            </span>
          </div>
        }
      }
      @if (!busy()) {
        @let nextMessage = next();
        @if (nextMessage) {
          <button t0Button variant="outline" size="sm" class="mt-auto self-start" (action)="send(nextMessage)">Continue</button>
        }
      }
    </div>
  `,
})
export class AiElementsCheckpointDemo {
  protected readonly chat = new Chat<ChatMessage>({ messages: transcript, transport });

  protected busy(): boolean {
    return this.chat.status === 'submitted' || this.chat.status === 'streaming';
  }

  protected next(): ChatMessage | null {
    return script.next(this.chat.messages);
  }

  protected textOf(message: ChatMessage): string {
    return message.parts.reduce((text, part) => (part.type === 'text' ? text + part.text : text), '');
  }

  protected checkpointOf(message: ChatMessage): CheckpointPart | undefined {
    return message.parts.find((part): part is CheckpointPart => part.type === 'data-checkpoint');
  }

  protected restore(messageId: string): void {
    const messages = this.chat.messages;
    const index = messages.findIndex((message) => message.id === messageId);
    if (index === -1) return;
    this.chat.messages = messages.slice(0, index + 1);
  }

  protected send(message: ChatMessage): void {
    void this.chat.sendMessage(message);
  }
}
