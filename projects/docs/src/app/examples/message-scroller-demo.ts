import { Component, DestroyRef, Injector, afterNextRender, computed, inject, signal, viewChild } from '@angular/core';
import {
  LucideArrowUp,
  LucideGlobe,
  LucideImage,
  LucideMessageCircleDashed,
  LucidePaperclip,
  LucidePlus,
  LucideRotateCw,
  LucideTelescope,
} from '@lucide/angular';
import { Bubble, BubbleContent } from '@/components/ui/bubble/bubble';
import { Button } from '@/components/ui/button/button';
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card/card';
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '@/components/ui/dropdown-menu/dropdown-menu';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty/empty';
import { InputGroup, InputGroupAddon, InputGroupButton } from '@/components/ui/input-group/input-group';
import { Message, MessageContent } from '@/components/ui/message/message';
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  ScrollAreaViewport,
} from '@/components/ui/message-scroller/message-scroller';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip/tooltip';
import { PopupLazy } from '@/lib/popup';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

const SCRIPT: readonly (readonly [question: string, answer: string])[] = [
  [
    "I'm building a chat for our app and the scroll behavior is driving me nuts. Every time the AI streams a reply, the whole thread jumps around.",
    "That's the classic streaming scroll problem. Wrap your message list in `t0MessageScroller` and turn on `stickToEnd` — the viewport pins to the bottom as tokens arrive, so users always see the latest text land in place.\n\nThe important part: it only follows while the reader is already at the bottom. The moment they scroll up to read something earlier, it backs off and their position is preserved. You get smooth streaming without fighting the user's intent.",
  ],
  [
    'Okay, but when someone opens a saved conversation the view still feels jarring — like the whole conversation reloads from the top.',
    'Set `scrollAnchor` on each turn that starts an exchange, and open the transcript with `defaultScrollPosition="last-anchor"`. The viewport opens on the last turn the reader sent instead of the top of the thread.\n\nThe provider also reports the anchor above the first visible row and which rows show, and `scrollToMessage` brings any row into view by its id.',
  ],
  [
    "And if they've scrolled up to re-read an older answer? I don't want to yank them back down.",
    "You won't. The viewport only follows while it is already pinned to the bottom, so scrolling up is a deliberate opt-out — their place in the thread stays put even as new tokens keep arriving below.\n\nWhen there is content they haven't seen yet, `t0MessageScrollerButton` appears at the bottom of the viewport. One tap jumps them back to the newest message and re-engages the follow. Same pattern as Slack or iMessage: quiet when you're caught up, helpful when you're not.",
  ],
  [
    'Last one — does this work with assistive tech?',
    '`t0MessageScrollerContent` sets `role="log"` and `aria-relevant="additions"` by default, so screen readers announce new messages as they stream in.\n\nThe scroll button is a real `<button>` with an sr-only label, and it\'s removed from the tab order when you\'re already at the bottom — no ghost focus stops.',
  ],
];

const WORD_MS = 20;
const THINK_MS = 1000;

