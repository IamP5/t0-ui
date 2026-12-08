import { Component } from '@angular/core';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar/avatar';
import { Bubble, BubbleContent, BubbleGroup } from '@/components/ui/bubble/bubble';
import { Message, MessageAvatar, MessageContent } from '@/components/ui/message/message';

@Component({
  selector: 'docs-message-avatar-demo',
  imports: [Avatar, AvatarFallback, AvatarImage, Bubble, BubbleContent, BubbleGroup, Message, MessageAvatar, MessageContent],
  template: `
    <div class="flex w-full max-w-sm flex-col gap-6 py-12">
      <div t0Message>
        <div t0MessageAvatar>
          <span t0Avatar>
            <img t0AvatarImage src="https://github.com/maxleiter.png" alt="@maxleiter" />
            <span t0AvatarFallback>R</span>
          </span>
        </div>
        <div t0MessageContent>
          <div t0Bubble variant="muted">
            <div t0BubbleContent>The build failed during dependency installation.</div>
          </div>
        </div>
      </div>
      <div t0Message align="end">
        <div t0MessageAvatar>
          <span t0Avatar>
            <img t0AvatarImage src="https://github.com/shadcn.png" alt="@shadcn" />
            <span t0AvatarFallback>R</span>
          </span>
        </div>
        <div t0MessageContent>
          <div t0Bubble>
            <div t0BubbleContent>Can you share the exact error?</div>
          </div>
        </div>
      </div>
      <div t0Message>
        <div t0MessageAvatar>
          <span t0Avatar>
            <img t0AvatarImage src="https://github.com/maxleiter.png" alt="@maxleiter" />
            <span t0AvatarFallback>R</span>
          </span>
        </div>
        <div t0MessageContent>
          <div t0BubbleGroup>
            <div t0Bubble variant="muted">
              <div t0BubbleContent>Here's the error from the logs</div>
            </div>
            <div t0Bubble variant="muted">
              <div t0BubbleContent>
                Something went wrong with the build. The libraries are not installed correctly. Try running the build
                again.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class MessageAvatarDemo {}
