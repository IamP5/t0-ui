import { Component, signal } from '@angular/core';
import { LucideArrowDown } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  ScrollAreaViewport,
  type MessageScrollerPosition,
} from '@/components/ui/message-scroller/message-scroller';

const row = (index: number) => ({
  id: `message-${index + 1}`,
  anchor: index % 2 === 0,
  text: index % 2 === 0 ? `Question ${index / 2 + 1}: how do I keep my place?` : `Answer ${(index + 1) / 2}: mark the turn as an anchor.`,
});

@Component({
  selector: 'docs-message-scroller-lab',
  imports: [
    Button,
    LucideArrowDown,
    MessageScroller,
    MessageScrollerButton,
    MessageScrollerContent,
    MessageScrollerItem,
    MessageScrollerProvider,
    ScrollAreaViewport,
  ],
  template: `
    <div class="flex max-w-3xl flex-col gap-8 text-sm">
      <div class="grid gap-4 sm:grid-cols-3">
        @for (position of positions; track position) {
          <div class="flex flex-col gap-2">
            <span class="text-muted-foreground">defaultScrollPosition="{{ position }}"</span>
            <div t0MessageScrollerProvider [defaultScrollPosition]="position" class="h-56 rounded-md border">
              <div t0MessageScroller>
                <section t0ScrollAreaViewport [label]="'Messages, ' + position">
                  <div t0MessageScrollerContent [attr.aria-label]="'Transcript, ' + position" class="gap-3 p-3">
                    @for (message of saved; track message.id) {
                      <div t0MessageScrollerItem [messageId]="message.id" [scrollAnchor]="message.anchor" class="rounded-md bg-muted p-3">
                        {{ message.text }}
                      </div>
                    }
                  </div>
                </section>
                <button t0MessageScrollerButton direction="start" behavior="instant">
                  <svg lucideArrowDown /><span class="sr-only">Scroll {{ position }} to start</span>
                </button>
                <button t0MessageScrollerButton>
                  <svg lucideArrowDown /><span class="sr-only">Scroll {{ position }} to end</span>
                </button>
              </div>
            </div>
          </div>
        }
      </div>

      <div class="flex flex-col gap-2">
        <span class="text-muted-foreground">
          stickToEnd, scrollMargin, a new turn that settles at the top, earlier rows that load above, scrollToMessage and what the provider reports
        </span>
        <div t0MessageScrollerProvider #live="t0MessageScrollerProvider" scrollMargin="12" class="flex flex-col gap-3">
          <div class="h-56 rounded-md border">
            <div t0MessageScroller stickToEnd type="auto">
              <section t0ScrollAreaViewport label="Messages, live">
                <div t0MessageScrollerContent aria-label="Transcript, live" class="gap-3 p-3">
                  @for (message of stream(); track message.id) {
                    <div t0MessageScrollerItem [messageId]="message.id" [scrollAnchor]="message.anchor" class="rounded-md bg-muted p-3">
                      {{ message.text }}
                    </div>
                  }
                </div>
              </section>
              <button t0MessageScrollerButton variant="default" size="sm" class="w-auto">Jump to latest</button>
            </div>
          </div>
          <div class="flex flex-wrap gap-2">
            <button t0Button variant="outline" size="sm" type="button" (click)="add()">Add a message</button>
            <button t0Button variant="outline" size="sm" type="button" (click)="earlier()">Load earlier messages</button>
            <button t0Button variant="outline" size="sm" type="button" (click)="live.scrollToMessage('message-3')">Go to question 2</button>
            <button t0Button variant="outline" size="sm" type="button" (click)="live.scrollToMessage('message-4', { align: 'end', behavior: 'smooth' })">
              Show answer 2 at the end
            </button>
            <button t0Button variant="outline" size="sm" type="button" (click)="live.scrollToStart()">Back to the start</button>
          </div>
          <output class="text-muted-foreground">
            Anchor: {{ live.visibility().currentAnchorId ?? 'none' }}. Showing: {{ live.visibility().visibleMessageIds.join(', ') || 'none' }}.
            More above: {{ live.scrollable().start }}. More below: {{ live.scrollable().end }}.
          </output>
        </div>
      </div>
    </div>
  `,
})
export class MessageScrollerLab {
  protected readonly positions: readonly MessageScrollerPosition[] = ['start', 'end', 'last-anchor'];
  protected readonly saved = Array.from({ length: 8 }, (_, index) => row(index));
  protected readonly stream = signal(Array.from({ length: 6 }, (_, index) => row(index)));

  #next = 6;
  #earlier = 0;

  protected add() {
    this.stream.update((all) => [...all, row(this.#next++)]);
  }

  protected earlier() {
    const older = [2, 1].map((offset) => {
      const count = this.#earlier + offset;
      return { id: 'earlier-' + count, anchor: false, text: 'Earlier message ' + count + ', loaded above the rows in view.' };
    });
    this.#earlier += 2;
    this.stream.update((all) => [...older, ...all]);
  }
}
