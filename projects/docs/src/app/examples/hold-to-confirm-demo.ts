import { Component, signal } from '@angular/core';
import { LucideTrash2 } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import { HoldToConfirm, HoldToConfirmProgress } from '@/components/ui/hold-to-confirm/hold-to-confirm';

@Component({
  selector: 'docs-hold-to-confirm-demo',
  imports: [Button, HoldToConfirm, HoldToConfirmProgress, LucideTrash2],
  template: `
    <div class="flex flex-col items-center gap-4 text-sm">
      <p aria-live="polite">{{ files() ? files() + ' files in the trash' : 'The trash is empty' }}</p>
      <div
        t0HoldToConfirm
        confirmLabel="Delete all"
        question="Delete all files for good?"
        data-agent-confirm="Deletes every file in the trash for good"
        [disabled]="!files()"
        (confirm)="files.set(0)"
      >
        <span t0HoldToConfirmProgress></span>
        <svg lucideTrash2 data-icon="inline-start" />
        Hold to empty
      </div>
      <button t0Button variant="link" size="sm" (action)="files.set(12)">Put the files back</button>
    </div>
  `,
})
export class HoldToConfirmDemo {
  protected readonly files = signal(12);
}
