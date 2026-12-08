import { Component, DestroyRef, inject, signal } from '@angular/core';
import { LucideTerminal } from '@lucide/angular';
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

type Phase = 'idle' | 'running' | 'done';

interface ToolCall {
  readonly command: string;
  readonly output: string;
  readonly failed: boolean;
}

interface ToolState {
  readonly call: ToolCall;
  readonly finished: boolean;
}

const QUESTION = 'Which package managers are installed?';
const CALLS: readonly ToolCall[] = [
  { command: 'node --version', output: 'v24.18.0', failed: false },
  { command: 'npm --version', output: '11.6.2', failed: false },
  { command: 'pnpm --version', output: 'command not found: pnpm', failed: true },
];
const ANSWER = 'Node 24 and npm 11 are installed. pnpm is not.';
const START_MS = 20;
const TOOL_MS = 900;
const ANSWER_WORD_MS = 20;

@Component({
  selector: 'docs-trace-tool-calls-demo',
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
      @if (phase() !== 'idle') {
        <div t0Message align="end">
          <div t0MessageContent>
            <div t0Bubble align="end" variant="muted">
              <div t0BubbleContent>{{ question }}</div>
            </div>
          </div>
        </div>
        <div t0Message>
          <div t0MessageContent class="gap-4">
            @if (tools().length > 0) {
              <div t0Trace>
                @for (tool of tools(); track tool.call.command) {
                  @if (tool.finished) {
                    <div t0TraceCollapsible>
                      <button t0TraceCollapsibleTrigger>
                        <span t0TraceLine [status]="tool.call.failed ? 'error' : undefined">
                          <span t0TraceIcon><svg lucideTerminal /></span>
                          <span t0TraceTitle>{{ tool.call.failed ? 'Failed to run' : 'Ran' }} {{ tool.call.command }}</span>
                        </span>
                      </button>
                      <div t0TraceCollapsiblePanel>
                        <div t0CodeBlock size="sm">
                          <pre t0CodeBlockContent wrap class="max-h-64" [code]="tool.call.output"></pre>
                        </div>
                      </div>
                    </div>
                  } @else {
                    <span t0TraceLine status="running">
                      <span t0TraceIcon><svg lucideTerminal /></span>
                      <span t0TraceTitle>Running {{ tool.call.command }}</span>
                    </span>
                  }
                }
              </div>
            }
            @if (answer() !== '') {
              <p>{{ answer() }}</p>
            }
          </div>
        </div>
      }
      @if (phase() !== 'running') {
        <button t0Button variant="outline" size="sm" class="mt-auto self-start" (action)="phase() === 'idle' ? send() : reset()">
          {{ phase() === 'idle' ? 'Send message' : 'Reset' }}
        </button>
      }
    </div>
  `,
})
export class TraceToolCallsDemo {
  protected readonly question = QUESTION;
  protected readonly phase = signal<Phase>('idle');
  protected readonly tools = signal<readonly ToolState[]>([]);
  protected readonly answer = signal('');

  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  protected send(): void {
    this.phase.set('running');
    const words = ANSWER.split(' ');
    const steps: (readonly [number, () => void])[] = [
      ...CALLS.flatMap((call) => [
        [START_MS, () => this.tools.update((tools) => [...tools, { call, finished: false }])] as const,
        [TOOL_MS, () => this.tools.update((tools) => tools.map((tool) => (tool.call === call ? { call, finished: true } : tool)))] as const,
      ]),
      ...words.map((_, index) => [ANSWER_WORD_MS, () => this.answer.set(words.slice(0, index + 1).join(' '))] as const),
      [0, () => this.phase.set('done')],
    ];
    this.play(steps, 0);
  }

  protected reset(): void {
    clearTimeout(this.timer);
    this.phase.set('idle');
    this.tools.set([]);
    this.answer.set('');
  }

  private play(steps: readonly (readonly [number, () => void])[], index: number): void {
    const step = steps[index];
    if (!step) return;
    this.timer = setTimeout(() => {
      step[1]();
      this.play(steps, index + 1);
    }, step[0]);
  }
}
