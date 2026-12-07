import { Component } from '@angular/core';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar/avatar';
import { Bubble, BubbleContent, BubbleGroup, BubbleReactions } from '@/components/ui/bubble/bubble';
import { Marker, MarkerContent } from '@/components/ui/marker/marker';
import { Message, MessageAvatar, MessageContent, MessageFooter } from '@/components/ui/message/message';

@Component({
  selector: 'docs-message-demo',
  imports: [
    Avatar,
    AvatarFallback,
    AvatarImage,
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
        <div t0MessageAvatar>
          <span t0Avatar>
            <img t0AvatarImage src="https://github.com/shadcn.png" alt="@me" />
            <span t0AvatarFallback>ME</span>
          </span>
        </div>
        <div t0MessageContent>
          <div t0Bubble>
            <div t0BubbleContent>Deploying to prod real quick.</div>
          </div>
        </div>
      </div>
      <div t0Message>
        <div t0MessageAvatar>
          <span t0Avatar>
            <img t0AvatarImage src="https://github.com/evilrabbit.png" alt="@rabbit" />
            <span t0AvatarFallback>R</span>
          </span>
        </div>
        <div t0MessageContent>
          <div t0Bubble variant="muted">
            <div t0BubbleContent>It's 4:55 PM. On a Friday.</div>
          </div>
        </div>
      </div>
      <div t0Message align="end">
        <div t0MessageAvatar>
          <span t0Avatar>
            <img t0AvatarImage src="https://github.com/shadcn.png" alt="@me" />
            <span t0AvatarFallback>ME</span>
          </span>
        </div>
        <div t0MessageContent>
          <div t0Bubble>
            <div t0BubbleContent>It's a one-line change.</div>
          </div>
          <div t0MessageFooter>Delivered</div>
        </div>
      </div>
      <div t0Message>
        <div t0MessageAvatar>
          <span t0Avatar>
            <img t0AvatarImage src="https://github.com/evilrabbit.png" alt="@rabbit" />
            <span t0AvatarFallback>R</span>
          </span>
        </div>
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
