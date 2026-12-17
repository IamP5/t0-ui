import { Component, computed, input } from '@angular/core';
import { Chat } from '@ai-sdk/angular';
import { LucideFileCode, LucideLayers, LucideTerminal } from '@lucide/angular';
import { createChat } from '@shadcn/helpers/ai-sdk';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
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

const STACK = [
  "TypeError: Cannot read properties of undefined (reading 'email')",
  '    at seedUsers (prisma/seed.ts:27:34)',
  '    at main (prisma/seed.ts:51:9)',
  '    at Module._compile (node:internal/modules/cjs/loader:1554:14)',
  '    at Object.transformer (node_modules/tsx/dist/register.cjs:3:1104)',
  '    at Module.load (node:internal/modules/cjs/loader:1289:32)',
  '    at process.processTicksAndRejections (node:internal/process/task_queues:105:5)',
].join('\n');

const script = createChat<ChatMessage>()
  .user('Reset the database and seed it.')
  .assistant(({ writer }) => {
    writer
      .tool('runCommand', {
        input: { command: 'pnpm prisma migrate reset --skip-seed' },
      })
      .sleep(900)
      .output({
        stdout: [
          'Database reset successful',
          '',
          'The following migrations have been applied:',
          '',
          'migrations/',
          '  └─ 20260912_init/',
          '  └─ 20260920_add_profiles/',
        ].join('\n'),
      });
    writer.tool('runCommand', { input: { command: 'pnpm prisma db seed' } }).sleep(1200).error(STACK);
    writer.text(
      'The migrations ran, but the seed failed in seedUsers. One fixture has no profile, so profile.email is undefined.',
    );
  });

const transcript = script.get();
const [question] = script.get(1);
const transport = script.transport({ delayMs: 20 });

function parseFrame(line: string) {
  const match = line.match(/^at (.+) \((.+):(\d+):(\d+)\)$/);

  return {
    line,
    name: match?.[1],
    file: match?.[2],
    lineNumber: match?.[3],
    internal: line.includes('node_modules') || line.includes('node:'),
  };
}

@Component({
  selector: 'docs-stack-trace',
  imports: [
    ButtonPrimitive,
    LucideFileCode,
    LucideLayers,
    LucideTerminal,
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
    <div t0TraceCollapsible defaultOpen>
      <button t0TraceCollapsibleTrigger>
        <span t0TraceLine status="error">
          <span t0TraceIcon><svg lucideTerminal /></span>
          <span t0TraceTitle>Failed: {{ parsed().error }}</span>
        </span>
      </button>
      <div t0TraceCollapsiblePanel [class]="'flex flex-col gap-2'">
        <p class="font-mono text-xs text-destructive">{{ parsed().error }}</p>
        <div t0Trace>
          @for (frame of parsed().appFrames; track frame.line) {
            <a uiButton [href]="'#' + frame.file + ':' + frame.lineNumber">
              <span t0TraceLine>
                <span t0TraceIcon><svg lucideFileCode /></span>
                <span t0TraceTitle>{{ frame.name }} in {{ frame.file }}:{{ frame.lineNumber }}</span>
              </span>
            </a>
          }
          <div t0TraceCollapsible>
            <button t0TraceCollapsibleTrigger>
              <span t0TraceLine>
                <span t0TraceIcon><svg lucideLayers /></span>
                <span t0TraceTitle>{{ parsed().internalFrames.length }} framework frames</span>
              </span>
            </button>
            <div t0TraceCollapsiblePanel>
              <ol class="flex flex-col gap-1 overflow-x-auto rounded-md bg-muted p-3 font-mono text-xs">
                @for (frame of parsed().internalFrames; track frame.line) {
                  <li class="whitespace-nowrap">{{ frame.line }}</li>
                }
              </ol>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
class StackTrace {
  readonly stack = input.required<string>();

  protected readonly parsed = computed(() => {
    const [error, ...lines] = this.stack()
      .split('\n')
      .map((line) => line.trim());
    const frames = lines.map(parseFrame);

    return {
      error,
      appFrames: frames.filter((frame) => !frame.internal),
      internalFrames: frames.filter((frame) => frame.internal),
    };
  });
}

@Component({
  selector: 'docs-ai-elements-stack-trace-demo',
  imports: [
    Bubble,
    BubbleContent,
    Button,
    CodeBlock,
    CodeBlockContent,
    LucideTerminal,
    Message,
    MessageContent,
    StackTrace,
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
                    @let command = part.input?.command;
                    @if (part.state === 'output-error') {
                      <docs-stack-trace [stack]="part.errorText" />
                    } @else if (part.state === 'output-available') {
                      <div t0TraceCollapsible>
                        <button t0TraceCollapsibleTrigger>
                          <span t0TraceLine>
                            <span t0TraceIcon><svg lucideTerminal /></span>
                            <span t0TraceTitle>Ran {{ command }}</span>
                          </span>
                        </button>
                        <div t0TraceCollapsiblePanel>
                          <div t0CodeBlock size="sm">
                            <pre t0CodeBlockContent wrap class="max-h-64" [code]="part.output.stdout"></pre>
                          </div>
                        </div>
                      </div>
                    } @else {
                      <span t0TraceLine [status]="streaming ? 'running' : 'error'">
                        <span t0TraceIcon><svg lucideTerminal /></span>
                        <span t0TraceTitle>{{ streaming ? 'Running' : 'Failed to run' }} {{ command }}</span>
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
export class AiElementsStackTraceDemo {
  protected readonly chat = new Chat<ChatMessage>({ messages: transcript, transport });

  protected busy(): boolean {
    return this.chat.status === 'submitted' || this.chat.status === 'streaming';
  }

  protected textOf(message: ChatMessage): string {
    return message.parts.reduce((text, part) => (part.type === 'text' ? text + part.text : text), '');
  }

  protected toolsOf(message: ChatMessage): ToolPart[] {
    return message.parts.filter((part): part is ToolPart => part.type === 'tool-runCommand');
  }

  protected replay(): void {
    this.chat.messages = [];
    void this.chat.sendMessage(question);
  }
}
