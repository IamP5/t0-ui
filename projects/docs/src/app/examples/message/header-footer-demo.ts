import { Component } from '@angular/core';
import { Bubble, BubbleContent } from '@/components/ui/bubble/bubble';
import { Message, MessageContent, MessageFooter, MessageHeader } from '@/components/ui/message/message';

@Component({
  selector: 'docs-message-header-footer-demo',
  imports: [Bubble, BubbleContent, Message, MessageContent, MessageFooter, MessageHeader],
  template: `
    <div class="flex w-full max-w-sm flex-col gap-8 py-12">
      <div t0Message>
        <div t0MessageContent>
          <div t0MessageHeader>Olivia</div>
          <div t0Bubble variant="muted">
            <div t0BubbleContent>I already checked the logs.</div>
          </div>
        </div>
      </div>
      <div t0Message align="end">
        <div t0MessageContent>
          <div t0Bubble>
            <div t0BubbleContent>Send the report to the team. Ping &#64;shadcn if you need help.</div>
          </div>
          <div t0MessageFooter>
            <div>Read <span class="font-normal">Yesterday</span></div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class MessageHeaderFooterDemo {}
