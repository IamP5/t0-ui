import { Component, DestroyRef, inject, signal } from '@angular/core';
import {
  LucideArrowUpRight,
  LucideCircleCheck,
  LucideCircleExclamationPoint,
  LucideGlobe,
  LucideLoaderCircle,
} from '@lucide/angular';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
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

interface Command {
  readonly command: string;
  readonly output: string;
  readonly failed: boolean;
  readonly defaultOpen: boolean;
  readonly ms: number;
}

const THINKING_MS = 1600;
const SOURCES_MS = 1000;

@Component({
  selector: 'docs-trace-demo',
  imports: [
    Bubble,
    BubbleContent,
    Button,
    ButtonPrimitive,
    CodeBlock,
    CodeBlockContent,
    LucideArrowUpRight,
    LucideCircleCheck,
    LucideCircleExclamationPoint,
    LucideGlobe,
    LucideLoaderCircle,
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
      <div t0Message align="end">
        <div t0MessageContent>
          <div t0Bubble align="end" variant="muted">
            <div t0BubbleContent>Why does pnpm install fail in CI?</div>
          </div>
        </div>
      </div>
      <div t0Message>
        <div t0MessageContent class="gap-4">
          <div t0Trace>
            <div t0TraceCollapsible [open]="thinkingOpen() ?? step() === 0" (openChange)="thinkingOpen.set($event)">
              <button t0TraceCollapsibleTrigger>
                <span t0TraceLine [status]="step() === 0 ? 'running' : undefined">
                  <span t0TraceIcon>
                    @if (step() === 0) {
                      <svg lucideLoaderCircle class="animate-spin" />
                    } @else {
                      <svg lucideCircleCheck />
                    }
                  </span>
                  <span t0TraceTitle>{{ step() === 0 ? 'Thinking' : 'Thought for 5s' }}</span>
                </span>
              </button>
              <div t0TraceCollapsiblePanel class="whitespace-pre-wrap">{{ reasoning }}</div>
            </div>

            @for (item of commands; track item.command; let index = $index) {
              @if (step() === index + 1) {
                <span t0TraceLine status="running">
                  <span t0TraceIcon><svg lucideLoaderCircle class="animate-spin" /></span>
                  <span t0TraceTitle>Running {{ item.command }}</span>
                </span>
              } @else if (step() > index + 1) {
                <div t0TraceCollapsible [defaultOpen]="item.defaultOpen">
                  <button t0TraceCollapsibleTrigger>
                    <span t0TraceLine [status]="item.failed ? 'error' : undefined">
                      <span t0TraceIcon>
                        @if (item.failed) {
                          <svg lucideCircleExclamationPoint />
                        } @else {
                          <svg lucideCircleCheck />
                        }
                      </span>
                      <span t0TraceTitle>{{ item.failed ? 'Failed to run' : 'Ran' }} {{ item.command }}</span>
                    </span>
                  </button>
                  <div t0TraceCollapsiblePanel>
                    <div t0CodeBlock size="sm" [variant]="item.failed ? 'destructive' : 'default'">
                      <pre t0CodeBlockContent wrap class="max-h-64" [code]="item.output"></pre>
                    </div>
                  </div>
                </div>
              }
            }

            @if (step() > commands.length) {
              <div t0TraceCollapsible>
                <button t0TraceCollapsibleTrigger>
                  <span t0TraceLine [status]="step() === done ? undefined : 'running'">
                    <span t0TraceIcon>
                      @if (step() === done) {
                        <svg lucideGlobe />
                      } @else {
                        <svg lucideLoaderCircle class="animate-spin" />
                      }
                    </span>
                    <span t0TraceTitle>{{ step() === done ? 'Used' : 'Using' }} {{ sources.length }} sources</span>
                  </span>
                </button>
                <div t0TraceCollapsiblePanel>
                  <div t0Trace>
                    @for (source of sources; track source.url) {
                      <a uiButton [href]="source.url" target="_blank" rel="noreferrer">
                        <span t0TraceLine>
                          <span t0TraceIcon><svg lucideGlobe /></span>
                          <span t0TraceTitle>{{ source.title }}<span class="sr-only"> (opens in a new tab)</span></span>
                          <span t0TraceIcon><svg lucideArrowUpRight /></span>
                        </span>
                      </a>
                    }
                  </div>
                </div>
              </div>
            }
          </div>
          @if (step() === done) {
            <p>
              The last commit bumped a version in package.json without updating pnpm-lock.yaml, so the frozen install
              fails. Run pnpm install locally and commit the lockfile.
            </p>
          }
        </div>
      </div>
      @if (step() === done) {
        <button t0Button variant="outline" size="sm" class="mt-auto self-start" (action)="replay()">Replay</button>
      }
    </div>
  `,
})
export class TraceDemo {
  protected readonly reasoning =
    'CI installs with a frozen lockfile, so the install stops when package.json and pnpm-lock.yaml disagree. I should check what the last commit changed, then reproduce the install.';

  protected readonly commands: readonly Command[] = [
    { command: 'pnpm --version', output: '10.18.0', failed: false, defaultOpen: false, ms: 700 },
    {
      command: 'git diff --stat HEAD~1 -- package.json pnpm-lock.yaml',
      output: ' package.json | 2 +-\n 1 file changed, 1 insertion(+), 1 deletion(-)',
      failed: false,
      defaultOpen: true,
      ms: 900,
    },
    {
      command: 'pnpm install --frozen-lockfile',
      output:
        'ERR_PNPM_OUTDATED_LOCKFILE  Cannot install with "frozen-lockfile" because pnpm-lock.yaml is not up to date with package.json',
      failed: true,
      defaultOpen: false,
      ms: 1200,
    },
  ];

  protected readonly sources = [
    { url: 'https://pnpm.io/cli/install#--frozen-lockfile', title: 'pnpm install | pnpm.io' },
    { url: 'https://pnpm.io/continuous-integration', title: 'Continuous Integration | pnpm.io' },
  ];

  // Step 0 thinks, steps 1 to 3 run one command each, the next reads the sources, and the last is the finished answer.
  protected readonly done = this.commands.length + 2;
  protected readonly step = signal(this.done);
  protected readonly thinkingOpen = signal<boolean | undefined>(undefined);

  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  protected replay(): void {
    this.thinkingOpen.set(undefined);
    this.step.set(0);
    this.advance();
  }

  private advance(): void {
    const step = this.step();
    if (step === this.done) return;
    const ms = step === 0 ? THINKING_MS : (this.commands[step - 1]?.ms ?? SOURCES_MS);
    this.timer = setTimeout(() => {
      this.step.set(step + 1);
      this.advance();
    }, ms);
  }
}
