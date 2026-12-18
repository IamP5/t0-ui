import { Component, signal } from '@angular/core';
import { LucideArchive } from '@lucide/angular';
import { HoldToConfirm, HoldToConfirmProgress } from '@/components/ui/hold-to-confirm/hold-to-confirm';

@Component({
  selector: 'docs-hold-to-confirm-lab',
  imports: [HoldToConfirm, HoldToConfirmProgress, LucideArchive],
  template: `
    <div class="flex flex-col items-start gap-6 text-sm">
      <p aria-live="polite">Last: {{ last() }}</p>

      <div class="flex flex-wrap items-center gap-4">
        @for (variant of variants; track variant) {
          <div t0HoldToConfirm [variant]="variant" (confirm)="last.set(variant + ' confirmed')">
            <span t0HoldToConfirmProgress></span>
            Hold to run {{ variant }}
          </div>
        }
      </div>

      <div class="flex flex-wrap items-center gap-4">
        @for (variant of variants; track variant) {
          <div t0HoldToConfirm [variant]="variant" (confirm)="last.set(variant + ' ring confirmed')">
            <span t0HoldToConfirmProgress variant="ring" data-icon="inline-start"></span>
            Ring for {{ variant }}
          </div>
        }
      </div>

      <div class="flex flex-wrap items-center gap-4">
        @for (size of sizes; track size) {
          <div t0HoldToConfirm [size]="size" (confirm)="last.set(size + ' confirmed')">
            <span t0HoldToConfirmProgress></span>
            <svg lucideArchive data-icon="inline-start" />
            Hold to store {{ size }}
          </div>
        }
      </div>

      <div class="flex flex-wrap items-center gap-4">
        <div t0HoldToConfirm variant="outline" [duration]="3000" (confirm)="last.set('slow confirmed')">
          <span t0HoldToConfirmProgress></span>
          Hold for three seconds
        </div>
        <div t0HoldToConfirm disabled><span t0HoldToConfirmProgress></span> Not available</div>
        <div t0HoldToConfirm variant="outline" (confirm)="last.set('plain confirmed')">No progress shown</div>
        <div t0HoldToConfirm variant="outline" (confirm)="last.set('own color confirmed')">
          <span t0HoldToConfirmProgress class="group-data-holding/button:bg-primary/25"></span>
          Color of its own
        </div>
        <div t0HoldToConfirm dir="rtl" lang="ar" (confirm)="last.set('rtl confirmed')">
          <span t0HoldToConfirmProgress></span>
          اضغط مطولا للحذف
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-4">
        @for (variant of variants; track variant) {
          <div t0HoldToConfirm [variant]="variant" haptics [confirmedLabel]="'Done: ' + variant" (confirm)="last.set(variant + ' done')">
            <span t0HoldToConfirmProgress></span>
            Hold to finish {{ variant }}
          </div>
        }
      </div>

      <div class="w-72 rounded-lg border p-3">
        <div t0HoldToConfirm class="w-full" (confirm)="last.set('wide confirmed')">
          <span t0HoldToConfirmProgress></span>
          Hold to reset
        </div>
      </div>
    </div>
  `,
})
export class HoldToConfirmLab {
  protected readonly variants = ['destructive', 'secondary', 'outline'] as const;
  protected readonly sizes = ['xs', 'sm', 'default', 'lg'] as const;
  protected readonly last = signal('nothing yet');
}
