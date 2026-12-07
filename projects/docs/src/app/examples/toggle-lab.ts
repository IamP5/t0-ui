import { Component } from '@angular/core';
import { LucideLetterB, LucideItalic, LucideUnderline } from '@lucide/angular';
import { Toggle } from '@/components/ui/toggle/toggle';

@Component({
  selector: 'docs-toggle-lab',
  imports: [LucideLetterB, LucideItalic, LucideUnderline, Toggle],
  template: `
    <div class="flex flex-col gap-4">
      @for (variant of variants; track variant) {
        <div class="flex flex-wrap items-center gap-2">
          @for (size of sizes; track size) {
            <button t0Toggle [variant]="variant" [size]="size">Off {{ variant }}-{{ size }}</button>
            <button t0Toggle [variant]="variant" [size]="size" defaultPressed>On {{ variant }}-{{ size }}</button>
          }
        </div>
      }
      <div class="flex flex-wrap items-center gap-2">
        @for (size of sizes; track size) {
          <button t0Toggle variant="outline" [size]="size" [attr.aria-label]="'Bold-' + size"><svg lucideLetterB /></button>
          <button t0Toggle variant="outline" [size]="size">
            <svg lucideItalic data-icon="inline-start" /> Italic-{{ size }}
          </button>
        }
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <button t0Toggle disabled>Disabled</button>
        <button t0Toggle variant="outline" disabled defaultPressed>Locked on</button>
        <button t0Toggle variant="outline" disabled focusableWhenDisabled>Focusable but unavailable</button>
        <button t0Toggle variant="outline" aria-invalid="true">Invalid</button>
        <button t0Toggle aria-label="Underline" [(pressed)]="underline">
          <svg lucideUnderline class="group-aria-pressed/toggle:stroke-3" />
        </button>
        <span class="text-sm text-muted-foreground">Underline is {{ underline ? 'on' : 'off' }}</span>
      </div>
    </div>
  `,
})
export class ToggleLab {
  protected readonly variants = ['default', 'outline'] as const;
  protected readonly sizes = ['sm', 'default', 'lg'] as const;
  protected underline = false;
}
