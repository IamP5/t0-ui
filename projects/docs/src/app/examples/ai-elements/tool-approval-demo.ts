import { Component, input, signal } from '@angular/core';
import { Chat } from '@ai-sdk/angular';
import { LucideCircleCheck, LucideLoaderCircle, LucideTerminal } from '@lucide/angular';
import { createChat } from '@shadcn/helpers/ai-sdk';
import { lastAssistantMessageIsCompleteWithApprovalResponses, type UIDataTypes, type UIMessage } from 'ai';
import { Bubble, BubbleContent } from '@/components/ui/bubble/bubble';
import { Button } from '@/components/ui/button/button';
import { Item, ItemActions, ItemContent, ItemDescription, ItemMedia, ItemTitle } from '@/components/ui/item/item';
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

const script = createChat<ChatMessage>()
  .user('Clean up the build folder.')
  .sleep(600)
  .assistant(({ writer }) => {
    writer.reasoning('The build output lives in dist. Deleting it cannot be undone, so I should ask before I run the command.');
    writer.sleep(400);
    writer.tool('runCommand', {
      input: { command: 'rm -rf dist' },
      needsApproval: true,
      output: { stdout: '' },
    });
  })
  .assistant(({ writer, toolCall }) => {
    writer.sleep(600);
    writer.text(toolCall?.approved ? 'Removed the dist folder.' : 'Okay, I left the dist folder in place.');
  });

const initialMessages = script.get(0);
const transport = script.transport({ delayMs: 20 });

@Component({
  selector: 'docs-ai-elements-tool-approval-reasoning',
  imports: [LucideCircleCheck, LucideLoaderCircle, TraceCollapsible, TraceCollapsiblePanel, TraceCollapsibleTrigger, TraceIcon, TraceLine, TraceTitle],
  host: { class: 'contents' },
  template: `
    <!-- The person's choice wins. Until they make one, the line is open while the model thinks. -->
    <div t0TraceCollapsible [open]="open() ?? running()" (openChange)="open.set($event)">
      <button t0TraceCollapsibleTrigger>
        <span t0TraceLine [status]="running() ? 'running' : undefined">
          <span t0TraceIcon>
            @if (running()) {
              <svg lucideLoaderCircle class="animate-spin" />
            } @else {
              <svg lucideCircleCheck />
            }
          </span>
          <span t0TraceTitle>{{ running() ? 'Thinking' : 'Thought' }}</span>
        </span>
      </button>
      <div t0TraceCollapsiblePanel class="whitespace-pre-wrap">{{ text() }}</div>
    </div>
  `,
})
class ReasoningLine {
  readonly text = input.required<string>();
  readonly running = input(false);
  protected readonly open = signal<boolean | undefined>(undefined);
}

@Component({
  selector: 'docs-ai-elements-tool-approval-demo',
  imports: [
    Bubble,
    BubbleContent,
    Button,
    Item,
    ItemActions,
    ItemContent,
    ItemDescription,
    ItemMedia,
    ItemTitle,
    LucideTerminal,
    Message,
    MessageContent,
    ReasoningLine,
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
          <div t0Message>
            <div t0MessageContent class="gap-4">
              @for (part of message.parts; track $index) {
                @if (part.type === 'text') {
                  <p>{{ part.text }}</p>
                } @else if (part.type === 'reasoning') {
                  <div t0Trace>
                    <docs-ai-elements-tool-approval-reasoning [text]="part.text" [running]="part.state === 'streaming'" />
                  </div>
                } @else if (part.type === 'tool-runCommand') {
                  @if (part.state === 'approval-requested') {
                    <!-- A pending approval is a prompt, not activity, so it sits outside Trace. -->
                    <div t0Item variant="outline" size="sm">
                      <div t0ItemMedia variant="icon"><svg lucideTerminal /></div>
                      <div t0ItemContent>
                        <div t0ItemTitle>Run {{ part.input.command }}?</div>
                        <p t0ItemDescription>The command runs in this project.</p>
                      </div>
                      <div t0ItemActions>
                        <button t0Button size="sm" variant="outline" (action)="answer(part.approval.id, false)">Deny</button>
                        <button t0Button size="sm" (action)="answer(part.approval.id, true)">Approve</button>
                      </div>
                    </div>
                  } @else {
                    @let denied = part.state === 'output-denied' || (part.state === 'approval-responded' && !part.approval.approved);
                    <div t0Trace>
                      <span t0TraceLine [status]="!denied && part.state !== 'output-available' ? 'running' : undefined">
                        <span t0TraceIcon><svg lucideTerminal /></span>
                        <span t0TraceTitle>
                          {{ denied ? 'Denied' : part.state === 'output-available' ? 'Ran' : 'Running' }} {{ part.input?.command }}
                        </span>
                      </span>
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
export class AiElementsToolApprovalDemo {
  protected readonly chat = new Chat<ChatMessage>({
    messages: initialMessages,
    transport,
    sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses,
  });

  protected busy(): boolean {
    return this.chat.status === 'submitted' || this.chat.status === 'streaming';
  }

  protected next(): ChatMessage | null {
    return script.next(this.chat.messages);
  }

  protected textOf(message: ChatMessage): string {
    return message.parts.reduce((text, part) => (part.type === 'text' ? text + part.text : text), '');
  }

  protected answer(id: string, approved: boolean): void {
    void this.chat.addToolApprovalResponse({ id, approved });
  }

  protected send(message: ChatMessage): void {
    void this.chat.sendMessage(message);
  }

  protected reset(): void {
    this.chat.messages = initialMessages;
  }
}
