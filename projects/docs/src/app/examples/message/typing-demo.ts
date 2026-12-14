import { Component, signal } from '@angular/core';
import { Avatar, AvatarFallback } from '@/components/ui/avatar/avatar';
import { Bubble, BubbleContent } from '@/components/ui/bubble/bubble';
import { Button } from '@/components/ui/button/button';
import { Message, MessageAvatar, MessageContent } from '@/components/ui/message/message';
import { AutoSize } from '@/lib/auto-size';

@Component({
  selector: 'docs-message-typing-demo',
  imports: [AutoSize, Avatar, AvatarFallback, Bubble, BubbleContent, Button, Message, MessageAvatar, MessageContent],
  template: `
    <div class="flex w-full max-w-sm flex-col items-center gap-8 py-12">
      <div class="flex w-full flex-col gap-4">
        <div t0Message align="end">
          <div t0MessageContent>
            <div t0Bubble>
              <div t0BubbleContent>Did the build pass?</div>
            </div>
          </div>
        </div>
        <div t0Message>
          <div t0MessageAvatar>
            <span t0Avatar role="img" aria-label="Olivia">
              <span t0AvatarFallback aria-hidden="true">OL</span>
            </span>
          </div>
          <div t0MessageContent>
            <div t0Bubble variant="muted">
              <div t0BubbleContent role="status">
                <!-- The bubble grows with the timing of the fade, so it never cuts off text that is there. -->
                <div
                  t0AutoSize
                  axis="inline"
                  class="motion-morph w-fit overflow-clip [--motion-duration:var(--motion-duration-effects)] [--motion-ease:var(--motion-ease-effects)]"
                >
                  <div class="w-max">
                    @if (typing()) {
                      <span class="sr-only">Olivia is typing</span>
                      <span aria-hidden="true" class="flex h-lh items-center gap-1 [--motion-stagger:var(--motion-duration-fast)]">
                        @for (dot of [0, 1, 2]; track dot) {
                          <span
                            class="size-1.5 rounded-full bg-muted-foreground motion-pulse [--motion-pulse-from:0.3]"
                            [style.--motion-index]="dot"
                          ></span>
                        }
                      </span>
                    } @else {
                      <span class="motion-enter motion-fade">It did, on the second run.</span>
                    }
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <button t0Button variant="outline" (action)="typing.set(!typing())">{{ typing() ? 'Show the reply' : 'Type again' }}</button>
    </div>
  `,
})
export class MessageTypingDemo {
  protected readonly typing = signal(true);
}
