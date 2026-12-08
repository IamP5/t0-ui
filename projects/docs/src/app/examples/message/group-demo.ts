import { Component } from '@angular/core';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar/avatar';
import { Bubble, BubbleContent } from '@/components/ui/bubble/bubble';
import { Message, MessageAvatar, MessageContent, MessageGroup } from '@/components/ui/message/message';

@Component({
  selector: 'docs-message-group-demo',
  imports: [Avatar, AvatarFallback, AvatarImage, Bubble, BubbleContent, Message, MessageAvatar, MessageContent, MessageGroup],
  template: `
    <div class="flex w-full max-w-sm flex-col gap-6 py-12">
      <div t0MessageGroup>
        <div t0Message>
          <div t0MessageAvatar></div>
          <div t0MessageContent>
            <div t0Bubble variant="muted">
              <div t0BubbleContent>I checked the registry addresses.</div>
            </div>
          </div>
        </div>
        <div t0Message>
          <div t0MessageAvatar>
            <span t0Avatar>
              <img t0AvatarImage src="https://github.com/evilrabbit.png" alt="@evilrabbit" />
              <span t0AvatarFallback>CN</span>
            </span>
          </div>
          <div t0MessageContent>
            <div t0Bubble variant="muted">
              <div t0BubbleContent>The component and example JSON now live under the UI registry.</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class MessageGroupDemo {}
