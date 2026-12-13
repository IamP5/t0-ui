import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, input, signal } from '@angular/core';
import { Chat } from '@ai-sdk/angular';
import { createChat } from '@shadcn/helpers/ai-sdk';
import type { UIDataTypes, UIMessage } from 'ai';
import {
  LucideArrowUpRight,
  LucideCircleCheck,
  LucideCircleExclamationPoint,
  LucideGlobe,
  LucideLoaderCircle,
} from '@lucide/angular';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { Badge } from '@/components/ui/badge/badge';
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
    searchWeb: {
      input: { query: string };
      output: { results: { title: string; url: string }[] };
    };
    readBuildLog: {
      input: { deployment: string };
      output: { log: string };
    };
    searchCode: {
      input: { query: string };
      output: { files: string[] };
    };
  }
>;

type StepPart = Extract<
  ChatMessage['parts'][number],
  { type: 'tool-searchWeb' | 'tool-readBuildLog' | 'tool-searchCode' }
>;

type Status = 'running' | 'error' | undefined;

const script = createChat<ChatMessage>()
  .user('Why is the checkout deploy so slow?')
  .assistant(({ writer }) => {
    writer
      .tool('readBuildLog', { input: { deployment: 'dpl_8Kx2' } })
      .sleep(900)
      .output({
        log: 'install    41s\ncompile    38s\nimages   3m 52s',
      });
    writer
      .tool('searchWeb', { input: { query: 'next.js image cache key' } })
      .sleep(900)
      .output({
        results: [
          {
            title: 'Image component | nextjs.org',
            url: 'https://nextjs.org/docs/app/api-reference/components/image',
          },
          {
            title: 'Build cache | vercel.com',
            url: 'https://vercel.com/docs/deployments/troubleshoot-a-build',
          },
        ],
      });
    writer
      .tool('searchCode', { input: { query: 'cacheKey' } })
      .sleep(900)
      .output({ files: ['next.config.ts', 'scripts/optimize-images.ts'] });
    writer.text(
      'Image optimization takes almost four minutes because its cache key includes the commit hash. Key it on the image directory instead.',
    );
  });

const transcript = script.get();
const [question] = script.get(1);
const transport = script.transport({ delayMs: 20 });

function isStep(part: ChatMessage['parts'][number]): part is StepPart {
  return part.type === 'tool-searchWeb' || part.type === 'tool-readBuildLog' || part.type === 'tool-searchCode';
}

