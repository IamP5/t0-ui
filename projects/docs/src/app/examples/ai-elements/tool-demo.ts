import { Component } from '@angular/core';
import { Chat } from '@ai-sdk/angular';
import { LucideTerminal } from '@lucide/angular';
import { createChat } from '@shadcn/helpers/ai-sdk';
import type { UIDataTypes, UIMessage } from 'ai';
import { Bubble, BubbleContent } from '@/components/ui/bubble/bubble';
import { Button } from '@/components/ui/button/button';
import { CodeBlock, CodeBlockContent } from '@/components/ui/code-block/code-block';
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

type ChatMessage = UIMessage<
  unknown,
  UIDataTypes,
  {
    runCommand: {
      input: { command: string };
      output: { stdout: string };
    };
  }
>;

type ToolPart = Extract<ChatMessage['parts'][number], { type: 'tool-runCommand' }>;

const script = createChat<ChatMessage>()
  .user('Which package managers are installed?')
  .assistant(({ writer }) => {
    writer
      .tool('runCommand', { input: { command: 'node --version' } })
      .sleep(900)
      .output({ stdout: 'v24.18.0' });
    writer
      .tool('runCommand', { input: { command: 'npm --version' } })
      .sleep(900)
      .output({ stdout: '11.6.2' });
    writer
      .tool('runCommand', { input: { command: 'pnpm --version' } })
      .sleep(900)
      .error('command not found: pnpm');
    writer.text('Node 24 and npm 11 are installed. pnpm is not.');
  });

const transcript = script.get();
const [question] = script.get(1);
const transport = script.transport({ delayMs: 20 });

@Component({
  selector: 'docs-ai-elements-tool-demo',
  imports: [
    Bubble,
    BubbleContent,
    Button,
    CodeBlock,
    CodeBlockContent,
    LucideTerminal,
    Message,
    MessageContent,
    Trace,
    TraceCollapsible,
    TraceCollapsiblePanel,
    TraceCollapsibleTrigger,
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
          @let tools = toolsOf(message);
          @let text = textOf(message);
          <div t0Message>
            <div t0MessageContent class="gap-4">
              @if (tools.length > 0) {
                <div t0Trace>
                  @for (part of tools; track part.toolCallId) {
                    @if (part.state === 'output-available' || part.state === 'output-error') {
                      @let failed = part.state === 'output-error';
                      <!-- In the first transcript the failed call is open. A call that finishes during a replay stays closed. -->
                      <div t0TraceCollapsible [defaultOpen]="!busy() && failed">
                        <button t0TraceCollapsibleTrigger>
                          <span t0TraceLine [status]="failed ? 'error' : undefined">
                            <span t0TraceIcon><svg lucideTerminal /></span>
                            <span t0TraceTitle>{{ failed ? 'Failed to run' : 'Ran' }} {{ part.input?.command }}</span>
                          </span>
                        </button>
                        <div t0TraceCollapsiblePanel>
                          <div t0CodeBlock size="sm">
                            <pre t0CodeBlockContent wrap class="max-h-64" [code]="part.state === 'output-error' ? part.errorText : part.output.stdout"></pre>
                          </div>
                        </div>
                      </div>
                    } @else {
                      <span t0TraceLine [status]="streaming ? 'running' : 'error'">
                        <span t0TraceIcon><svg lucideTerminal /></span>
                        <span t0TraceTitle>{{ streaming ? 'Running' : 'Failed to run' }} {{ part.input?.command }}</span>
                      </span>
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
export class AiElementsToolDemo {
  protected readonly chat = new Chat<ChatMessage>({ messages: transcript, transport });

  protected busy(): boolean {
    return this.chat.status === 'submitted' || this.chat.status === 'streaming';
  }

  protected textOf(message: ChatMessage): string {
    return message.parts.reduce((text, part) => (part.type === 'text' ? text + part.text : text), '');
  }

  protected toolsOf(message: ChatMessage): ToolPart[] {
    return message.parts.filter((part) => part.type === 'tool-runCommand');
  }

  protected replay(): void {
    this.chat.messages = [];
    void this.chat.sendMessage(question);
  }
}
