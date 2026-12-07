import { Component } from '@angular/core';
import { Bubble, BubbleContent, BubbleGroup, BubbleReactions } from '@/components/ui/bubble/bubble';
import { Marker, MarkerContent } from '@/components/ui/marker/marker';
import { Message, MessageAvatar, MessageContent, MessageFooter } from '@/components/ui/message/message';

@Component({
  selector: 'docs-message-demo',
  imports: [
    Bubble,
    BubbleContent,
    BubbleGroup,
    BubbleReactions,
    Marker,
    MarkerContent,
    Message,
    MessageAvatar,
    MessageContent,
    MessageFooter,
  ],
  template: `
    <div class="flex w-full max-w-sm flex-col gap-6 py-12">
      <div t0Message align="end">
        <div t0MessageAvatar role="img" aria-label="Me" class="size-8 text-xs font-medium">ME</div>
        <div t0MessageContent>
          <div t0Bubble>
            <div t0BubbleContent>Deploying to prod real quick.</div>
          </div>
        </div>
      </div>
      <div t0Message>
        <div t0MessageAvatar role="img" aria-label="Rabbit" class="size-8 text-xs font-medium">R</div>
        <div t0MessageContent>
          <div t0Bubble variant="muted">
            <div t0BubbleContent>It's 4:55 PM. On a Friday.</div>
          </div>
        </div>
      </div>
      <div t0Message align="end">
        <div t0MessageAvatar role="img" aria-label="Me" class="size-8 text-xs font-medium">ME</div>
        <div t0MessageContent>
          <div t0Bubble>
            <div t0BubbleContent>It's a one-line change.</div>
          </div>
          <div t0MessageFooter>Delivered</div>
        </div>
      </div>
      <div t0Message>
        <div t0MessageAvatar role="img" aria-label="Rabbit" class="size-8 text-xs font-medium">R</div>
        <div t0MessageContent>
          <div t0BubbleGroup>
            <div t0Bubble variant="muted">
              <div t0BubbleContent>It's always a one-line change 😭.</div>
            </div>
            <div t0Bubble variant="muted">
              <div t0BubbleContent>Alright, let me take a look.</div>
              <div t0BubbleReactions role="img" aria-label="Reactions: thumbs up">
                <span>👍</span>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div t0Marker role="status">
        <span t0MarkerContent><span class="font-medium">Oliver</span> is typing...</span>
      </div>
    </div>
  `,
})
export class MessageDemo {}