@Component({
  selector: 'docs-message-scroller-demo',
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
    InputGroup,
    InputGroupAddon,
    InputGroupButton,
    LucideArrowUp,
    LucideGlobe,
    LucideImage,
    LucideMessageCircleDashed,
    LucidePaperclip,
    LucidePlus,
    LucideRotateCw,
    LucideTelescope,
    Menu,
    MenuContent,
    MenuItem,
    MenuSeparator,
    MenuTrigger,
    Message,
    MessageContent,
    MessageScroller,
    MessageScrollerButton,
    MessageScrollerContent,
    MessageScrollerItem,
    MessageScrollerProvider,
    PopupLazy,
    ScrollAreaViewport,
    Tooltip,
    TooltipContent,
    TooltipTrigger,
  ],
  template: `
    <div t0MessageScrollerProvider class="relative flex w-full flex-col gap-4">
      <div t0Card class="mx-auto h-140 w-full max-w-sm gap-0">
        <div t0CardHeader class="gap-1 border-b">
          <div t0CardTitle>New Chat</div>
          <div t0CardDescription>How can I help you today?</div>
          <div t0CardAction>
            <ng-container t0Tooltip>
              <button
                t0Button
                t0TooltipTrigger
                variant="outline"
                size="icon"
                type="button"
                aria-label="Reset conversation"
                [disabled]="busy()"
                (click)="reset()"
              >
                <svg lucideRotateCw />
              </button>
              <div t0TooltipContent><p>Reset</p></div>
            </ng-container>
          </div>
        </div>
        <div t0CardContent class="flex-1 overflow-hidden p-0">
          @if (messages().length === 0) {
            <div t0Empty class="h-full">
              <div t0EmptyHeader>
                <div t0EmptyMedia variant="icon"><svg lucideMessageCircleDashed /></div>
                <div t0EmptyTitle>Morning, shadcn!</div>
                <div t0EmptyDescription>What are we working on today? Press send to start a new conversation</div>
              </div>
            </div>
          } @else {
            <div t0MessageScroller stickToEnd>
              <section t0ScrollAreaViewport>
                <div t0MessageScrollerContent aria-label="Chat transcript" [attr.aria-busy]="busy()" class="p-(--card-spacing)">
                  @for (message of messages(); track message.id) {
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
          }
        </div>
        <div t0CardFooter class="flex-col gap-2">
          <form class="w-full" (submit)="send($event)">
            <div t0InputGroup>
              <div class="h-14 w-full px-3 py-2.5">
                <span class="line-clamp-2 opacity-60 data-[status=ready]:opacity-100" [attr.data-status]="busy() ? 'streaming' : 'ready'">
                  @if (next(); as turn) {
                    {{ turn[0] }}
                  } @else {
                    <span class="text-muted-foreground">No messages queued. Reset the conversation.</span>
                  }
                </span>
              </div>
              <div t0InputGroupAddon align="block-end" class="pt-1">
                <ng-container t0Menu>
                  <button t0MenuTrigger type="button" variant="outline" size="icon-sm" aria-label="Add files">
                    <svg lucidePlus />
                  </button>
                  <div t0MenuContent align="start" side="top" class="w-44">
                    <ng-container *t0PopupLazy>
                      <div t0MenuItem value="files"><svg lucidePaperclip /> Add Photos & Files</div>
                      <div t0MenuSeparator></div>
                      <div t0MenuItem value="image"><svg lucideImage /> Create Image</div>
                      <div t0MenuItem value="research"><svg lucideTelescope /> Deep Research</div>
                      <div t0MenuItem value="search"><svg lucideGlobe /> Web Search</div>
                    </ng-container>
                  </div>
                </ng-container>
                <button t0InputGroupButton type="submit" variant="default" size="icon-sm" class="ml-auto" [disabled]="!next() || busy()">
                  <svg lucideArrowUp />
                  <span class="sr-only">Send</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
      <div class="px-0.5 text-center text-xs text-muted-foreground">Demo is read only. Press send to send messages.</div>
    </div>
  `,
})
export class MessageScrollerDemo {
  protected readonly messages = signal<readonly ChatMessage[]>([]);
  protected readonly busy = signal(false);
  protected readonly next = computed(() => SCRIPT[this.messages().length / 2]);

  private readonly scroller = viewChild.required(MessageScrollerProvider);
  readonly #injector = inject(Injector);
  #timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.#timer));
  }

  protected reset() {
    clearTimeout(this.#timer);
    this.busy.set(false);
    this.messages.set([]);
  }

  protected send(event: Event) {
    event.preventDefault();
    const turn = this.next();
    if (!turn || this.busy()) return;
    const index = this.messages().length;
    this.busy.set(true);
    this.messages.update((all) => [...all, { id: 'm' + index, role: 'user', text: turn[0] }]);
    afterNextRender(() => this.scroller().scrollToEnd({ behavior: 'smooth' }), { injector: this.#injector });
    const words = turn[1].split(/(?<=\s)/);
    this.#timer = setTimeout(() => this.#stream('m' + (index + 1), words, 1), THINK_MS);
  }

  #stream(id: string, words: readonly string[], count: number) {
    const text = words.slice(0, count).join('');
    this.messages.update((all) => [...all.filter((message) => message.id !== id), { id, role: 'assistant', text }]);
    if (count === words.length) this.busy.set(false);
    else this.#timer = setTimeout(() => this.#stream(id, words, count + 1), WORD_MS);
  }
}
