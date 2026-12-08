import { Component, signal } from '@angular/core';
import {
  LucideArrowUp,
  LucideGlobe,
  LucideImage,
  LucidePaperclip,
  LucidePlus,
  LucideRotateCw,
  LucideTelescope,
} from '@lucide/angular';
import { Bubble, BubbleContent } from '@/components/ui/bubble/bubble';
import { Button } from '@/components/ui/button/button';
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card/card';
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '@/components/ui/dropdown-menu/dropdown-menu';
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
import { Slider } from '@/components/ui/slider/slider';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip/tooltip';
import { PopupLazy } from '@/lib/popup';
import { SUPPORT_SCRIPT, scriptedChat } from './chat';

const DEFAULT_PEEK = 64;

@Component({
  selector: 'docs-message-scroller-previous-context-demo',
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
    InputGroup,
    InputGroupAddon,
    InputGroupButton,
    LucideArrowUp,
    LucideGlobe,
    LucideImage,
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
    Slider,
    Tooltip,
    TooltipContent,
    TooltipTrigger,
  ],
  template: `
    @for (run of [run()]; track run) {
      <div t0MessageScrollerProvider scrollMargin="24" [scrollPreviousItemPeek]="peek()" class="relative flex flex-col gap-4">
        <div t0Card class="mx-auto h-140 w-full max-w-sm gap-0">
          <div t0CardHeader class="gap-1 border-b">
            <div t0CardTitle>Keeping Context Visible</div>
            <div t0CardDescription>New turns keep part of the previous reply in view.</div>
            <div t0CardAction>
              <ng-container t0Tooltip>
                <button
                  t0Button
                  t0TooltipTrigger
                  variant="outline"
                  size="icon"
                  type="button"
                  aria-label="Reset context example"
                  [disabled]="chat.busy()"
                  (click)="reset()"
                >
                  <svg lucideRotateCw />
                </button>
                <div t0TooltipContent><p>Reset</p></div>
              </ng-container>
            </div>
          </div>
          <div t0CardContent class="flex-1 overflow-hidden p-0">
            <div t0MessageScroller>
              <section t0ScrollAreaViewport>
                <div t0MessageScrollerContent aria-label="Transcript with context" [attr.aria-busy]="chat.busy()" class="p-(--card-spacing)">
                  @for (message of chat.messages(); track message.id) {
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
          <div t0CardFooter class="flex-col gap-2">
            <form class="w-full" (submit)="$event.preventDefault(); chat.send()">
              <div t0InputGroup>
                <div class="h-14 w-full px-3 py-2.5">
                  <span class="line-clamp-2 opacity-60 data-[status=ready]:opacity-100" [attr.data-status]="chat.busy() ? 'streaming' : 'ready'">
                    @if (chat.next(); as turn) {
                      {{ turn[0] }}
                    } @else {
                      <span class="text-muted-foreground">No messages queued. Reset the context.</span>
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
                  <div class="flex w-28 items-center gap-2">
                    <span class="text-xs text-muted-foreground tabular-nums">{{ peek() }}px</span>
                    <div
                      t0Slider
                      aria-label="Previous context peek"
                      [value]="[peek()]"
                      [min]="64"
                      [max]="128"
                      [step]="1"
                      [disabled]="chat.busy()"
                      (valueChange)="setPeek($event)"
                    ></div>
                  </div>
                  <button t0InputGroupButton type="submit" variant="default" size="icon-sm" class="ml-auto" [disabled]="!chat.next() || chat.busy()">
                    <svg lucideArrowUp />
                    <span class="sr-only">Send</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
        <div class="px-0.5 text-center text-xs text-muted-foreground">Adjust the slider and send. Observe the previous message peak</div>
      </div>
    }
  `,
})
export class MessageScrollerPreviousContextDemo {
  protected readonly chat = scriptedChat(SUPPORT_SCRIPT, { initialTurns: 1, wordMs: 35 });
  protected readonly peek = signal(DEFAULT_PEEK);
  // Each reset draws a new scroller, as upstream's `key` does, so it opens at the end again.
  protected readonly run = signal(0);

  protected setPeek(value: number | number[]) {
    this.peek.set((Array.isArray(value) ? value[0] : value) ?? DEFAULT_PEEK);
  }

  protected reset() {
    this.chat.reset();
    this.peek.set(DEFAULT_PEEK);
    this.run.update((run) => run + 1);
  }
}
