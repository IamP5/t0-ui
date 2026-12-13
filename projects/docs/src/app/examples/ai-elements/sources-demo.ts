import { Component } from '@angular/core';
import { Chat } from '@ai-sdk/angular';
import { LucideArrowUpRight, LucideGlobe } from '@lucide/angular';
import { createChat } from '@shadcn/helpers/ai-sdk';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import type { UIMessage } from 'ai';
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

const script = createChat()
  .user('How do I start an Astro project with pnpm?')
  .assistant(({ writer }) => {
    writer.text(
      'Run pnpm create astro@latest and follow the prompts. It scaffolds the project and installs the dependencies.',
    );
    writer.sourceUrl({
      url: 'https://docs.astro.build/en/install-and-setup/',
      title: 'Install Astro | docs.astro.build',
    });
    writer.sourceUrl({
      url: 'https://www.npmjs.com/package/create-astro',
      title: 'create-astro | npmjs.com',
    });
    writer.sourceUrl({
      url: 'https://docs.astro.build/en/install-and-setup/',
      title: 'Install Astro | docs.astro.build',
    });
    writer.sourceUrl({
      url: 'https://pnpm.io/cli/create',
      title: 'pnpm create | pnpm.io',
    });
  });

const transcript = script.get();
const [question] = script.get(1);
const transport = script.transport({ delayMs: 20 });

type SourcePart = Extract<UIMessage['parts'][number], { type: 'source-url' }>;

@Component({
  selector: 'docs-ai-elements-sources-demo',
  imports: [
    Bubble,
    BubbleContent,
    Button,
    ButtonPrimitive,
    LucideArrowUpRight,
    LucideGlobe,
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
          @let sources = sourcesOf(message);
          @let text = textOf(message);
          <div t0Message>
            <div t0MessageContent class="gap-4">
              @if (text) {
                <p>{{ text }}</p>
              }
              @if (sources.length > 0) {
                <div t0Trace>
                  <div t0TraceCollapsible defaultOpen>
                    <button t0TraceCollapsibleTrigger>
                      <span t0TraceLine>
                        <span t0TraceIcon><svg lucideGlobe /></span>
                        <span t0TraceTitle>Used {{ sources.length }} sources</span>
                      </span>
                    </button>
                    <div t0TraceCollapsiblePanel>
                      <div t0Trace>
                        @for (source of sources; track source.url) {
                          <a uiButton [href]="source.url" target="_blank" rel="noreferrer">
                            <span t0TraceLine>
                              <span t0TraceTitle>{{ source.title ?? hostname(source.url) }}<span class="sr-only"> (opens in a new tab)</span></span>
                              <span t0TraceIcon><svg lucideArrowUpRight /></span>
                            </span>
                          </a>
                        }
                      </div>
                    </div>
                  </div>
                </div>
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
export class AiElementsSourcesDemo {
  protected readonly chat = new Chat({ messages: transcript, transport });

  protected busy(): boolean {
    return this.chat.status === 'submitted' || this.chat.status === 'streaming';
  }

  protected textOf(message: UIMessage): string {
    return message.parts.reduce((text, part) => (part.type === 'text' ? text + part.text : text), '');
  }

  /** The agent can cite the same page more than once, so keep the first part for each URL. */
  protected sourcesOf(message: UIMessage): SourcePart[] {
    return message.parts
      .filter((part): part is SourcePart => part.type === 'source-url')
      .filter((part, index, all) => all.findIndex((other) => other.url === part.url) === index);
  }

  protected hostname(url: string): string {
    return new URL(url).hostname;
  }

  protected replay(): void {
    this.chat.messages = [];
    void this.chat.sendMessage(question);
  }
}
