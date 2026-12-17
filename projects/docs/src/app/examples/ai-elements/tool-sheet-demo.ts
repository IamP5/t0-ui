import { Component } from '@angular/core';
import { Chat } from '@ai-sdk/angular';
import { LucideChevronRight, LucideFileText } from '@lucide/angular';
import { createChat } from '@shadcn/helpers/ai-sdk';
import type { UIDataTypes, UIMessage } from 'ai';
import { Bubble, BubbleContent } from '@/components/ui/bubble/bubble';
import { Button } from '@/components/ui/button/button';
import { CodeBlock, CodeBlockContent } from '@/components/ui/code-block/code-block';
import { Message, MessageContent } from '@/components/ui/message/message';
import {
  Sheet,
  SheetBackdrop,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet/sheet';
import { Trace, TraceIcon, TraceLine, TraceTitle } from '@/components/ui/trace/trace';
import { PopupLazy } from '@/lib/popup';

type ChatMessage = UIMessage<
  unknown,
  UIDataTypes,
  {
    readFile: {
      input: { path: string };
      output: { path: string; content: string };
    };
  }
>;

const PACKAGE_JSON = `{
  "name": "acme-chat",
  "private": true,
  "dependencies": {
    "@ai-sdk/react": "^4.0.0",
    "ai": "^7.0.0",
    "next": "^16.3.0"
  }
}`;

const script = createChat<ChatMessage>()
  .user('Which AI SDK version does this app use?')
  .assistant(({ writer }) => {
    writer
      .tool('readFile', { input: { path: 'package.json' } })
      .sleep(900)
      .output({ path: 'package.json', content: PACKAGE_JSON });
    writer.text('It uses ai 7 with @ai-sdk/react 4.');
  });

const initialMessages = script.get(0);
const transport = script.transport({ delayMs: 20 });

@Component({
  selector: 'docs-ai-elements-tool-sheet-demo',
  imports: [
    Bubble,
    BubbleContent,
    Button,
    CodeBlock,
    CodeBlockContent,
    LucideChevronRight,
    LucideFileText,
    Message,
    MessageContent,
    PopupLazy,
    Sheet,
    SheetBackdrop,
    SheetContent,
    SheetDescription,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
    Trace,
    TraceIcon,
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
          <div t0Message>
            <div t0MessageContent class="gap-4">
              @for (part of message.parts; track $index) {
                @if (part.type === 'text') {
                  <p>{{ part.text }}</p>
                } @else if (part.type === 'tool-readFile') {
                  @if (part.state !== 'output-available') {
                    @let running = streaming && (part.state === 'input-streaming' || part.state === 'input-available');
                    <div t0Trace>
                      <span t0TraceLine [status]="running ? 'running' : 'error'">
                        <span t0TraceIcon><svg lucideFileText /></span>
                        <span t0TraceTitle>{{ running ? 'Reading' : 'Failed to read' }} {{ part.input?.path }}</span>
                      </span>
                    </div>
                  } @else {
                    <div t0Trace>
                      <ng-container t0Sheet>
                        <button t0SheetTrigger>
                          <span t0TraceLine>
                            <span t0TraceIcon><svg lucideFileText /></span>
                            <span t0TraceTitle>Read {{ part.output.path }}</span>
                            <span t0TraceIcon><svg lucideChevronRight /></span>
                          </span>
                        </button>
                        <div t0SheetBackdrop></div>
                        <div t0SheetContent>
                          <ng-container *t0PopupLazy>
                            <div t0SheetHeader>
                              <h2 t0SheetTitle class="font-mono">{{ part.output.path }}</h2>
                              <p t0SheetDescription>{{ lineCount(part.output.content) }} lines</p>
                            </div>
                            <div t0CodeBlock class="mx-6 mb-6 w-auto">
                              <pre t0CodeBlockContent lineNumbers [code]="part.output.content"></pre>
                            </div>
                          </ng-container>
                        </div>
                      </ng-container>
                    </div>
                  }
                }
              }
            </div>
          </div>
        }
      }
      @if (!busy()) {
        @let nextMessage = next();
        <button t0Button variant="outline" size="sm" class="mt-auto self-start" (action)="nextMessage ? send(nextMessage) : reset()">
          {{ nextMessage ? 'Send message' : 'Reset' }}
        </button>
      }
    </div>
  `,
})
export class AiElementsToolSheetDemo {
  protected readonly chat = new Chat<ChatMessage>({ messages: initialMessages, transport });

  protected busy(): boolean {
    return this.chat.status === 'submitted' || this.chat.status === 'streaming';
  }

  protected next(): ChatMessage | null {
    return script.next(this.chat.messages);
  }

  protected textOf(message: ChatMessage): string {
    return message.parts.reduce((text, part) => (part.type === 'text' ? text + part.text : text), '');
  }

  protected lineCount(content: string): number {
    return content.split('\n').length;
  }

  protected send(message: ChatMessage): void {
    void this.chat.sendMessage(message);
  }

  protected reset(): void {
    this.chat.messages = initialMessages;
  }
}
