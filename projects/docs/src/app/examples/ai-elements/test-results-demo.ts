import { Component, input } from '@angular/core';
import { Chat } from '@ai-sdk/angular';
import { LucideCheck, LucideCircleDashed, LucideFileCode, LucideFlaskConical, LucideX } from '@lucide/angular';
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

type Test = {
  name: string;
  status: 'passed' | 'failed' | 'skipped';
  error?: string;
};

type ChatMessage = UIMessage<
  unknown,
  UIDataTypes,
  {
    runTests: {
      input: { command: string };
      output: { suites: { name: string; tests: Test[] }[] };
    };
  }
>;

type ToolPart = Extract<ChatMessage['parts'][number], { type: 'tool-runTests' }>;

const script = createChat<ChatMessage>()
  .user('Run the checkout tests.')
  .assistant(({ writer }) => {
    writer
      .tool('runTests', { input: { command: 'pnpm test checkout' } })
      .sleep(1500)
      .output({
        suites: [
          {
            name: 'cart.test.ts',
            tests: [
              { name: 'adds an item', status: 'passed' },
              { name: 'removes an item', status: 'passed' },
              { name: 'applies a discount code', status: 'passed' },
            ],
          },
          {
            name: 'payment.test.ts',
            tests: [
              { name: 'charges the saved card', status: 'passed' },
              {
                name: 'retries a declined card',
                status: 'failed',
                error: `Expected 2 charge attempts, received 1

  at Object.<anonymous> (src/payment.test.ts:58:22)`,
              },
            ],
          },
        ],
      });
    writer.text(
      'One test failed. The payment client does not retry a declined card, so the second charge attempt never happens.',
    );
  });

const transcript = script.get();
const [question] = script.get(1);
const transport = script.transport({ delayMs: 20 });

function countTests(tests: Test[]) {
  return {
    total: tests.length,
    failed: tests.filter((test) => test.status === 'failed').length,
    skipped: tests.filter((test) => test.status === 'skipped').length,
  };
}

function formatCounts({ total, failed, skipped }: ReturnType<typeof countTests>): string {
  return [total + ' tests', failed > 0 && failed + ' failed', skipped > 0 && skipped + ' skipped']
    .filter(Boolean)
    .join(', ');
}

@Component({
  selector: 'docs-test-row',
  imports: [
    CodeBlock,
    CodeBlockContent,
    LucideCheck,
    LucideCircleDashed,
    LucideX,
    TraceCollapsible,
    TraceCollapsiblePanel,
    TraceCollapsibleTrigger,
    TraceIcon,
    TraceLine,
    TraceTitle,
  ],
  host: { class: 'contents' },
  template: `
    @if (test().status === 'failed') {
      <div t0TraceCollapsible defaultOpen>
        <button t0TraceCollapsibleTrigger>
          <span t0TraceLine status="error">
            <span t0TraceIcon><svg lucideX /></span>
            <span t0TraceTitle>{{ test().name }}</span>
          </span>
        </button>
        <div t0TraceCollapsiblePanel>
          <div t0CodeBlock size="sm">
            <pre t0CodeBlockContent wrap class="max-h-64" [code]="test().error"></pre>
          </div>
        </div>
      </div>
    } @else {
      <span t0TraceLine>
        <span t0TraceIcon>
          @if (test().status === 'skipped') {
            <svg lucideCircleDashed />
          } @else {
            <svg lucideCheck />
          }
        </span>
        <span t0TraceTitle>{{ test().status === 'skipped' ? 'Skipped ' + test().name : test().name }}</span>
      </span>
    }
  `,
})
class TestRow {
  readonly test = input.required<Test>();
}

@Component({
  selector: 'docs-test-results-row',
  imports: [
    LucideFileCode,
    LucideFlaskConical,
    TestRow,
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
    @let command = part().input?.command;
    @let output = outputOf(part());
    @if (output === undefined) {
      @let running = streaming() && part().state !== 'output-error';
      <span t0TraceLine [status]="running ? 'running' : 'error'">
        <span t0TraceIcon><svg lucideFlaskConical /></span>
        <span t0TraceTitle>{{ running ? 'Running' : 'Failed to run' }} {{ command }}</span>
      </span>
    } @else {
      @let summary = count(allTests(output.suites));
      <div t0TraceCollapsible [defaultOpen]="summary.failed > 0">
        <button t0TraceCollapsibleTrigger>
          <span t0TraceLine [status]="summary.failed > 0 ? 'error' : undefined">
            <span t0TraceIcon><svg lucideFlaskConical /></span>
            <span t0TraceTitle>Ran {{ format(summary) }}</span>
          </span>
        </button>
        <div t0TraceCollapsiblePanel keepMounted>
          <div t0Trace>
            @for (suite of output.suites; track suite.name) {
              @let counts = count(suite.tests);
              <div t0TraceCollapsible [defaultOpen]="counts.failed > 0">
                <button t0TraceCollapsibleTrigger>
                  <span t0TraceLine [status]="counts.failed > 0 ? 'error' : undefined">
                    <span t0TraceIcon><svg lucideFileCode /></span>
                    <span t0TraceTitle>{{ suite.name }}, {{ format(counts) }}</span>
                  </span>
                </button>
                <div t0TraceCollapsiblePanel keepMounted>
                  <div t0Trace>
                    @for (test of suite.tests; track test.name) {
                      <docs-test-row [test]="test" />
                    }
                  </div>
                </div>
              </div>
            }
          </div>
        </div>
      </div>
    }
  `,
})
class TestResultsRow {
  readonly part = input.required<ToolPart>();
  readonly streaming = input(false);

  protected readonly count = countTests;
  protected readonly format = formatCounts;

  protected outputOf(part: ToolPart) {
    return part.state === 'output-available' ? part.output : undefined;
  }

  protected allTests(suites: { tests: Test[] }[]): Test[] {
    return suites.flatMap((suite) => suite.tests);
  }
}

@Component({
  selector: 'docs-ai-elements-test-results-demo',
  imports: [Bubble, BubbleContent, Button, Message, MessageContent, TestResultsRow, Trace],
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
                    <docs-test-results-row [part]="part" [streaming]="streaming" />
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
export class AiElementsTestResultsDemo {
  protected readonly chat = new Chat<ChatMessage>({ messages: transcript, transport });

  protected busy(): boolean {
    return this.chat.status === 'submitted' || this.chat.status === 'streaming';
  }

  protected textOf(message: ChatMessage): string {
    return message.parts.reduce((text, part) => (part.type === 'text' ? text + part.text : text), '');
  }

  protected toolsOf(message: ChatMessage): ToolPart[] {
    return message.parts.filter((part): part is ToolPart => part.type === 'tool-runTests');
  }

  protected replay(): void {
    this.chat.messages = [];
    void this.chat.sendMessage(question);
  }
}
