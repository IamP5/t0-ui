import { Component } from '@angular/core';
import { LucideX } from '@lucide/angular';
import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentTitle,
  AttachmentTrigger,
} from '@/components/ui/attachment/attachment';

@Component({
  selector: 'docs-attachment-image-demo',
  imports: [
    Attachment,
    AttachmentAction,
    AttachmentActions,
    AttachmentContent,
    AttachmentDescription,
    AttachmentGroup,
    AttachmentMedia,
    AttachmentTitle,
    AttachmentTrigger,
    LucideX,
  ],
  template: `
    <div class="mx-auto w-full max-w-sm py-12">
      <div t0AttachmentGroup class="w-full">
        @for (image of images; track image.name) {
          <div t0Attachment orientation="vertical">
            <div t0AttachmentMedia variant="image">
              <img [src]="image.src" [alt]="image.alt" />
            </div>
            <div t0AttachmentContent>
              <span t0AttachmentTitle>{{ image.name }}</span>
              <span t0AttachmentDescription>{{ image.meta }}</span>
            </div>
            <div t0AttachmentActions>
              <button
                t0AttachmentAction
                [attr.aria-label]="'Remove ' + image.name"
                [attr.data-agent-confirm]="'Removes ' + image.name + ' from the message'"
              >
                <svg lucideX />
              </button>
            </div>
            <a
              t0AttachmentTrigger
              [href]="image.src"
              target="_blank"
              rel="noreferrer"
              [attr.aria-label]="'Open ' + image.name"
            ></a>
          </div>
        }
      </div>
    </div>
  `,
})
export class AttachmentImageDemo {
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
