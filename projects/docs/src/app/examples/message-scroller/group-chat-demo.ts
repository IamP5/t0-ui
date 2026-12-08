import { Component, computed, signal } from '@angular/core';
import { LucideRotateCw } from '@lucide/angular';
import { Bubble, BubbleContent, type BubbleVariant } from '@/components/ui/bubble/bubble';
import { Button } from '@/components/ui/button/button';
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card/card';
import { Marker, MarkerContent } from '@/components/ui/marker/marker';
import { Message, MessageContent, MessageHeader } from '@/components/ui/message/message';
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  ScrollAreaViewport,
} from '@/components/ui/message-scroller/message-scroller';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip/tooltip';

const CURRENT_USER = 'Grace';

type GroupChatItem =
  | { id: string; type: 'event'; text: string; scrollAnchor?: boolean }
  | { id: string; type: 'message'; sender: string; role: 'assistant' | 'participant'; text: string; scrollAnchor?: boolean };

const INITIAL_ITEMS: readonly GroupChatItem[] = [
  {
    id: 'group-1',
    type: 'message',
    sender: 'Grace',
    role: 'participant',
    text: '@mary, the astrophage line keeps matching Venus energy output. Can you check my math?',
  },
  {
    id: 'group-2',
    type: 'message',
    sender: 'Mary (Agent)',
    role: 'assistant',
    text: 'Yes. Confirmed. The curve points to a microorganism harvesting stellar energy and breeding near carbon dioxide. If @rocky agrees, this is the clue we need.',
  },
  {
    id: 'group-3',
    type: 'message',
    sender: 'Grace',
    role: 'participant',
    text: 'ping @rocky',
    scrollAnchor: true,
  },
];

const ROCKY_MARKER: GroupChatItem = {
  id: 'group-4',
  type: 'event',
  text: 'Rocky has joined the chat',
  scrollAnchor: true,
};

const ROCKY_MESSAGE: GroupChatItem = {
  id: 'group-5',
  type: 'message',
  sender: 'Rocky',
  role: 'participant',
  text: 'Amaze. Astrophage eats light, makes heat, goes to carbon dioxide. Rocky has fuel model. Grace is smart.',
};

type RockyTurn = 'idle' | 'marker' | 'message';

@Component({
  selector: 'docs-message-scroller-group-chat-demo',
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
    LucideRotateCw,
    Marker,
    MarkerContent,
    Message,
    MessageContent,
    MessageHeader,
    MessageScroller,
    MessageScrollerButton,
    MessageScrollerContent,
    MessageScrollerItem,
    MessageScrollerProvider,
    ScrollAreaViewport,
    Tooltip,
    TooltipContent,
    TooltipTrigger,
  ],
  template: `
    <div class="relative flex flex-col gap-4">
      <div t0Card class="mx-auto h-140 w-full max-w-sm gap-0">
        <div t0CardHeader class="gap-1 border-b">
          <div t0CardTitle>Group Chat</div>
          <div t0CardDescription>A group chat with several participants and an assistant. The Marker is marked as a turn.</div>
          <div t0CardAction>
            <ng-container t0Tooltip>
              <button
                t0Button
                t0TooltipTrigger
                variant="outline"
                size="icon"
                type="button"
                aria-label="Reset conversation"
                [disabled]="rockyTurn() === 'idle'"
                (click)="reset()"
              >
                <svg lucideRotateCw />
              </button>
              <div t0TooltipContent><p>Reset</p></div>
            </ng-container>
          </div>
        </div>
        <div t0CardContent class="min-h-0 flex-1 p-0">
          @for (run of [run()]; track run) {
            <div t0MessageScrollerProvider t0MessageScroller>
              <section t0ScrollAreaViewport>
                <div t0MessageScrollerContent aria-label="Group transcript" class="p-(--card-spacing)">
                  @for (item of items(); track item.id) {
                    @if (item.type === 'message') {
                      <div t0MessageScrollerItem [messageId]="item.id" [scrollAnchor]="item.scrollAnchor ?? false">
                        <div t0Message [align]="item.sender === currentUser ? 'end' : 'start'">
                          <div t0MessageContent>
                            @if (item.sender !== currentUser) {
                              <div t0MessageHeader>{{ item.sender }}</div>
                            }
                            <div t0Bubble [variant]="variant(item.sender, item.role)">
                              <div t0BubbleContent>{{ item.text }}</div>
                            </div>
                          </div>
                        </div>
                      </div>
                    } @else {
                      <div t0MessageScrollerItem [scrollAnchor]="item.scrollAnchor ?? false">
                        <div t0Marker variant="separator">
                          <span t0MarkerContent>{{ item.text }}</span>
                        </div>
                      </div>
                    }
                  }
                </div>
              </section>
              <button t0MessageScrollerButton></button>
            </div>
          }
        </div>
        <div t0CardFooter class="flex flex-col items-center gap-2 border-t">
          <button t0Button type="button" variant="secondary" class="w-full" [disabled]="rockyTurn() === 'message'" (click)="advance()">
            {{ rockyTurn() === 'idle' ? 'Add Rocky' : 'Send Message as Rocky' }}
          </button>
          <p class="text-xs text-muted-foreground">
            {{ rockyTurn() === 'idle' ? 'This will create a marker and make it the anchor' : "Now send Rocky's reply into the conversation" }}
          </p>
        </div>
      </div>
      <div class="mx-auto max-w-sm px-0.5 text-center text-xs text-balance text-muted-foreground">
        When a user joins, a marker is created. scrollAnchor on the marker marks it as the next turn
      </div>
    </div>
  `,
})
export class MessageScrollerGroupChatDemo {
  protected readonly currentUser = CURRENT_USER;
  protected readonly rockyTurn = signal<RockyTurn>('idle');
  // Each reset draws a new scroller, as upstream's `key` does, so it opens at the end again.
  protected readonly run = signal(0);
  protected readonly items = computed<readonly GroupChatItem[]>(() => {
    const turn = this.rockyTurn();
    if (turn === 'message') return [...INITIAL_ITEMS, ROCKY_MARKER, ROCKY_MESSAGE];
    if (turn === 'marker') return [...INITIAL_ITEMS, ROCKY_MARKER];
    return INITIAL_ITEMS;
  });

  protected variant(sender: string, role: 'assistant' | 'participant'): BubbleVariant {
    if (sender === CURRENT_USER) return 'muted';
    return role === 'assistant' ? 'ghost' : 'tinted';
  }

  protected advance() {
    this.rockyTurn.update((turn) => (turn === 'idle' ? 'marker' : 'message'));
  }

  protected reset() {
    this.rockyTurn.set('idle');
    this.run.update((run) => run + 1);
  }
}
