import { Component } from '@angular/core';
import { LucideDownload, LucideFileText } from '@lucide/angular';
import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentMedia,
  AttachmentTitle,
} from '@/components/ui/attachment/attachment';
import { Bubble, BubbleContent } from '@/components/ui/bubble/bubble';
import { Message, MessageContent } from '@/components/ui/message/message';

// Upstream names the action "Download". This one names its file as well, as the attachment page does.
@Component({
  selector: 'docs-message-attachment-demo',
  imports: [
    Attachment,
    AttachmentAction,
    AttachmentActions,
    AttachmentContent,
    AttachmentDescription,
    AttachmentMedia,
    AttachmentTitle,
    Bubble,
    BubbleContent,
    LucideDownload,
    LucideFileText,
    Message,
    MessageContent,
  ],
  template: `
    <div class="flex w-full max-w-sm flex-col gap-8 py-12">
      <div t0Message align="end">
        <div t0MessageContent>
          <div t0Attachment orientation="vertical">
            <div t0AttachmentMedia variant="image">
              <img
                src="https://images.unsplash.com/photo-1497366754035-f200968a6e72?w=900&auto=format&fit=crop&q=80"
                alt="Workspace"
              />
            </div>
          </div>
          <div t0Bubble>
            <div t0BubbleContent>Here's the image. Can you add it to the PDF? Use it for the cover page.</div>
          </div>
        </div>
      </div>
      <div t0Message>
        <div t0MessageContent>
          <div t0Bubble variant="muted">
            <div t0BubbleContent>Done. Here's the PDF with the image added as the cover page.</div>
          </div>
          <div t0Attachment>
            <div t0AttachmentMedia>
              <svg lucideFileText />
            </div>
            <div t0AttachmentContent>
              <span t0AttachmentTitle>sales-dashboard.pdf</span>
              <span t0AttachmentDescription>PDF · 2.4 MB</span>
            </div>
            <div t0AttachmentActions>
              <button
                t0AttachmentAction
                title="Download"
                aria-label="Download sales-dashboard.pdf"
                size="icon-sm"
                variant="secondary"
              >
                <svg lucideDownload />
              </button>
            </div>
          </div>
        </div>
      </div>
      <div t0Message align="end">
        <div t0MessageContent>
          <div t0Bubble>
            <div t0BubbleContent>Thanks. Looks good.</div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class MessageAttachmentDemo {}
