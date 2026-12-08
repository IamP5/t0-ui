import { Component, signal } from '@angular/core';
import { Bubble, BubbleContent } from '@/components/ui/bubble/bubble';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card/card';
import { Message, MessageContent } from '@/components/ui/message/message';
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  ScrollAreaViewport,
  type MessageScrollerPosition,
} from '@/components/ui/message-scroller/message-scroller';
import { Tabs, TabsList, TabsTab } from '@/components/ui/tabs/tabs';

const MESSAGES = [
  {
    id: 'open-1',
    role: 'user',
    paragraphs: ['This is the first message the user sent in the conversation.'],
  },
  {
    id: 'open-2',
    role: 'assistant',
    paragraphs: ['Workspace creation rose 8%, but first invite completion only rose 2%.'],
  },
  {
    id: 'open-3',
    role: 'user',
    paragraphs: ['This is the last message the user sent in the conversation.'],
  },
  {
    id: 'open-4',
    role: 'assistant',
    paragraphs: [
      'Start with the invite step. Teams are creating workspaces but waiting to add collaborators.',
      'Recommended follow-up:',
      '1. Compare invite drop-off by account size.\n2. Check whether users who skip invites still return within 24 hours.\n3. Review the empty-state copy on the first project screen.\n4. Segment activation by template, since template users may not need invites right away.',
      'If that pattern holds, the next experiment should make collaboration useful earlier instead of prompting for invites harder.',
    ],
  },
] as const;

const POSITIONS: readonly MessageScrollerPosition[] = ['start', 'end', 'last-anchor'];

@Component({
  selector: 'docs-message-scroller-opening-position-demo',
  imports: [
    Bubble,
    BubbleContent,
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
    Message,
    MessageContent,
    MessageScroller,
    MessageScrollerButton,
    MessageScrollerContent,
    MessageScrollerItem,
    MessageScrollerProvider,
    ScrollAreaViewport,
    Tabs,
    TabsList,
    TabsTab,
  ],
  template: `
    <div class="relative flex flex-col gap-4">
      <div t0Card class="mx-auto h-140 w-full max-w-sm gap-0">
        <div t0CardHeader class="gap-1 border-b">
          <div t0CardTitle>Opening Position</div>
          <div t0CardDescription>Choose where a saved transcript opens.</div>
        </div>
        <div t0CardContent class="flex-1 overflow-hidden p-0">
          <!-- A new provider for each position, so the transcript opens again as a saved thread does. -->
          @for (position of [position()]; track position) {
            <div t0MessageScrollerProvider t0MessageScroller [defaultScrollPosition]="position">
              <section t0ScrollAreaViewport>
                <div t0MessageScrollerContent aria-label="Saved transcript" class="p-(--card-spacing)">
                  @for (message of messages; track message.id) {
                    <div t0MessageScrollerItem [messageId]="message.id" [scrollAnchor]="message.role === 'user'">
                      <div t0Message [align]="message.role === 'user' ? 'end' : 'start'">
                        <div t0MessageContent>
                          <div t0Bubble [variant]="message.role === 'user' ? 'muted' : 'ghost'">
                            <div t0BubbleContent class="space-y-2">
                              @for (paragraph of message.paragraphs; track $index) {
                                <p class="whitespace-pre-wrap">{{ paragraph }}</p>
                              }
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  }
                </div>
              </section>
              <button t0MessageScrollerButton></button>
            </div>
          }
        </div>
        <div t0CardFooter class="flex items-center justify-center border-t">
          <div t0Tabs class="w-full" [value]="position()" (valueChange)="setPosition($event)">
            <div t0TabsList aria-label="Opening position" class="w-full">
              @for (option of positions; track option) {
                <button t0TabsTab [value]="option">{{ option }}</button>
              }
            </div>
          </div>
        </div>
      </div>
      <div class="mx-auto max-w-sm px-0.5 text-center text-xs text-muted-foreground">
        Toggle the defaultScrollPosition to see where the transcript starts when you open the thread
      </div>
    </div>
  `,
})
export class MessageScrollerOpeningPositionDemo {
  protected readonly messages = MESSAGES;
  protected readonly positions = POSITIONS;
  protected readonly position = signal<MessageScrollerPosition>('last-anchor');

  protected setPosition(value: unknown) {
    if (POSITIONS.includes(value as MessageScrollerPosition)) this.position.set(value as MessageScrollerPosition);
  }
}
