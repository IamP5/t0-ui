import { Component, computed, signal } from '@angular/core';
import { LucideArrowUp, LucideMessageCircleDashed, LucideRotateCw } from '@lucide/angular';
import { Bubble, BubbleContent } from '@/components/ui/bubble/bubble';
import { Button } from '@/components/ui/button/button';
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card/card';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty/empty';
import { Message, MessageContent } from '@/components/ui/message/message';
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  ScrollAreaViewport,
} from '@/components/ui/message-scroller/message-scroller';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group/toggle-group';

type AnchorRole = 'user' | 'assistant';

interface ChatMessage {
  id: string;
  role: AnchorRole;
  text: string;
}

const SCRIPTED: readonly ChatMessage[] = [
  {
    id: 'anchor-1-user',
    role: 'user',
    text: 'Can you show me how anchoring behaves when a new prompt starts the turn?',
  },
  {
    id: 'anchor-1-assistant',
    role: 'assistant',
    text: 'Append the user prompt first, then append the assistant response. With User selected, the prompt settles near the top and the assistant response fills in below it.',
  },
  {
    id: 'anchor-2-user',
    role: 'user',
    text: 'What changes when assistant messages are the anchor?',
  },
  {
    id: 'anchor-2-assistant',
    role: 'assistant',
    text: 'Now each assistant response is the item `t0MessageScroller` keeps in view. This is useful when the reply is the moment you want readers to land on after each turn.',
  },
  {
    id: 'anchor-3-user',
    role: 'user',
    text: 'Can I switch roles and keep adding turns?',
  },
  {
    id: 'anchor-3-assistant',
    role: 'assistant',
    text: 'Yes. The next appended message with the selected role becomes the anchor, so you can compare user and assistant anchoring without resetting the demo.',
  },
];

@Component({
  selector: 'docs-message-scroller-anchoring-demo',
  imports: [
    Bubble,
    BubbleContent,
    Button,
    Card,
    CardAction,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
    Empty,
    EmptyDescription,
    EmptyHeader,
    EmptyMedia,
    EmptyTitle,
    LucideArrowUp,
    LucideMessageCircleDashed,
    LucideRotateCw,
    Message,
    MessageContent,
    MessageScroller,
    MessageScrollerButton,
    MessageScrollerContent,
    MessageScrollerItem,
    MessageScrollerProvider,
    ScrollAreaViewport,
    ToggleGroup,
    ToggleGroupItem,
  ],
  template: `
    <div class="relative flex flex-col gap-4">
      <div t0Card class="mx-auto h-140 w-full max-w-sm gap-0">
        <div t0CardHeader class="border-b">
          <div t0CardTitle>Anchoring Turns</div>
          <div t0CardDescription>Choose which role settles near the top edge.</div>
          <div t0CardAction>
            <button
              t0Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Reset anchored turns"
              [disabled]="messages().length === 0"
              (click)="reset()"
            >
              <svg lucideRotateCw />
            </button>
          </div>
        </div>
        <div t0CardContent class="min-h-0 flex-1 overflow-hidden p-0">
          @if (messages().length === 0) {
            <div t0Empty class="h-full">
              <div t0EmptyHeader>
                <div t0EmptyMedia variant="icon"><svg lucideMessageCircleDashed /></div>
                <div t0EmptyTitle>No anchored messages yet</div>
                <div t0EmptyDescription>Send the first message to see the selected role anchor.</div>
              </div>
            </div>
          } @else {
            <div t0MessageScrollerProvider t0MessageScroller>
              <section t0ScrollAreaViewport>
                <div t0MessageScrollerContent aria-label="Anchored transcript" class="p-(--card-spacing)">
                  @for (message of messages(); track message.id) {
                    <div
                      t0MessageScrollerItem
                      [messageId]="message.id"
                      [scrollAnchor]="message.role === anchorRole()"
                      [class]="message.role === 'user' ? 'motion-enter motion-fade motion-slide' : ''"
                    >
                      <div t0Message [align]="message.role === 'user' ? 'end' : 'start'">
                        <div t0MessageContent>
                          <div t0Bubble [variant]="message.role === 'user' ? 'muted' : 'ghost'">
                            <div t0BubbleContent>{{ message.text }}</div>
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
        <div t0CardFooter>
          <div t0ToggleGroup aria-label="Select scroll anchor role" [value]="[anchorRole()]" (valueChange)="setAnchorRole($event)">
            <button t0ToggleGroupItem value="user" aria-label="Anchor user messages">User</button>
            <button t0ToggleGroupItem value="assistant" aria-label="Anchor assistant messages">Assistant</button>
          </div>
          <button t0Button type="button" size="icon" class="ml-auto" [disabled]="!nextMessage()" (click)="send()">
            <svg lucideArrowUp />
            <span class="sr-only">Send Message</span>
          </button>
        </div>
      </div>
      <div class="mx-auto max-w-xs px-0.5 text-center text-xs text-muted-foreground">
        Toggle the anchor role, then send messages to compare where turns settle.
      </div>
    </div>
  `,
})
export class MessageScrollerAnchoringDemo {
  protected readonly anchorRole = signal<AnchorRole>('user');
  protected readonly messages = signal<readonly ChatMessage[]>([]);
  protected readonly nextMessage = computed(() => SCRIPTED[this.messages().length]);

  protected setAnchorRole(value: readonly string[]) {
    const role = value[0];
    if (role !== 'user' && role !== 'assistant') return;
    this.anchorRole.set(role);
    this.reset();
  }

  protected send() {
    const next = this.nextMessage();
    if (next) this.messages.update((all) => [...all, next]);
  }

  protected reset() {
    this.messages.set([]);
  }
}
