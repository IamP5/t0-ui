import { Component } from '@angular/core';
import { LucideCopy, LucideRefreshCcw, LucideThumbsDown, LucideThumbsUp } from '@lucide/angular';
import { Bubble, BubbleContent } from '@/components/ui/bubble/bubble';
import { Button } from '@/components/ui/button/button';
import { Message, MessageContent, MessageFooter } from '@/components/ui/message/message';

// Upstream names two actions "Like" and "Dislike". An agent finds a control by a name that is not part
// of another one, so these are "Good response" and "Bad response".
@Component({
  selector: 'docs-message-actions-demo',
  imports: [
    Bubble,
    BubbleContent,
    Button,
    LucideCopy,
    LucideRefreshCcw,
    LucideThumbsDown,
    LucideThumbsUp,
    Message,
    MessageContent,
    MessageFooter,
  ],
  template: `
    <div class="flex w-full max-w-sm flex-col gap-8 py-12">
      <div t0Message>
        <div t0MessageContent>
          <div t0Bubble variant="muted">
            <div t0BubbleContent>The install failure is coming from the workspace package.</div>
          </div>
          <div t0MessageFooter>
            <button t0Button variant="ghost" size="icon" aria-label="Copy" title="Copy">
              <svg lucideCopy />
            </button>
            <button t0Button variant="ghost" size="icon" aria-label="Good response" title="Good response">
              <svg lucideThumbsUp />
            </button>
            <button t0Button variant="ghost" size="icon" aria-label="Bad response" title="Bad response">
              <svg lucideThumbsDown />
            </button>
          </div>
        </div>
      </div>
      <div t0Message align="end">
        <div t0MessageContent>
          <div t0Bubble>
            <div t0BubbleContent>Okay drop me a link. Taking a look...</div>
          </div>
          <div t0MessageFooter class="gap-2">
            <span class="font-normal text-destructive">Failed to send</span>
            <button t0Button variant="ghost" size="icon-xs" title="Retry" aria-label="Retry">
              <svg lucideRefreshCcw />
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class MessageActionsDemo {}
