import { Component, signal } from '@angular/core';
import {
  LucideArrowUpRight,
  LucideCheck,
  LucideClock,
  LucideDownload,
  LucideFileExclamationPoint,
  LucideFileText,
  LucideX,
} from '@lucide/angular';
import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentGroup,
  AttachmentMedia,
  AttachmentProgress,
  AttachmentTitle,
  AttachmentTrigger,
  type AttachmentOrientation,
  type AttachmentSize,
} from '@/components/ui/attachment/attachment';
import { Spinner } from '@/components/ui/spinner/spinner';

const SWATCH =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 40'%3E%3Crect width='40' height='40' fill='%23888'/%3E%3Ccircle cx='20' cy='16' r='7' fill='%23ddd'/%3E%3Crect x='7' y='26' width='26' height='14' rx='7' fill='%23ddd'/%3E%3C/svg%3E";

@Component({
  selector: 'docs-attachment-lab',
  imports: [
    Attachment,
    AttachmentAction,
    AttachmentActions,
    AttachmentContent,
    AttachmentDescription,
    AttachmentGroup,
    AttachmentMedia,
    AttachmentProgress,
    AttachmentTitle,
    AttachmentTrigger,
    LucideArrowUpRight,
    LucideCheck,
    LucideClock,
    LucideDownload,
    LucideFileExclamationPoint,
    LucideFileText,
    LucideX,
    Spinner,
  ],
  template: `
    <div class="flex w-full max-w-2xl flex-col gap-8">
      <div class="grid items-start gap-4 sm:grid-cols-2">
        @for (orientation of orientations; track orientation) {
          <div class="flex flex-col items-start gap-3">
            @for (size of sizes; track size) {
              <div t0Attachment [size]="size" [orientation]="orientation">
                <div t0AttachmentMedia><svg lucideFileText /></div>
                <div t0AttachmentContent>
                  <span t0AttachmentTitle>{{ size }} {{ orientation }}</span>
                  <span t0AttachmentDescription>PDF · 2 MB</span>
                </div>
                <div t0AttachmentActions>
                  <button t0AttachmentAction [aria-label]="'Remove ' + size + ' ' + orientation">
                    <svg lucideX />
                  </button>
                </div>
              </div>
            }
          </div>
        }
      </div>

      <div class="flex flex-col items-start gap-3">
        <div t0Attachment state="idle">
          <div t0AttachmentMedia><svg lucideClock /></div>
          <div t0AttachmentContent>
            <span t0AttachmentTitle>idle: a dashed border</span>
            <span t0AttachmentDescription>Waiting to upload</span>
          </div>
        </div>
        <div t0Attachment state="uploading">
          <div t0AttachmentMedia><svg t0Spinner /></div>
          <div t0AttachmentContent>
            <span t0AttachmentTitle>uploading: the title shimmers</span>
            <span t0AttachmentDescription>Uploading · 64%</span>
          </div>
        </div>
        <div t0Attachment state="processing">
          <div t0AttachmentMedia><svg lucideFileText /></div>
          <div t0AttachmentContent>
            <span t0AttachmentTitle>processing: the title shimmers</span>
            <span t0AttachmentDescription>Reading the pages</span>
          </div>
        </div>
        <div t0Attachment state="error">
          <div t0AttachmentMedia><svg lucideFileExclamationPoint /></div>
          <div t0AttachmentContent>
            <span t0AttachmentTitle>error: the destructive color</span>
            <span t0AttachmentDescription>The file is larger than 10 MB</span>
          </div>
        </div>
        <div t0Attachment state="done">
          <div t0AttachmentMedia><svg lucideCheck /></div>
          <div t0AttachmentContent>
            <span t0AttachmentTitle>done: the default state</span>
            <span t0AttachmentDescription>PDF · 2 MB</span>
          </div>
        </div>
      </div>

      <div class="flex flex-wrap items-start gap-3">
        @for (upload of progress; track upload.label) {
          <div t0Attachment state="uploading" [size]="upload.size" [orientation]="upload.orientation">
            <div t0AttachmentMedia><svg lucideFileText /></div>
            <div t0AttachmentContent>
              <span t0AttachmentTitle>{{ upload.label }}</span>
              <div t0AttachmentProgress [value]="upload.value" [attr.aria-label]="'Progress of ' + upload.label"></div>
            </div>
          </div>
        }
      </div>

      <div class="flex flex-wrap items-start gap-3">
        <div t0Attachment orientation="vertical">
          <div t0AttachmentMedia variant="image"><img [src]="swatch" alt="A done image" /></div>
          <div t0AttachmentContent>
            <span t0AttachmentTitle>image, done</span>
          </div>
        </div>
        <div t0Attachment orientation="vertical" state="uploading">
          <div t0AttachmentMedia variant="image"><img [src]="swatch" alt="An uploading image" /></div>
          <div t0AttachmentContent>
            <span t0AttachmentTitle>image, uploading</span>
          </div>
        </div>
        <div t0Attachment orientation="vertical">
          <div t0AttachmentMedia variant="image"><img [src]="swatch" alt="An image with no content" /></div>
        </div>
        <div t0Attachment orientation="vertical">
          <div t0AttachmentMedia><svg t0Spinner /></div>
          <div t0AttachmentContent>
            <span t0AttachmentTitle>a larger spinner</span>
          </div>
        </div>
        <div t0Attachment size="sm">
          <div t0AttachmentMedia variant="image"><img [src]="swatch" alt="A small image in a row" /></div>
          <div t0AttachmentContent>
            <span t0AttachmentTitle>image, sm, horizontal</span>
          </div>
        </div>
        <div t0Attachment>
          <div t0AttachmentMedia><svg lucideFileText class="size-6" /></div>
        </div>
      </div>

      <div class="flex flex-col items-start gap-3">
        <div t0Attachment>
          <div t0AttachmentMedia><svg lucideFileText /></div>
          <div t0AttachmentContent>
            <span t0AttachmentTitle>A trigger covers the attachment</span>
            <span t0AttachmentDescription>Pressed {{ presses() }} times</span>
          </div>
          <div t0AttachmentActions>
            <button
              t0AttachmentAction
              aria-label="Delete quarterly-report.pdf"
              data-agent-confirm="Deletes quarterly-report.pdf from the message"
              (action)="deletes.set(deletes() + 1)"
            >
              <svg lucideX />
            </button>
          </div>
          <button
            t0AttachmentTrigger
            aria-label="Preview quarterly-report.pdf"
            (action)="presses.set(presses() + 1)"
          ></button>
        </div>
        <div t0Attachment>
          <div t0AttachmentMedia><svg lucideArrowUpRight /></div>
          <div t0AttachmentContent>
            <span t0AttachmentTitle>A trigger on a link</span>
            <span t0AttachmentDescription>Deleted {{ deletes() }} times above</span>
          </div>
          <a t0AttachmentTrigger href="/components/attachment" aria-label="Go to the attachment page"></a>
        </div>
        <div t0Attachment>
          <div t0AttachmentMedia><svg lucideFileText /></div>
          <div t0AttachmentContent>
            <span t0AttachmentTitle>A disabled trigger</span>
          </div>
          <button t0AttachmentTrigger disabled aria-label="Unavailable archive.zip"></button>
        </div>
      </div>

      <div t0Attachment class="w-full">
        <div t0AttachmentMedia><svg lucideFileText /></div>
        <div t0AttachmentContent>
          <span t0AttachmentTitle>Actions take the variants and sizes of a button</span>
          <span t0AttachmentDescription>ghost and icon-xs unless told otherwise</span>
        </div>
        <div t0AttachmentActions class="gap-1">
          <button t0AttachmentAction variant="outline" size="icon-sm" aria-label="Download invoice.pdf">
            <svg lucideDownload />
          </button>
          <a t0AttachmentAction href="/components/button" aria-label="Read about buttons">
            <svg lucideArrowUpRight />
          </a>
          <button t0AttachmentAction variant="secondary" size="xs">Retry</button>
          <button t0AttachmentAction disabled aria-label="Share invoice.pdf">
            <svg lucideX />
          </button>
        </div>
      </div>

      <div t0AttachmentGroup class="max-w-sm gap-2">
        @for (name of scrolled; track name) {
          <div t0Attachment size="xs">
            <div t0AttachmentMedia><svg lucideFileText /></div>
            <div t0AttachmentContent>
              <span t0AttachmentTitle>{{ name }}</span>
            </div>
          </div>
        }
      </div>

      <div t0Attachment class="w-full rounded-none">
        <div t0AttachmentMedia class="rounded-full"><svg lucideFileText /></div>
        <div t0AttachmentContent class="leading-normal">
          <span t0AttachmentTitle class="font-semibold">User classes on every part</span>
          <span t0AttachmentDescription class="text-foreground">The description takes the text color</span>
        </div>
        <div t0AttachmentActions class="gap-2">
          <button t0AttachmentAction class="rounded-full" aria-label="Dismiss the last attachment">
            <svg lucideX />
          </button>
        </div>
      </div>
    </div>
  `,
})
export class AttachmentLab {
  protected readonly progress = [
    { label: 'progress, 0%', value: 0, size: 'default', orientation: 'horizontal' },
    { label: 'progress, 64%', value: 64, size: 'default', orientation: 'horizontal' },
    { label: 'progress, sm', value: 100, size: 'sm', orientation: 'horizontal' },
    { label: 'progress, xs', value: 32, size: 'xs', orientation: 'horizontal' },
    { label: 'progress, vertical', value: 48, size: 'default', orientation: 'vertical' },
  ] as const;
  protected readonly sizes: readonly AttachmentSize[] = ['default', 'sm', 'xs'];
  protected readonly orientations: readonly AttachmentOrientation[] = ['horizontal', 'vertical'];
  protected readonly scrolled = ['notes.md', 'budget.xlsx', 'roadmap.pdf', 'logo.svg', 'changelog.md', 'draft.docx'];
  protected readonly swatch = SWATCH;
  protected readonly presses = signal(0);
  protected readonly deletes = signal(0);
}
