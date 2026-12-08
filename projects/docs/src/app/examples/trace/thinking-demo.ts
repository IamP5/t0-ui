import { Component, DestroyRef, computed, inject, signal } from '@angular/core';
import { LucideBrain } from '@lucide/angular';
import { Bubble, BubbleContent } from '@/components/ui/bubble/bubble';
import { Button } from '@/components/ui/button/button';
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

type Phase = 'idle' | 'reasoning' | 'answering' | 'done';

const QUESTION = 'Why is the checkout deploy so slow?';
const REASONING =
  'The build log shows install and compile finish in under a minute. Image optimization takes almost four, and it reruns on every deploy because the cache key includes the commit hash.';
const ANSWER =
  'Image optimization is the bottleneck. Key its cache on the lockfile and the image directory instead of the commit hash.';
const REASONING_WORD_MS = 60;
const PAUSE_MS = 400;
const ANSWER_WORD_MS = 20;

@Component({
  selector: 'docs-trace-thinking-demo',
  imports: [
    Bubble,
    BubbleContent,
    Button,
    LucideBrain,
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
            <div t0Trace>
              @if (reasoning() === '') {
                <span t0TraceLine status="running">
                  <span t0TraceIcon><svg lucideBrain /></span>
                  <span t0TraceTitle>Thinking</span>
                </span>
              } @else {
                <div t0TraceCollapsible [open]="open() ?? running()" (openChange)="open.set($event)">
                  <button t0TraceCollapsibleTrigger>
                    <span t0TraceLine [status]="running() ? 'running' : undefined">
                      <span t0TraceIcon><svg lucideBrain /></span>
                      <span t0TraceTitle>{{ running() ? 'Thinking' : 'Thought' }}</span>
                    </span>
                  </button>
                  <div t0TraceCollapsiblePanel class="whitespace-pre-wrap">{{ reasoning() }}</div>
                </div>
              }
            </div>
            @if (answer() !== '') {
              <p>{{ answer() }}</p>
            }
          </div>
        </div>
      }
      @if (phase() === 'idle' || phase() === 'done') {
        <button t0Button variant="outline" size="sm" class="mt-auto self-start" (action)="phase() === 'idle' ? send() : reset()">
          {{ phase() === 'idle' ? 'Send message' : 'Reset' }}
        </button>
      }
    </div>
  `,
})
export class TraceThinkingDemo {
  protected readonly question = QUESTION;
  protected readonly phase = signal<Phase>('idle');
  protected readonly reasoning = signal('');
  protected readonly answer = signal('');
  // Undefined until the reader clicks: the row then follows `running`, so it opens while it streams and closes after.
  protected readonly open = signal<boolean | undefined>(undefined);
  protected readonly running = computed(() => this.phase() === 'reasoning');

  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  protected send(): void {
    this.phase.set('reasoning');
    const steps: (readonly [number, () => void])[] = [
      ...stream(REASONING, REASONING_WORD_MS, (text) => this.reasoning.set(text)),
      [PAUSE_MS, () => this.phase.set('answering')],
      ...stream(ANSWER, ANSWER_WORD_MS, (text) => this.answer.set(text)),
      [0, () => this.phase.set('done')],
    ];
    this.play(steps, 0);
  }

  protected reset(): void {
    clearTimeout(this.timer);
    this.phase.set('idle');
    this.reasoning.set('');
    this.answer.set('');
    this.open.set(undefined);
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

// One step per word, each writing the text so far.
function stream(text: string, ms: number, write: (text: string) => void): (readonly [number, () => void])[] {
  const words = text.split(' ');
  return words.map((_, index) => [ms, () => write(words.slice(0, index + 1).join(' '))] as const);
}
