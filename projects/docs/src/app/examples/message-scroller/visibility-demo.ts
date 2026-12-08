import { Component } from '@angular/core';
import { Bubble, BubbleContent } from '@/components/ui/bubble/bubble';
import { Button } from '@/components/ui/button/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card/card';
import { HoverCard, HoverCardContent, HoverCardTrigger } from '@/components/ui/hover-card/hover-card';
import { Message, MessageContent } from '@/components/ui/message/message';
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  ScrollAreaViewport,
} from '@/components/ui/message-scroller/message-scroller';
import { PopupLazy } from '@/lib/popup';

const MESSAGES = [
  { id: 'vis-brief', role: 'user', text: 'Review the incident handoff and tell me what to read first.' },
  {
    id: 'vis-brief-reply',
    role: 'assistant',
    text: 'Start with the summary and the impact section. The regression affected the upload queue, but the recovery path completed for every queued job.',
  },
  { id: 'vis-impact', role: 'user', text: 'What was the customer impact?' },
  {
    id: 'vis-impact-reply',
    role: 'assistant',
    text: 'Impact was limited to delayed processing.\n\nNo records were dropped, and the reconciliation worker confirmed each retry batch. Support saw confusion from two customers, but there were no checkout or billing errors.',
  },
  { id: 'vis-actions', role: 'user', text: 'What actions are open?' },
  {
    id: 'vis-actions-reply',
    role: 'assistant',
    text: 'Keep the retry window enabled until the next deploy, then add a queue-depth alert as the long-term fix.\n\nThe alert should fire on sustained queue growth, not a single short spike.',
  },
  { id: 'vis-checklist', role: 'user', text: 'Give me the follow-up checklist.' },
  {
    id: 'vis-checklist-reply',
    role: 'assistant',
    text: 'After that, compare the queue recovery graph with the deploy timeline so the handoff shows exactly when processing returned to baseline. That makes it easier for support and engineering to answer the same customer questions without re-reading the whole incident thread.\n\nI would also add a short owner note beside each follow-up item. The checklist is small, but ownership keeps the retry-window decision, alert tuning, and support macro from drifting into separate follow-up conversations.\n\nKeep the retry window enabled until the next deploy, then add a queue-depth alert as the long-term fix.\n\nThe alert should fire on sustained queue growth, not a single short spike.',
  },
] as const;

const trimmed = (text: string) => (text.length > 42 ? text.slice(0, 39) + '...' : text);

@Component({
  selector: 'docs-message-scroller-visibility-demo',
  imports: [
    Bubble,
    BubbleContent,
    Button,
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
    HoverCard,
    HoverCardContent,
    HoverCardTrigger,
    Message,
    MessageContent,
    MessageScroller,
    MessageScrollerButton,
    MessageScrollerContent,
    MessageScrollerItem,
    MessageScrollerProvider,
    PopupLazy,
    ScrollAreaViewport,
  ],
  template: `
    <div t0MessageScrollerProvider #chat="t0MessageScrollerProvider" scrollMargin="12" class="relative flex flex-col gap-4">
      <div class="relative mx-auto w-full max-w-sm">
        <div t0Card class="h-140 w-full gap-0">
          <div t0CardHeader class="gap-1 border-b">
            <div t0CardTitle>Transcript Outline</div>
            <div t0CardDescription>Track the current anchored turn.</div>
          </div>
          <div t0CardContent class="flex-1 overflow-hidden p-0">
            <div t0MessageScroller>
              <section t0ScrollAreaViewport>
                <div t0MessageScrollerContent aria-label="Handoff transcript" class="p-(--card-spacing)">
                  @for (message of messages; track message.id) {
                    <div t0MessageScrollerItem [messageId]="message.id" [scrollAnchor]="message.role === 'user'">
                      <div t0Message [align]="message.role === 'user' ? 'end' : 'start'">
                        <div t0MessageContent>
                          <div t0Bubble [variant]="message.role === 'user' ? 'muted' : 'ghost'">
                            <div t0BubbleContent class="whitespace-pre-wrap">{{ message.text }}</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  }
                </div>
              </section>
              <button t0MessageScrollerButton></button>
            </div>
          </div>
        </div>
        <div class="absolute top-1/2 right-2 -translate-y-1/2 sm:-right-12">
          <ng-container t0HoverCard>
            <button t0HoverCardTrigger variant="ghost" size="icon" type="button" aria-label="Open transcript outline" class="flex-col gap-1">
              @for (message of userMessages; track message.id) {
                <span
                  class="h-0.5 w-4 rounded-full bg-muted-foreground/40 data-[current=true]:bg-foreground"
                  [attr.data-current]="message.id === chat.visibility().currentAnchorId"
                ></span>
              }
            </button>
            <div t0HoverCardContent align="center" side="left" [sideOffset]="-28" class="flex w-64 flex-col gap-1 rounded-2xl p-1">
              <ng-container *t0PopupLazy>
                @for (message of userMessages; track message.id) {
                  <button
                    t0Button
                    type="button"
                    class="h-auto min-h-7 justify-start rounded-xl px-2 py-1.5 text-left font-normal"
                    [variant]="message.id === chat.visibility().currentAnchorId ? 'secondary' : 'ghost'"
                    [attr.aria-current]="message.id === chat.visibility().currentAnchorId ? 'location' : null"
                    (click)="chat.scrollToMessage(message.id, { align: 'start', behavior: 'smooth' })"
                  >
                    <span class="line-clamp-1 min-w-0">{{ message.label }}</span>
                  </button>
                }
              </ng-container>
            </div>
          </ng-container>
        </div>
      </div>
      <div class="mx-auto max-w-sm px-0.5 text-center text-xs text-muted-foreground">
        Open the outline to jump between anchored turns as you read.
      </div>
    </div>
  `,
})
export class MessageScrollerVisibilityDemo {
  protected readonly messages = MESSAGES;
  protected readonly userMessages = MESSAGES.filter((message) => message.role === 'user').map((message) => ({
    id: message.id,
    label: trimmed(message.text),
  }));
}
