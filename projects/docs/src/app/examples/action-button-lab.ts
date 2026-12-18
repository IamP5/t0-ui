import { Component, signal } from '@angular/core';
import { LucideDownload } from '@lucide/angular';
import { ActionButton } from '@/components/ui/action-button/action-button';

@Component({
  selector: 'docs-action-button-lab',
  imports: [ActionButton, LucideDownload],
  template: `
    <div class="flex flex-col items-start gap-6 text-sm">
      <p aria-live="polite">Last error: {{ last() }}</p>

      <div class="flex flex-wrap items-center gap-4">
        @for (variant of variants; track variant) {
          <button t0ActionButton [variant]="variant" (action)="$event.waitUntil(work(1000))">Save {{ variant }}</button>
        }
      </div>

      <div class="flex flex-wrap items-center gap-4">
        @for (size of sizes; track size) {
          <button t0ActionButton [size]="size" arrow (action)="$event.waitUntil(work(1000))">Size {{ size }}</button>
        }
        @for (size of iconSizes; track size) {
          <button t0ActionButton [size]="size" arrow [aria-label]="size + ' glyph'" (action)="$event.waitUntil(work(1000))"></button>
        }
      </div>

      <div class="flex flex-wrap items-center gap-4">
        <button t0ActionButton variant="outline" (action)="$event.waitUntil(work(1000))">
          <svg lucideDownload data-icon="inline-start" />
          Export
        </button>
        <button t0ActionButton stable pendingLabel="Uploading the file" successLabel="Done" (action)="$event.waitUntil(work(1000))">Keep the width</button>
        <button t0ActionButton resetAfter="0" successLabel="Archived" (action)="$event.waitUntil(work(800))">Archive for good</button>
        <button t0ActionButton variant="destructive" (action)="$event.waitUntil(fail())" (actionError)="last.set($any($event).message)">Always fails</button>
        <button t0ActionButton disabled>Not available</button>
        <button t0ActionButton dir="rtl" lang="ar" arrow pendingLabel="جارٍ الإرسال" successLabel="تم الإرسال" (action)="$event.waitUntil(work(1000))">إرسال</button>
      </div>
    </div>
  `,
})
export class ActionButtonLab {
  protected readonly variants = ['default', 'secondary', 'outline', 'ghost', 'destructive', 'link'] as const;
  protected readonly sizes = ['xs', 'sm', 'default', 'lg'] as const;
  protected readonly iconSizes = ['icon-xs', 'icon-sm', 'icon', 'icon-lg'] as const;
  protected readonly last = signal('none');

  protected work(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  protected fail(): Promise<void> {
    return new Promise((_, reject) => setTimeout(() => reject(new Error('refused')), 800));
  }
}