/** One tool part as a step: a plain line while it runs, a line that opens to its output once it has one. */
@Component({
  selector: 'docs-ai-elements-chain-of-thought-step',
  imports: [
    Badge,
    ButtonPrimitive,
    CodeBlock,
    CodeBlockContent,
    LucideArrowUpRight,
    LucideCircleCheck,
    LucideCircleExclamationPoint,
    LucideGlobe,
    LucideLoaderCircle,
    NgTemplateOutlet,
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
    <ng-template #line>
      <span t0TraceLine [status]="status()">
        <span t0TraceIcon>
          @if (status() === 'running') {
            <svg lucideLoaderCircle class="animate-spin" />
          } @else if (status() === 'error') {
            <svg lucideCircleExclamationPoint />
          } @else {
            <svg lucideCircleCheck />
          }
        </span>
        <span t0TraceTitle>{{ title() }}</span>
      </span>
    </ng-template>

    @if (hasContent()) {
      <div t0TraceCollapsible [defaultOpen]="part().type === 'tool-readBuildLog'">
        <button t0TraceCollapsibleTrigger><ng-container [ngTemplateOutlet]="line" /></button>
        <div t0TraceCollapsiblePanel>
          @if (error() !== undefined) {
            <div t0CodeBlock size="sm" variant="destructive">
              <pre t0CodeBlockContent wrap class="max-h-64" [code]="error()"></pre>
            </div>
          } @else if (results(); as results) {
            <div t0Trace>
              @for (result of results; track result.url) {
                <a uiButton [href]="result.url" target="_blank" rel="noreferrer">
                  <span t0TraceLine>
                    <span t0TraceIcon><svg lucideGlobe /></span>
                    <span t0TraceTitle>{{ result.title }}<span class="sr-only"> (opens in a new tab)</span></span>
                    <span t0TraceIcon><svg lucideArrowUpRight /></span>
                  </span>
                </a>
              }
            </div>
          } @else if (log(); as log) {
            <div t0CodeBlock size="sm">
              <pre t0CodeBlockContent wrap class="max-h-64" [code]="log"></pre>
            </div>
          } @else if (files(); as files) {
            <div class="flex flex-wrap gap-1.5">
              @for (file of files; track file) {
                <span t0Badge variant="secondary" class="font-mono">{{ file }}</span>
              }
            </div>
          }
        </div>
      </div>
    } @else {
      <ng-container [ngTemplateOutlet]="line" />
    }
  `,
})
class ChainOfThoughtStep {
  readonly part = input.required<StepPart>();
  readonly streaming = input(false);

  protected readonly status = computed<Status>(() => {
    const part = this.part();
    if (part.state === 'output-available') return undefined;
    return part.state === 'output-error' || !this.streaming() ? 'error' : 'running';
  });

  protected readonly title = computed(() => {
    const part = this.part();
    const status = this.status();
    const verb = (running: string, done: string, failed: string) =>
      status === 'running' ? running : status === 'error' ? failed : done;
    if (part.type === 'tool-searchWeb') {
      return verb('Searching', 'Searched', 'Failed to search') + ' the web for ' + (part.input?.query ?? '');
    }
    if (part.type === 'tool-readBuildLog') {
      return verb('Reading', 'Read', 'Failed to read') + ' the build log for ' + (part.input?.deployment ?? '');
    }
    return verb('Searching', 'Searched', 'Failed to search') + ' the code for ' + (part.input?.query ?? '');
  });

  protected readonly error = computed(() => {
    const part = this.part();
    return part.state === 'output-error' ? part.errorText : undefined;
  });

  protected readonly results = computed(() => {
    const part = this.part();
    return part.type === 'tool-searchWeb' && part.state === 'output-available' ? part.output.results : undefined;
  });

  protected readonly log = computed(() => {
    const part = this.part();
    return part.type === 'tool-readBuildLog' && part.state === 'output-available' ? part.output.log : undefined;
  });

  protected readonly files = computed(() => {
    const part = this.part();
    return part.type === 'tool-searchCode' && part.state === 'output-available' ? part.output.files : undefined;
  });

  protected readonly hasContent = computed(
    () => this.error() !== undefined || this.results() !== undefined || this.log() !== undefined || this.files() !== undefined,
  );
}

/** The summary line. It opens while the steps run, until the person opens or closes it. */
@Component({
  selector: 'docs-ai-elements-chain-of-thought-summary',
  imports: [
    ChainOfThoughtStep,
    LucideCircleCheck,
    LucideCircleExclamationPoint,
    LucideLoaderCircle,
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
    <div t0Trace>
      <div t0TraceCollapsible [open]="open() ?? running()" (openChange)="open.set($event)">
        <button t0TraceCollapsibleTrigger>
          <span t0TraceLine [status]="status()">
            <span t0TraceIcon>
              @if (status() === 'running') {
                <svg lucideLoaderCircle class="animate-spin" />
              } @else if (status() === 'error') {
                <svg lucideCircleExclamationPoint />
              } @else {
                <svg lucideCircleCheck />
              }
            </span>
            <span t0TraceTitle>{{ title() }}</span>
          </span>
        </button>
        <div t0TraceCollapsiblePanel keepMounted>
          <div t0Trace>
            @for (part of steps(); track part.toolCallId) {
              <docs-ai-elements-chain-of-thought-step [part]="part" [streaming]="streaming()" />
            }
          </div>
        </div>
      </div>
    </div>
  `,
})
class ChainOfThought {
  readonly steps = input.required<StepPart[]>();
  readonly streaming = input(false);
  readonly answering = input(false);

  protected readonly open = signal<boolean | undefined>(undefined);
  protected readonly running = computed(() => this.streaming() && !this.answering());
  protected readonly failed = computed(() => this.steps().filter((part) => part.state === 'output-error').length);
  protected readonly status = computed<Status>(() =>
    this.running() ? 'running' : this.failed() > 0 ? 'error' : undefined,
  );
  protected readonly title = computed(() => {
    if (this.running()) return 'Researching';
    const failed = this.failed();
    return 'Researched in ' + this.steps().length + ' steps' + (failed > 0 ? ', ' + failed + ' failed' : '');
  });
}

@Component({
  selector: 'docs-ai-elements-chain-of-thought-demo',
  imports: [Bubble, BubbleContent, Button, ChainOfThought, Message, MessageContent],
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
          @let steps = stepsOf(message);
          @let text = textOf(message);
          <div t0Message>
            <div t0MessageContent class="gap-4">
              @if (steps.length > 0) {
                <docs-ai-elements-chain-of-thought-summary [steps]="steps" [streaming]="streaming" [answering]="text.length > 0" />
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
export class AiElementsChainOfThoughtDemo {
  protected readonly chat = new Chat<ChatMessage>({ messages: transcript, transport });

  protected busy(): boolean {
    return this.chat.status === 'submitted' || this.chat.status === 'streaming';
  }

  protected textOf(message: ChatMessage): string {
    return message.parts.reduce((text, part) => (part.type === 'text' ? text + part.text : text), '');
  }

  protected stepsOf(message: ChatMessage): StepPart[] {
    return message.parts.filter(isStep);
  }

  protected replay(): void {
    this.chat.messages = [];
    void this.chat.sendMessage(question);
  }
}
