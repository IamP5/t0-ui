import { Component, signal } from '@angular/core';
import { LucideCopy, LucideFileSearch, LucideX } from '@lucide/angular';
import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentMedia,
  AttachmentTitle,
  AttachmentTrigger,
} from '@/components/ui/attachment/attachment';
import {
  Dialog,
  DialogBackdrop,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog/dialog';

// Upstream's "Copy link" action is named for its file here, so no two actions on the page share a name.
// The trigger opens the dialog through `open`: a `t0DialogTrigger` on the same button would give an agent
// two controls named "Preview research-summary.pdf". The title says "preview" to a screen reader, so the
// dialog's name is not part of the name of every control on the card.
@Component({
  selector: 'docs-attachment-trigger-demo',
  imports: [
    Attachment,
    AttachmentAction,
    AttachmentActions,
    AttachmentContent,
    AttachmentDescription,
    AttachmentMedia,
    AttachmentTitle,
    AttachmentTrigger,
    Dialog,
    DialogBackdrop,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    LucideCopy,
    LucideFileSearch,
    LucideX,
  ],
  template: `
    <div class="mx-auto w-full max-w-sm py-12">
      <ng-container t0Dialog [(open)]="open">
        <div t0Attachment class="w-full">
          <div t0AttachmentMedia>
            <svg lucideFileSearch />
          </div>
          <div t0AttachmentContent>
            <span t0AttachmentTitle>research-summary.pdf</span>
            <span t0AttachmentDescription>Open preview dialog</span>
          </div>
          <div t0AttachmentActions>
            <button t0AttachmentAction aria-label="Copy link to research-summary.pdf">
              <svg lucideCopy />
            </button>
            <button
              t0AttachmentAction
              aria-label="Remove research-summary.pdf"
              data-agent-confirm="Removes research-summary.pdf from the message"
            >
              <svg lucideX />
            </button>
          </div>
          <button
            t0AttachmentTrigger
            aria-label="Preview research-summary.pdf"
            aria-haspopup="dialog"
            (action)="open.set(true)"
          ></button>
        </div>
        <div t0DialogBackdrop></div>
        <div t0DialogContent class="sm:max-w-md">
          <div t0DialogHeader>
            <h2 t0DialogTitle>research-summary.pdf <span class="sr-only">preview</span></h2>
            <p t0DialogDescription>
              The attachment trigger fills the card and opens the dialog, while the actions stay independently
              clickable above it.
            </p>
          </div>
        </div>
      </ng-container>
    </div>
  `,
})
export class AttachmentTriggerDemo {
  protected readonly open = signal(false);
}
