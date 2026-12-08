import { Component } from '@angular/core';
import { LucideFileText } from '@lucide/angular';
import {
  Attachment,
  AttachmentContent,
  AttachmentDescription,
  AttachmentMedia,
  AttachmentTitle,
} from '@/components/ui/attachment/attachment';

@Component({
  selector: 'docs-attachment-sizes-demo',
  imports: [Attachment, AttachmentContent, AttachmentDescription, AttachmentMedia, AttachmentTitle, LucideFileText],
  template: `
    <div class="mx-auto flex w-full max-w-sm flex-col gap-3 py-12">
      <div t0Attachment size="default" class="w-full">
        <div t0AttachmentMedia>
          <svg lucideFileText />
        </div>
        <div t0AttachmentContent>
          <span t0AttachmentTitle>Default attachment</span>
          <span t0AttachmentDescription>PDF · 2.4 MB</span>
        </div>
      </div>
      <div t0Attachment size="sm" class="w-full">
        <div t0AttachmentMedia>
          <svg lucideFileText />
        </div>
        <div t0AttachmentContent>
          <span t0AttachmentTitle>Small attachment</span>
          <span t0AttachmentDescription>PDF · 2.4 MB</span>
        </div>
      </div>
      <div t0Attachment size="xs" class="w-full">
        <div t0AttachmentMedia>
          <svg lucideFileText />
        </div>
        <div t0AttachmentContent>
          <span t0AttachmentTitle>Extra small attachment</span>
        </div>
      </div>
    </div>
  `,
})
export class AttachmentSizesDemo {}
