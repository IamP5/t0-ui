import { Component } from '@angular/core';
import { LucideFileCode, LucideX } from '@lucide/angular';
import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentTitle,
} from '@/components/ui/attachment/attachment';
import { Spinner } from '@/components/ui/spinner/spinner';

@Component({
  selector: 'docs-attachment-demo',
  imports: [
    Attachment,
    AttachmentAction,
    AttachmentActions,
    AttachmentContent,
    AttachmentDescription,
    AttachmentGroup,
    AttachmentMedia,
    AttachmentTitle,
    LucideFileCode,
    LucideX,
    Spinner,
  ],
  template: `
    <div class="mx-auto flex w-full max-w-sm flex-col gap-3 py-12">
      <div t0AttachmentGroup>
        @for (image of images; track image.name) {
          <div t0Attachment orientation="vertical">
            <div t0AttachmentMedia variant="image">
              <img [src]="image.src" [alt]="image.alt" />
            </div>
            <div t0AttachmentContent>
              <span t0AttachmentTitle>{{ image.name }}</span>
              <span t0AttachmentDescription>{{ image.meta }}</span>
            </div>
          </div>
        }
      </div>
      <div t0Attachment state="uploading" class="w-full">
        <div t0AttachmentMedia>
          <svg t0Spinner />
        </div>
        <div t0AttachmentContent>
          <span t0AttachmentTitle>sales-dashboard.pdf</span>
          <span t0AttachmentDescription>Uploading · 64%</span>
        </div>
        <div t0AttachmentActions>
          <button t0AttachmentAction aria-label="Cancel upload">
            <svg lucideX />
          </button>
        </div>
      </div>
      <div t0Attachment class="w-full">
        <div t0AttachmentMedia>
          <svg lucideFileCode />
        </div>
        <div t0AttachmentContent>
          <span t0AttachmentTitle>message-renderer.tsx</span>
          <span t0AttachmentDescription>TypeScript · 12 KB</span>
        </div>
        <div t0AttachmentActions>
          <button
            t0AttachmentAction
            aria-label="Remove message-renderer.tsx"
            data-agent-confirm="Removes message-renderer.tsx from the message"
          >
            <svg lucideX />
          </button>
        </div>
      </div>
    </div>
  `,
})
export class AttachmentDemo {
  protected readonly images = [
    {
      name: 'workspace.png',
      meta: 'PNG · 820 KB',
      src: 'https://images.unsplash.com/photo-1497366754035-f200968a6e72?w=900&auto=format&fit=crop&q=80',
      alt: 'Workspace',
    },
    {
      name: 'desk-reference.jpg',
      meta: 'JPG · 1.1 MB',
      src: 'https://images.unsplash.com/photo-1497215728101-856f4ea42174?w=900&auto=format&fit=crop&q=80',
      alt: 'Desk',
    },
    {
      name: 'office-reference.jpg',
      meta: 'JPG · 940 KB',
      src: 'https://images.unsplash.com/photo-1497366811353-6870744d04b2?w=900&auto=format&fit=crop&q=80',
      alt: 'Office',
    },
  ];
}
