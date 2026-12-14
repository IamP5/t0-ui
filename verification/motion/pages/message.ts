import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { Bubble, BubbleContent } from '@/components/ui/bubble/bubble';
import { Message, MessageContent } from '@/components/ui/message/message';
import {
  MessageScroller,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  ScrollAreaViewport,
} from '@/components/ui/message-scroller/message-scroller';
import { Presence, presenceList } from '@/lib/presence';
import { MessageNewMessagesDemo } from '../../../projects/docs/src/app/examples/message/new-messages-demo';
import { MessageTypingDemo } from '../../../projects/docs/src/app/examples/message/typing-demo';

interface Row {
  readonly id: string;
  readonly role: 'user' | 'assistant';
  readonly text: string;
}

const rows = (count: number): Row[] =>
  Array.from({ length: count }, (_, at) => ({ id: `m${at}`, role: at % 2 ? 'assistant' : 'user', text: `Message ${at} `.repeat(at % 2 ? 24 : 4) }));

// The scroller comes first, so all of it is in the window. WebKit gives a row outside the window the
// estimated height of `content-visibility`, and a turn then settles some pixels off.
@Component({
  selector: 'app-root',
  imports: [
    Bubble,
    BubbleContent,
    Message,
    MessageContent,
    MessageNewMessagesDemo,
    MessageScroller,
    MessageScrollerContent,
    MessageScrollerItem,
    MessageScrollerProvider,
    MessageTypingDemo,
    Presence,
    ScrollAreaViewport,
  ],
  template: `
    <div class="h-96 w-96">
      <div t0MessageScrollerProvider t0MessageScroller>
        <section id="viewport" t0ScrollAreaViewport>
          <div t0MessageScrollerContent aria-label="Transcript" class="p-4">
            @for (row of shown(); track row.item.id) {
              <div
                t0MessageScrollerItem
                [id]="row.item.id"
                [messageId]="row.item.id"
                [scrollAnchor]="row.item.role === 'user'"
                [class]="enter()"
                [t0Presence]="row.present"
                [presenceEnter]="row.added"
                (exited)="row.done()"
              >
                <div t0Message [align]="row.item.role === 'user' ? 'end' : 'start'">
                  <div t0MessageContent>
                    <div t0Bubble variant="muted"><div t0BubbleContent>{{ row.item.text }}</div></div>
                  </div>
                </div>
              </div>
            }
          </div>
        </section>
      </div>
    </div>
    <docs-message-new-messages-demo id="new" />
    <docs-message-typing-demo id="typing" />
  `,
})
export class App {
  /** The motion classes of a row. */
  readonly enter = signal('');
  readonly messages = signal<readonly Row[]>(rows(6));
  protected readonly shown = presenceList(this.messages, (row) => row.id);

  constructor() {
    Object.assign(globalThis, { app: this });
  }

  send() {
    this.messages.set(rows(this.messages().length + 1));
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
