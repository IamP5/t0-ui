import { Component } from '@angular/core';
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
  type MessageScrollerScrollable,
} from '@/components/ui/message-scroller/message-scroller';

const MESSAGES = Array.from({ length: 12 }, (_, index) => ({
  id: 'scrollable-' + (index + 1),
  role: index % 2 === 0 ? 'user' : 'assistant',
  text:
    index % 2 === 0
      ? 'Review scroll checkpoint ' + (index + 1) + '.'
      : 'Checkpoint ' +
        (index + 1) +
        ' is synced. The scrollable signal updates as the viewport moves.\n\nWhen the reader is at the first message, the footer should only point them down. Once they move into the middle of the transcript, it should explain that both directions are available.\n\nAt the latest message, the footer should switch again and only point them back up.',
}));

@Component({
  selector: 'docs-message-scroller-scrollable-demo',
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
  ],
  template: `
    <div class="mx-auto flex w-full max-w-sm flex-col gap-4">
      <div t0Card t0MessageScrollerProvider #chat="t0MessageScrollerProvider" defaultScrollPosition="start" class="h-140 w-full gap-0 overflow-hidden">
        <div t0CardHeader class="gap-1 border-b">
          <div t0CardTitle>Scroll Status</div>
          <div t0CardDescription>Where the reader can go scroll to based on current scroll position.</div>
        </div>
        <div t0CardContent class="flex-1 overflow-hidden p-0">
          <div t0MessageScroller>
            <section t0ScrollAreaViewport>
              <div t0MessageScrollerContent aria-label="Checkpoint transcript" class="gap-4 p-(--card-spacing)">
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
        <div t0CardFooter class="justify-center border-t text-center text-sm text-muted-foreground">
          {{ status(chat.scrollable()) }}
        </div>
      </div>
      <div class="px-0.5 text-center text-xs text-muted-foreground">Scroll the transcript to see the footer update.</div>
    </div>
  `,
})
export class MessageScrollerScrollableDemo {
  protected readonly messages = MESSAGES;

  protected status({ start, end }: MessageScrollerScrollable) {
    if (start && end) return 'You can scroll both ways.';
    if (end) return 'You are at the top. You can only scroll down.';
    if (start) return 'You are at the bottom. You can only scroll up.';
    return 'All messages fit in the viewport.';
  }
}
