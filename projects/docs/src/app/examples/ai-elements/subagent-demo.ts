import { NgTemplateOutlet } from '@angular/common';
import { Component } from '@angular/core';
import { Chat } from '@ai-sdk/angular';
import { LucideCircleAlert, LucideCircleCheck, LucideLoaderCircle } from '@lucide/angular';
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

type SubagentMessage = UIMessage<
  unknown,
  UIDataTypes,
  {
    runCommand: {
      input: { command: string };
      output: { stdout: string };
    };
  }
>;

type SubagentPart = SubagentMessage['parts'][number];

type ChatMessage = UIMessage<
  unknown,
  UIDataTypes,
  {
    researchAgent: {
      input: { task: string };
      output: SubagentMessage;
    };
  }
>;

type AgentPart = Extract<ChatMessage['parts'][number], { type: 'tool-researchAgent' }>;

const steps = [
  {
    command: 'grep -rn cacheKey scripts',
    stdout: 'scripts/optimize-images.ts:14:  const cacheKey = process.env.COMMIT_SHA',
  },
  {
    command: 'sed -n 13,15p scripts/optimize-images.ts',
    stdout:
      'const cacheDir = ".next/cache/images"\nconst cacheKey = process.env.COMMIT_SHA\nconst cached = await restoreCache(cacheDir, cacheKey)',
  },
  {
    command: 'ls public/images | wc -l',
    stdout: '1240',
  },
];

function getSubagentMessage(done: number, report?: string): SubagentMessage {
  const parts = steps.slice(0, done).map(
    (step, index): SubagentPart => ({
      type: 'tool-runCommand',
      toolCallId: 'step-' + index,
      state: 'output-available',
      input: { command: step.command },
      output: { stdout: step.stdout },
    }),
  );

  if (done < steps.length) {
    parts.push({
      type: 'tool-runCommand',
      toolCallId: 'step-' + done,
      state: 'input-available',
      input: { command: steps[done].command },
    });
  }

  if (report) {
    parts.push({ type: 'text', text: report });
  }

  return { id: 'research-agent', role: 'assistant', parts };
}

const script = createChat<ChatMessage>()
  .user('Why does image optimization rerun on every deploy?')
  .assistant(({ writer }) => {
    const subagent = writer
      .tool('researchAgent', {
        input: {
          task: 'Find out why image optimization reruns on every deploy.',
        },
      })
      .sleep(600);
    steps.forEach((_, index) => {
      subagent.output(getSubagentMessage(index), { preliminary: true }).sleep(1000);
    });
    subagent
      .output(
        getSubagentMessage(
          steps.length,
          'The cache is keyed on the commit SHA, so every deploy misses it and optimizes all 1,240 images again.',
        ),
      )
      .sleep(400);
    writer.text(
      'Image optimization reruns because its cache is keyed on the commit SHA, which changes on every deploy. Key the cache on a hash of public/images instead, and unchanged images will be skipped.',
    );
  });

const transcript = script.get();
const [question] = script.get(1);
const transport = script.transport({ delayMs: 20 });

@Component({
  selector: 'docs-ai-elements-subagent-demo',
  imports: [
    Bubble,
    BubbleContent,
    Button,
    CodeBlock,
    CodeBlockContent,
    LucideCircleAlert,
    LucideCircleCheck,
    LucideLoaderCircle,
    Message,
    MessageContent,
    NgTemplateOutlet,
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
          @let agents = agentsOf(message);
          @let text = textOf(message);
          <div t0Message>
            <div t0MessageContent class="gap-4">
              @if (agents.length > 0) {
                <div t0Trace>
                  @for (part of agents; track part.toolCallId) {
                    <!-- Each yield of the subagent is a preliminary output. Only the final one is done. -->
                    @let done = part.state === 'output-available' && !part.preliminary;
                    @let running = !done && part.state !== 'output-error' && streaming;
                    @let parts = part.state === 'output-available' ? part.output.parts : [];
                    @let report = reportOf(parts);

                    <ng-template #line>
                      <span t0TraceLine [status]="done ? undefined : running ? 'running' : 'error'">
                        <span t0TraceIcon>
                          @if (done) {
                            <svg lucideCircleCheck />
                          } @else if (running) {
                            <svg lucideLoaderCircle class="animate-spin" />
                          } @else {
                            <svg lucideCircleAlert />
                          }
                        </span>
                        <span t0TraceTitle>{{ done ? 'Ran' : running ? 'Running' : 'Failed to run' }} the research subagent</span>
                      </span>
                    </ng-template>

                    @if (parts.length === 0) {
                      <ng-container [ngTemplateOutlet]="line" />
                    } @else {
                      <div t0TraceCollapsible defaultOpen>
                        <button t0TraceCollapsibleTrigger><ng-container [ngTemplateOutlet]="line" /></button>
                        <div t0TraceCollapsiblePanel keepMounted [class]="'flex flex-col gap-3'">
                          <div t0Trace>
                            @for (step of parts; track $index) {
                              @if (step.type === 'tool-runCommand') {
                                @if (step.state === 'output-available') {
                                  <div t0TraceCollapsible>
                                    <button t0TraceCollapsibleTrigger>
                                      <span t0TraceLine>
                                        <span t0TraceIcon><svg lucideCircleCheck /></span>
                                        <span t0TraceTitle>Ran {{ step.input.command }}</span>
                                      </span>
                                    </button>
                                    <div t0TraceCollapsiblePanel>
                                      <div t0CodeBlock size="sm">
                                        <pre t0CodeBlockContent wrap class="max-h-64" [code]="step.output.stdout"></pre>
                                      </div>
                                    </div>
                                  </div>
                                } @else {
                                  <span t0TraceLine [status]="running ? 'running' : 'error'">
                                    <span t0TraceIcon>
                                      @if (running) {
                                        <svg lucideLoaderCircle class="animate-spin" />
                                      } @else {
                                        <svg lucideCircleAlert />
                                      }
                                    </span>
                                    <span t0TraceTitle>{{ running ? 'Running' : 'Failed to run' }} {{ step.input?.command }}</span>
                                  </span>
                                }
                              }
                            }
                          </div>
                          @if (report) {
                            <p>{{ report }}</p>
                          }
                        </div>
                      </div>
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
export class AiElementsSubagentDemo {
  protected readonly chat = new Chat<ChatMessage>({ messages: transcript, transport });

  protected busy(): boolean {
    return this.chat.status === 'submitted' || this.chat.status === 'streaming';
  }

  protected textOf(message: ChatMessage): string {
    return message.parts.reduce((text, part) => (part.type === 'text' ? text + part.text : text), '');
  }

  protected agentsOf(message: ChatMessage): AgentPart[] {
    return message.parts.filter((part) => part.type === 'tool-researchAgent');
  }

  protected reportOf(parts: readonly SubagentPart[]): string {
    return parts.map((part) => (part.type === 'text' ? part.text : '')).join('');
  }

  protected replay(): void {
    this.chat.messages = [];
    void this.chat.sendMessage(question);
  }
}
