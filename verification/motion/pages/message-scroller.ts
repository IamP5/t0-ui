import { Component, afterNextRender, inject, Injector, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  ScrollAreaViewport,
} from '@/components/ui/message-scroller/message-scroller';

interface Row {
  readonly id: string;
  readonly role: 'user' | 'assistant';
  readonly text: string;
}

const saved = (count: number): Row[] =>
  Array.from({ length: count }, (_, at) => ({ id: `m${at}`, role: at % 2 ? 'assistant' : 'user', text: `Message ${at}. `.repeat(at % 2 ? 24 : 4) }));

// A chat as an app writes it: the view follows the end, a sent message is the last row of its render, and
// the row of the answer comes in the next one. The rows are plain text, so the page tests the scroller alone.
@Component({
  selector: 'app-root',
  imports: [MessageScroller, MessageScrollerButton, MessageScrollerContent, MessageScrollerItem, MessageScrollerProvider, ScrollAreaViewport],
  template: `
    <div class="h-96 w-96">
      <div t0MessageScrollerProvider t0MessageScroller stickToEnd [scrollPreviousItemPeek]="peek()" [scrollMargin]="margin()">
        <section id="viewport" t0ScrollAreaViewport>
          <div t0MessageScrollerContent aria-label="Transcript" class="p-4">
            @for (row of rows(); track row.id) {
              <div t0MessageScrollerItem [id]="row.id" [messageId]="row.id" [scrollAnchor]="row.role === 'user'">
                <p class="text-sm whitespace-pre-wrap">{{ row.text }}</p>
              </div>
            }
          </div>
        </section>
        <button id="end" t0MessageScrollerButton></button>
      </div>
    </div>
  `,
})
export class App {
  readonly peek = signal(0);
  readonly margin = signal(16);
  readonly rows = signal<readonly Row[]>(saved(8));

  readonly #injector = inject(Injector);

  constructor() {
    Object.assign(globalThis, { app: this });
  }

  /** Adds a message of the person, and the empty row of its answer one render later. */
  async send(text = 'When did it ship?'): Promise<void> {
    const at = this.rows().length;
    this.rows.update((all) => [...all, { id: `m${at}`, role: 'user', text }]);
    await new Promise<void>((resolve) => afterNextRender(resolve, { injector: this.#injector }));
    this.rows.update((all) => [...all, { id: `m${at + 1}`, role: 'assistant', text: '' }]);
  }

  /** Writes more of the last answer. */
  say(text: string): void {
    this.rows.update((all) => all.map((row, at) => (at === all.length - 1 ? { ...row, text: row.text + text } : row)));
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
