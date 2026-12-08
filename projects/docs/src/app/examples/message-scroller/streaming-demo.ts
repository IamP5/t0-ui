import { Component } from '@angular/core';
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
import { SUPPORT_SCRIPT, scriptedChat } from './chat';

@Component({
  selector: 'docs-message-scroller-streaming-demo',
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
    <div t0MessageScrollerProvider class="relative flex flex-col gap-4">
      <div t0Card class="mx-auto h-140 w-full max-w-sm gap-0">
        <div t0CardHeader class="gap-1 border-b">
          <div t0CardTitle>Streaming Messages</div>
          <div t0CardDescription>Auto-scroll follows the live edge of the conversation.</div>
          <div t0CardAction>
            <ng-container t0Tooltip>
              <button
                t0Button
                t0TooltipTrigger
                variant="outline"
                size="icon"
                type="button"
                aria-label="Reset stream"
                [disabled]="chat.messages().length === 0 || chat.busy()"
                (click)="chat.reset()"
              >
                <svg lucideRotateCw />
              </button>
              <div t0TooltipContent><p>Reset</p></div>
            </ng-container>
          </div>
        </div>
        <div t0CardContent class="flex-1 overflow-hidden p-0">
          @if (chat.messages().length === 0) {
            <div t0Empty class="h-full">
              <div t0EmptyHeader>
                <div t0EmptyMedia variant="icon"><svg lucideMessageCircleDashed /></div>
                <div t0EmptyTitle>Ready to Stream</div>
                <div t0EmptyDescription>Press send to stream a scripted launch summary.</div>
              </div>
            </div>
          } @else {
            <div t0MessageScroller stickToEnd>
              <section t0ScrollAreaViewport>
                <div t0MessageScrollerContent aria-label="Streamed transcript" [attr.aria-busy]="chat.busy()" class="p-(--card-spacing)">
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
          }
        </div>
        <div t0CardFooter class="flex-col gap-2">
          <form class="w-full" (submit)="$event.preventDefault(); chat.send()">
            <div t0InputGroup>
              <div class="h-14 w-full px-3 py-2.5">
                <span class="line-clamp-2 opacity-60 data-[status=ready]:opacity-100" [attr.data-status]="chat.busy() ? 'streaming' : 'ready'">
                  @if (chat.next(); as turn) {
                    {{ turn[0] }}
                  } @else {
                    <span class="text-muted-foreground">No messages queued. Reset the stream.</span>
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
                <button t0InputGroupButton type="submit" variant="default" size="icon-sm" class="ml-auto" [disabled]="!chat.next() || chat.busy()">
                  <svg lucideArrowUp />
                  <span class="sr-only">Send</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
      <div class="px-0.5 text-center text-xs text-muted-foreground">Streaming is simulated. \`stickToEnd\` is enabled.</div>
    </div>
  `,
})
export class MessageScrollerStreamingDemo {
  protected readonly chat = scriptedChat(SUPPORT_SCRIPT);
}
