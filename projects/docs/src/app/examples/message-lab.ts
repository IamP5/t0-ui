import { Component, signal } from '@angular/core';
import { Avatar, AvatarFallback } from '@/components/ui/avatar/avatar';
import { Bubble, BubbleContent, BubbleGroup } from '@/components/ui/bubble/bubble';
import { Button } from '@/components/ui/button/button';
import {
  Message,
  MessageAvatar,
  MessageContent,
  MessageFooter,
  MessageGroup,
  MessageHeader,
} from '@/components/ui/message/message';

@Component({
  selector: 'docs-message-lab',
  imports: [
    Avatar,
    AvatarFallback,
    Bubble,
    BubbleContent,
    BubbleGroup,
    Button,
    Message,
    MessageAvatar,
    MessageContent,
    MessageFooter,
    MessageGroup,
    MessageHeader,
  ],
  template: `
    <div class="grid w-full items-start gap-x-8 gap-y-12 sm:grid-cols-2">
      <div class="flex flex-col gap-6">
        <div t0Message>
          <div t0MessageAvatar>
            <span t0Avatar role="img" aria-label="Olivia">
              <span t0AvatarFallback aria-hidden="true">OL</span>
            </span>
          </div>
          <div t0MessageContent>
            <div t0MessageHeader>Olivia</div>
            <div t0Bubble variant="muted">
              <div t0BubbleContent>A message at the start, with a header.</div>
            </div>
          </div>
        </div>
        <div t0Message align="end">
          <div t0MessageAvatar>
            <span t0Avatar role="img" aria-label="Me">
              <span t0AvatarFallback aria-hidden="true">ME</span>
            </span>
          </div>
          <div t0MessageContent>
            <div t0Bubble>
              <div t0BubbleContent>A message at the end, with a footer.</div>
            </div>
            <div t0MessageFooter>Read at 4:56 PM</div>
          </div>
        </div>
        <div t0Message>
          <div t0MessageAvatar>
            <span t0Avatar role="img" aria-label="Olivia">
              <span t0AvatarFallback aria-hidden="true">OL</span>
            </span>
          </div>
          <div t0MessageContent>
            <div t0MessageHeader>Olivia</div>
            <div t0BubbleGroup>
              <div t0Bubble variant="muted">
                <div t0BubbleContent>A header, two bubbles and a footer.</div>
              </div>
              <div t0Bubble variant="muted">
                <div t0BubbleContent>The avatar moves up to stay beside the last bubble.</div>
              </div>
            </div>
            <div t0MessageFooter>Edited</div>
          </div>
        </div>
      </div>

      <div class="flex flex-col gap-6">
        <div t0Message>
          <div t0MessageContent>
            <div t0Bubble variant="outline">
              <div t0BubbleContent>A message with no avatar.</div>
            </div>
          </div>
        </div>
        <div t0Message>
          <div t0MessageAvatar>
            <span t0Avatar role="img" aria-label="Assistant">
              <span t0AvatarFallback aria-hidden="true">AI</span>
            </span>
          </div>
          <div t0MessageContent>
            <div t0MessageHeader>Assistant</div>
            <div t0Bubble variant="ghost">
              <p t0BubbleContent>
                A ghost bubble has no padding, so the header and the footer around it have none
                either and line up with its text.
              </p>
            </div>
            <div t0MessageFooter>Answered in 2 seconds</div>
          </div>
        </div>
        <div t0Message align="end">
          <div t0MessageAvatar>
            <span t0Avatar role="img" aria-label="Me">
              <span t0AvatarFallback aria-hidden="true">ME</span>
            </span>
          </div>
          <div t0MessageContent>
            <div t0Bubble variant="destructive">
              <div t0BubbleContent>{{ sent() ? 'Sent on the second try.' : 'This one did not go out.' }}</div>
            </div>
            <div t0MessageFooter class="gap-1">
              {{ sent() ? 'Delivered' : 'Not delivered' }}
              @if (!sent()) {
                <button
                  t0Button
                  variant="ghost"
                  size="xs"
                  data-agent-confirm="Sends the message that failed to the conversation again"
                  (action)="sent.set(true)"
                >
                  Retry sending
                </button>
              }
            </div>
          </div>
        </div>
      </div>

      <div t0MessageGroup class="sm:col-span-2">
        <div t0Message>
          <div t0MessageAvatar>
            <span t0Avatar role="img" aria-label="Olivia">
              <span t0AvatarFallback aria-hidden="true">OL</span>
            </span>
          </div>
          <div t0MessageContent>
            <div t0Bubble variant="muted">
              <div t0BubbleContent>Messages in a group sit closer together.</div>
            </div>
          </div>
        </div>
        <div t0Message align="end">
          <div t0MessageAvatar>
            <span t0Avatar role="img" aria-label="Me">
              <span t0AvatarFallback aria-hidden="true">ME</span>
            </span>
          </div>
          <div t0MessageContent>
            <div t0Bubble>
              <div t0BubbleContent>So a quick back and forth reads as one exchange.</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class MessageLab {
  protected readonly sent = signal(false);
}
