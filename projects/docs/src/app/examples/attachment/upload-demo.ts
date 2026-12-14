import { Component, DestroyRef, inject, signal } from '@angular/core';
import { LucideFileText, LucideX } from '@lucide/angular';
import {
  Attachment,
  AttachmentAction,
  AttachmentActions,
  AttachmentContent,
  AttachmentDescription,
  AttachmentMedia,
  AttachmentProgress,
  AttachmentTitle,
} from '@/components/ui/attachment/attachment';
import { Button } from '@/components/ui/button/button';
import { Flip, FlipItem } from '@/lib/flip';
import { Presence, presenceList } from '@/lib/presence';

interface Upload {
  readonly name: string;
  readonly size: string;
  readonly progress: number;
  /** Set one step after the progress is 100, so the bar is seen to fill. */
  readonly done: boolean;
}

const FILES: readonly Upload[] = [
  { name: 'brand-guidelines.pdf', size: '4.2 MB', progress: 100, done: true },
  { name: 'launch-plan.docx', size: '860 KB', progress: 0, done: false },
  { name: 'audience-survey.csv', size: '1.3 MB', progress: 0, done: false },
  { name: 'press-release.md', size: '12 KB', progress: 0, done: false },
];
const STEP = 20;
const STEP_MS = 450;

@Component({
  selector: 'docs-attachment-upload-demo',
  imports: [
    Attachment,
    AttachmentAction,
    AttachmentActions,
    AttachmentContent,
    AttachmentDescription,
    AttachmentMedia,
    AttachmentProgress,
    AttachmentTitle,
    Button,
    Flip,
    FlipItem,
    LucideFileText,
    LucideX,
    Presence,
  ],
  template: `
    <div class="mx-auto flex min-h-96 w-full max-w-sm flex-col items-start gap-4 py-12">
      <button t0Button variant="outline" size="sm" [disabled]="uploads().length === files.length" focusableWhenDisabled (action)="attach()">
        Attach a file
      </button>
      <ul t0Flip aria-label="Attached files" class="flex w-full flex-col gap-2 outline-none">
        @for (row of rows(); track row.item.name) {
          <li
            class="motion-presence motion-fade motion-slide motion-slide-from-start"
            [t0FlipItem]="row.item.name"
            [t0Presence]="row.present"
            [presenceEnter]="row.added"
            (exited)="row.done()"
          >
            <div t0Attachment [state]="row.item.done ? 'done' : 'uploading'" class="w-full">
              <div t0AttachmentMedia>
                <svg lucideFileText />
              </div>
              <div t0AttachmentContent>
                <span t0AttachmentTitle>{{ row.item.name }}</span>
                <div class="motion-swap w-full align-top grid-cols-1 justify-items-stretch [--motion-swap-scale:1]">
                  <div
                    t0AttachmentProgress
                    [value]="row.item.progress"
                    [attr.aria-label]="'Upload of ' + row.item.name"
                    [attr.inert]="row.item.done ? '' : null"
                  ></div>
                  <span t0AttachmentDescription [attr.inert]="row.item.done ? null : ''">Uploaded · {{ row.item.size }}</span>
                </div>
              </div>
              <div t0AttachmentActions>
                <button
                  t0AttachmentAction
                  [attr.aria-label]="(row.item.done ? 'Remove ' : 'Cancel upload of ') + row.item.name"
                  [attr.data-agent-confirm]="'Removes ' + row.item.name + ' from the message'"
                  (action)="remove(row.item.name)"
                >
                  <svg lucideX />
                </button>
              </div>
            </div>
          </li>
        }
      </ul>
      <p role="status" class="sr-only">{{ news() }}</p>
    </div>
  `,
})
export class AttachmentUploadDemo {
  protected readonly files = FILES;
  protected readonly uploads = signal<readonly Upload[]>(FILES.slice(0, 1));
  protected readonly rows = presenceList(this.uploads, (upload) => upload.name);
  protected readonly news = signal('');

  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  protected attach(): void {
    const next = FILES.find((file) => !this.uploads().some((upload) => upload.name === file.name));
    if (!next) return;
    this.uploads.update((uploads) => [...uploads, next]);
    this.run();
  }

  protected remove(name: string): void {
    this.uploads.update((uploads) => uploads.filter((upload) => upload.name !== name));
  }

  // Stands in for a real upload: every file that is not done goes one step further.
  private run(): void {
    clearTimeout(this.timer);
    if (this.uploads().every((upload) => upload.done)) return;
    this.timer = setTimeout(() => {
      const before = this.uploads();
      const after = before.map((upload) =>
        upload.progress === 100 ? { ...upload, done: true } : { ...upload, progress: upload.progress + STEP },
      );
      this.uploads.set(after);
      const done = after.filter((upload, index) => upload.done && !before[index]!.done);
      if (done.length) this.news.set(done.map((upload) => upload.name).join(', ') + ' uploaded');
      this.run();
    }, STEP_MS);
  }
}
