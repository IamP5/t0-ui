import { Component, OnInit, computed, input, signal } from '@angular/core';
import { Chat } from '@ai-sdk/angular';
import { LucideTerminal } from '@lucide/angular';
import { createChat } from '@shadcn/helpers/ai-sdk';
import type { UIMessage } from 'ai';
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
  {
    terminal: { output: string };
  },
  {
    runCommand: {
      input: { command: string };
      output: { exitCode: number };
    };
  }
>;

type ToolPart = Extract<ChatMessage['parts'][number], { type: 'tool-runCommand' }>;

const COMMANDS = [
  {
    id: 'lint',
    command: 'pnpm lint',
    output: ['> acme-chat@0.1.0 lint', '> eslint .'],
  },
  {
    id: 'test',
    command: 'pnpm test',
    output: [
      '> acme-chat@0.1.0 test',
      '> vitest run',
      '',
      ' ✓ lib/ai.test.ts (6 tests) 41ms',
      ' ✓ components/chat.test.tsx (9 tests) 212ms',
      '',
      ' Test Files  2 passed (2)',
      '      Tests  15 passed (15)',
    ],
  },
  {
    id: 'build',
    command: 'pnpm build',
    output: [
      '> acme-chat@0.1.0 build',
      '> next build',
      '',
      '   ▲ Next.js 16.3.0',
      '   Creating an optimized production build ...',
      ' ✓ Compiled successfully in 4.2s',
      ' ✓ Generating static pages (12/12)',
      '',
      'Route (app)                Size  First Load JS',
      '┌ ○ /                     1.9 kB       112 kB',
      '└ ƒ /api/chat              141 B       102 kB',
    ],
  },
];

const script = createChat<ChatMessage>()
  .user('Run the checks, then build the app.')
  .assistant(({ writer }) => {
    for (const { id, command, output } of COMMANDS) {
      const tool = writer.tool('runCommand', {
        toolCallId: id,
        input: { command },
      });

      // The tool streams its output as a data part with the tool call's id.
      output.forEach((_, index) => {
        writer
          .data({
            type: 'data-terminal',
            id,
            data: { output: output.slice(0, index + 1).join('\n') },
          })
          .sleep(200);
      });

      tool.output({ exitCode: 0 });
    }

    writer.text('Lint and tests pass, and the build compiled both routes.');
  });

const transcript = script.get();
const [question] = script.get(1);
const transport = script.transport({ delayMs: 20 });

function getOutput(message: ChatMessage, toolCallId: string): string {
  for (const part of message.parts) {
    if (part.type === 'data-terminal' && part.id === toolCallId) {
      return part.data.output;
    }
  }

  return '';
}

@Component({
  selector: 'docs-terminal-command-row',
  imports: [
    CodeBlock,
    CodeBlockContent,
    LucideTerminal,
    TraceCollapsible,
    TraceCollapsiblePanel,
    TraceCollapsibleTrigger,
    TraceIcon,
    TraceLine,
    TraceTitle,
  ],
  host: { class: 'contents' },
  template: `
    <div t0TraceCollapsible [open]="open() ?? (running() && output().length > 0)" (openChange)="open.set($event)">
      <button t0TraceCollapsibleTrigger>
        <span t0TraceLine [status]="running() ? 'running' : failed() ? 'error' : undefined">
          <span t0TraceIcon><svg lucideTerminal /></span>
          <span t0TraceTitle>{{ title() }}</span>
        </span>
      </button>
      <div t0TraceCollapsiblePanel>
        <div t0CodeBlock size="sm">
          <pre t0CodeBlockContent wrap class="max-h-64" [code]="content()"></pre>
        </div>
      </div>
    </div>
  `,
})
class CommandRow implements OnInit {
  readonly part = input.required<ToolPart>();
  readonly output = input.required<string>();
  readonly streaming = input(false);
  /** Read once, when the row is created. */
  readonly defaultOpen = input<boolean>();

  /** Whether the person opened or closed the line. Unset until they do. */
  protected readonly open = signal<boolean | undefined>(undefined);

  protected readonly running = computed(() => {
    const state = this.part().state;
    return this.streaming() && (state === 'input-streaming' || state === 'input-available');
  });

  protected readonly failed = computed(() => {
    const part = this.part();
    return !this.running() && (part.state !== 'output-available' || part.output.exitCode !== 0);
  });

  protected readonly title = computed(() => {
    const part = this.part();
    const command = part.input?.command;

    if (part.state === 'output-available') {
      return part.output.exitCode === 0
        ? 'Ran ' + command
        : command + ' exited with code ' + part.output.exitCode;
    }

    return this.running() ? 'Running ' + command : 'Failed to run ' + command;
  });

  protected readonly content = computed(() => {
    const part = this.part();
    return part.state === 'output-error' ? part.errorText : this.output();
  });

  ngOnInit(): void {
    this.open.set(this.defaultOpen());
  }
}

@Component({
  selector: 'docs-ai-elements-terminal-demo',
  imports: [Bubble, BubbleContent, Button, CommandRow, Message, MessageContent, Trace],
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
                    <docs-terminal-command-row
                      [part]="part"
                      [output]="outputOf(message, part.toolCallId)"
                      [streaming]="streaming"
                      [defaultOpen]="busy() ? undefined : $last"
                    />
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
export class AiElementsTerminalDemo {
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

  protected outputOf(message: ChatMessage, toolCallId: string): string {
    return getOutput(message, toolCallId);
  }

  protected replay(): void {
    this.chat.messages = [];
    void this.chat.sendMessage(question);
  }
}
