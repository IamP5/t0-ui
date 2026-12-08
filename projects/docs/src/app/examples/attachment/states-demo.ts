import { Component } from '@angular/core';
import { LucideCheck, LucideClock, LucideFileText, LucideFileWarning, LucideRefreshCw, LucideX } from '@lucide/angular';
import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentMedia,
  AttachmentTitle,
} from '@/components/ui/attachment/attachment';
import { Spinner } from '@/components/ui/spinner/spinner';

// Upstream names two actions "Cancel upload" and "Retry upload". These name their file as well, so no
// two actions on the page share a name.
@Component({
  selector: 'docs-attachment-states-demo',
  imports: [
    Attachment,
    AttachmentAction,
    AttachmentActions,
    AttachmentContent,
    AttachmentDescription,
    AttachmentMedia,
    AttachmentTitle,
    LucideCheck,
    LucideClock,
    LucideFileText,
    LucideFileWarning,
    LucideRefreshCw,
    LucideX,
    Spinner,
  ],
  template: `
    <div class="mx-auto flex w-full max-w-sm flex-col gap-2 py-12">
      <div t0Attachment state="idle" class="w-full">
        <div t0AttachmentMedia>
          <svg lucideClock />
        </div>
        <div t0AttachmentContent>
          <span t0AttachmentTitle>selected-file.pdf</span>
          <span t0AttachmentDescription>Ready to upload</span>
        </div>
        <div t0AttachmentActions>
          <button
            t0AttachmentAction
            aria-label="Remove selected-file.pdf"
            data-agent-confirm="Removes selected-file.pdf from the message"
          >
            <svg lucideX />
          </button>
        </div>
      </div>
      <div t0Attachment state="uploading" class="w-full">
        <div t0AttachmentMedia>
          <svg t0Spinner />
        </div>
        <div t0AttachmentContent>
          <span t0AttachmentTitle>design-system.zip</span>
          <span t0AttachmentDescription>Uploading · 64%</span>
        </div>
        <div t0AttachmentActions>
          <button t0AttachmentAction aria-label="Cancel upload of design-system.zip">
            <svg lucideX />
          </button>
        </div>
      </div>
      <div t0Attachment state="processing" class="w-full">
        <div t0AttachmentMedia>
          <svg lucideFileText />
        </div>
        <div t0AttachmentContent>
          <span t0AttachmentTitle>market-research.pdf</span>
          <span t0AttachmentDescription>Processing document</span>
        </div>
        <div t0AttachmentActions>
          <button
            t0AttachmentAction
            aria-label="Remove market-research.pdf"
            data-agent-confirm="Removes market-research.pdf from the message"
          >
            <svg lucideX />
          </button>
        </div>
      </div>
      <div t0Attachment state="error" class="w-full">
        <div t0AttachmentMedia>
          <svg lucideFileWarning />
        </div>
        <div t0AttachmentContent>
          <span t0AttachmentTitle>financial-model.xlsx</span>
          <span t0AttachmentDescription>Upload failed. Try again.</span>
        </div>
        <div t0AttachmentActions>
          <button t0AttachmentAction aria-label="Retry upload of financial-model.xlsx">
            <svg lucideRefreshCw />
          </button>
          <button
            t0AttachmentAction
            aria-label="Remove financial-model.xlsx"
            data-agent-confirm="Removes financial-model.xlsx from the message"
          >
            <svg lucideX />
          </button>
        </div>
      </div>
      <div t0Attachment state="done" class="w-full">
        <div t0AttachmentMedia>
          <svg lucideCheck />
        </div>
        <div t0AttachmentContent>
          <span t0AttachmentTitle>uploaded-report.pdf</span>
          <span t0AttachmentDescription>Uploaded · 1.8 MB</span>
        </div>
        <div t0AttachmentActions>
          <button
            t0AttachmentAction
            aria-label="Remove uploaded-report.pdf"
            data-agent-confirm="Removes uploaded-report.pdf from the message"
          >
            <svg lucideX />
          </button>
        </div>
      </div>
    </div>
  `,
})
export class AttachmentStatesDemo {}
