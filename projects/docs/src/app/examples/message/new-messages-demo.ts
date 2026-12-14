import { Component, computed, signal } from '@angular/core';
import { Bubble, BubbleContent } from '@/components/ui/bubble/bubble';
import { Button } from '@/components/ui/button/button';
import { Message, MessageContent } from '@/components/ui/message/message';
import { Flip, FlipItem } from '@/lib/flip';
import { Presence, presenceList } from '@/lib/presence';

const MESSAGES = [
  { id: 1, mine: false, text: 'Is the release out?' },
  { id: 2, mine: true, text: 'Almost. The last check is running.' },
  { id: 3, mine: true, text: 'It passed. The release is live.' },
  { id: 4, mine: false, text: 'I see it. Thank you!' },
];
const SAVED = 2;

@Component({
  selector: 'docs-message-new-messages-demo',
  imports: [Bubble, BubbleContent, Button, Flip, FlipItem, Message, MessageContent, Presence],
  template: `
    <div class="flex w-full max-w-sm flex-col items-center gap-8 py-12">
      <div t0Flip role="log" aria-label="Release chat" class="flex h-64 w-full flex-col justify-end gap-4">
        @for (row of rows(); track row.item.id) {
          <div
            t0Message
            [align]="row.item.mine ? 'end' : 'start'"
            class="motion-presence motion-fade motion-slide motion-slide-from-bottom"
            [t0FlipItem]="row.item.id"
            [t0Presence]="row.present"
            [presenceEnter]="row.added"
            (exited)="row.done()"
          >
            <div t0MessageContent>
              <div t0Bubble [variant]="row.item.mine ? 'default' : 'muted'">
                <div t0BubbleContent>{{ row.item.text }}</div>
              </div>
            </div>
          </div>
        }
      </div>
      <button t0Button variant="outline" (action)="next()">{{ done() ? 'Start over' : 'Add a message' }}</button>
    </div>
  `,
})
export class MessageNewMessagesDemo {
  private readonly count = signal(SAVED);
  private readonly messages = computed(() => MESSAGES.slice(0, this.count()));
  protected readonly rows = presenceList(this.messages, (message) => message.id);
  protected readonly done = computed(() => this.count() === MESSAGES.length);

  protected next() {
    this.count.update((count) => (count === MESSAGES.length ? SAVED : count + 1));
  }
}
