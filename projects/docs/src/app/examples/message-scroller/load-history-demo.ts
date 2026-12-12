import { Component, computed, signal } from '@angular/core';
import { LucideRotateCw } from '@lucide/angular';
import { Bubble, BubbleContent } from '@/components/ui/bubble/bubble';
import { Button } from '@/components/ui/button/button';
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card/card';
import { Marker, MarkerContent } from '@/components/ui/marker/marker';
import { Message, MessageContent } from '@/components/ui/message/message';
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  ScrollAreaViewport,
} from '@/components/ui/message-scroller/message-scroller';
import { toast } from '@/components/ui/toast/toast';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip/tooltip';
import { turnMessages, type ChatTurn } from './chat';

const HISTORY = turnMessages(
  [
    [
      'Can you summarize the incident channel?',
      'The first alert was a delayed export job. It started backing up around 09:42 UTC and triggered the warning once the retry queue crossed the threshold.\n\nNo customer-facing checkout paths were affected, but exports for larger workspaces were running about 12 minutes behind.',
    ],
    [
      'Was checkout affected?',
      'No checkout errors were reported. Payment authorization, order creation, and confirmation emails stayed inside their normal latency bands.\n\nThe only elevated metric was export queue depth, which maps to analytics downloads instead of checkout.',
    ],
    [
      'What changed in the last deploy?',
      'Only the export queue worker changed. The deploy moved large CSV jobs onto the shared retry policy, which made each failed attempt hold a worker slot longer than before.\n\nThe app deploy did not include checkout, pricing, or billing API changes.',
    ],
    [
      'Do we need to roll back?',
      'Not yet. Queue depth is recovering after we reduced retry concurrency, and the oldest pending job is now under five minutes old.\n\nKeep rollback ready if the queue starts climbing again, but the current trend points toward recovery.',
    ],
    [
      'Keep watching for customer-visible issues.',
      'I will watch the queue and support tags for another 15 minutes. I am tracking export failures, delayed download requests, and any support thread that mentions missing reports.\n\nIf those stay quiet through the next batch window, we can close this as an internal degradation.',
    ],
  ] satisfies ChatTurn[],
  5,
  'history-',
);

const INITIAL_VISIBLE_COUNT = 5;

// The toast shows in the page's toaster, the one `<div t0Toaster>` near the root of the app.
@Component({
  selector: 'docs-message-scroller-load-history-demo',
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
          <div t0CardTitle>Load History</div>
          <div t0CardDescription>Prepended messages keep your place.</div>
          <div t0CardAction>
            <ng-container t0Tooltip>
              <button
                t0Button
                t0TooltipTrigger
                variant="outline"
                size="icon"
                type="button"
                aria-label="Reset loaded messages"
                [disabled]="visibleCount() === initialCount"
                (click)="reset()"
              >
                <svg lucideRotateCw />
              </button>
              <div t0TooltipContent><p>Reset</p></div>
            </ng-container>
          </div>
        </div>
        <div t0CardContent class="flex-1 overflow-hidden p-0">
          @for (run of [run()]; track run) {
            <div t0MessageScrollerProvider t0MessageScroller>
              <section t0ScrollAreaViewport>
                <div t0MessageScrollerContent aria-label="Incident transcript" class="p-(--card-spacing)">
                  @for (message of visibleMessages(); track message.id) {
                    <div t0MessageScrollerItem [messageId]="message.id">
                      <div t0Message [align]="message.role === 'user' ? 'end' : 'start'">
                        <div t0MessageContent>
                          <div t0Bubble [variant]="message.role === 'user' ? 'muted' : 'ghost'">
                            <div t0BubbleContent class="whitespace-pre-wrap">{{ message.text }}</div>
                          </div>
                        </div>
                      </div>
                    </div>
                  }
                  <div t0MessageScrollerItem>
                    <div t0Marker variant="separator">
                      <span t0MarkerContent>End of Conversation</span>
                    </div>
                  </div>
                </div>
              </section>
              <button t0MessageScrollerButton></button>
            </div>
          }
        </div>
        <div t0CardFooter class="flex flex-col items-center gap-2 border-t">
          <button t0Button type="button" variant="secondary" class="w-full" [disabled]="!canLoadHistory()" (click)="loadHistory()">
            {{ canLoadHistory() ? 'Load History' : 'History Loaded' }}
          </button>
          <p class="text-xs text-muted-foreground">Restore earlier messages while keeping your place.</p>
        </div>
      </div>
      <div class="mx-auto max-w-sm px-0.5 text-center text-xs text-balance text-muted-foreground">
        Click Load History to load the entire conversation
      </div>
    </div>
  `,
})
export class MessageScrollerLoadHistoryDemo {
  protected readonly initialCount = INITIAL_VISIBLE_COUNT;
  protected readonly visibleCount = signal(INITIAL_VISIBLE_COUNT);
  protected readonly visibleMessages = computed(() => HISTORY.slice(-this.visibleCount()));
  protected readonly canLoadHistory = computed(() => this.visibleCount() < HISTORY.length);
  // Each reset draws a new scroller, as upstream's `key` does, so it opens at the end again.
  protected readonly run = signal(0);

  protected loadHistory() {
    this.visibleCount.set(HISTORY.length);
    toast('History loaded', { description: 'Scroll up to see earlier messages.' });
  }

  protected reset() {
    this.visibleCount.set(INITIAL_VISIBLE_COUNT);
    this.run.update((run) => run + 1);
  }
}
