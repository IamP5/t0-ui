import { Component } from '@angular/core';
import { LucideFileCode, LucideFileText, LucideTable, LucideX } from '@lucide/angular';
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

type Item =
  | { readonly name: string; readonly meta: string; readonly icon: 'file-text' | 'table' | 'file-code' }
  | { readonly name: string; readonly meta: string; readonly src: string };

@Component({
  selector: 'docs-attachment-group-demo',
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
    LucideFileText,
    LucideTable,
    LucideX,
  ],
  template: `
    <div class="mx-auto w-full max-w-sm py-12">
      <div t0AttachmentGroup class="w-full">
        @for (item of items; track item.name) {
          <div t0Attachment class="w-64">
            @if ('src' in item) {
              <div t0AttachmentMedia variant="image">
                <img [src]="item.src" [alt]="item.name" />
              </div>
            } @else {
              <div t0AttachmentMedia>
                @switch (item.icon) {
                  @case ('file-text') {
                    <svg lucideFileText />
                  }
                  @case ('table') {
                    <svg lucideTable />
                  }
                  @case ('file-code') {
                    <svg lucideFileCode />
                  }
                }
              </div>
            }
            <div t0AttachmentContent>
              <span t0AttachmentTitle>{{ item.name }}</span>
              <span t0AttachmentDescription>{{ item.meta }}</span>
            </div>
            <div t0AttachmentActions>
              <button
                t0AttachmentAction
                [attr.aria-label]="'Remove ' + item.name"
                [attr.data-agent-confirm]="'Removes ' + item.name + ' from the message'"
              >
                <svg lucideX />
              </button>
            </div>
          </div>
        }
      </div>
    </div>
  `,
})
export class AttachmentGroupDemo {
  protected readonly items: readonly Item[] = [
    { name: 'briefing-notes.pdf', meta: 'PDF · 1.4 MB', icon: 'file-text' },
    {
      name: 'workspace.png',
      meta: 'PNG · 820 KB',
      src: 'https://images.unsplash.com/photo-1497366754035-f200968a6e72?w=900&auto=format&fit=crop&q=80',
    },
    { name: 'customers.csv', meta: 'CSV · 18 KB', icon: 'table' },
    { name: 'renderer.tsx', meta: 'TSX · 12 KB', icon: 'file-code' },
  ];
}
