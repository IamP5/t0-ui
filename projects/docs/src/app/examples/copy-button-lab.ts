import { Component, signal } from '@angular/core';
import { CopyButton } from '@/components/ui/copy-button/copy-button';

@Component({
  selector: 'docs-copy-button-lab',
  imports: [CopyButton],
  template: `
    <div class="flex flex-col items-start gap-6 text-sm">
      <p aria-live="polite">Last: {{ last() }}</p>

      <div class="flex flex-wrap items-center gap-4">
        @for (variant of variants; track variant) {
          <button t0CopyButton [variant]="variant" [value]="variant" (copySuccess)="last.set($event)" (copyError)="last.set('refused')">Copy {{ variant }}</button>
        }
      </div>

      <div class="flex flex-wrap items-center gap-4">
        @for (size of sizes; track size) {
          <button t0CopyButton [size]="size" [value]="size" (copySuccess)="last.set($event)">Size {{ size }}</button>
        }
        @for (size of iconSizes; track size) {
          <button t0CopyButton [size]="size" [value]="size" [aria-label]="size + ' glyph'" (copySuccess)="last.set($event)"></button>
        }
      </div>

      <div class="flex flex-wrap items-center gap-4">
        <button t0CopyButton stable value="stable">Keep the width</button>
        <button t0CopyButton value="own label" copiedLabel="On the clipboard">Take a short one</button>
        <button t0CopyButton value="own color" class="data-copied:text-primary">Color the check</button>
        <button t0CopyButton value="off" disabled>Not available</button>
        <button t0CopyButton value="نص" dir="rtl" lang="ar" copiedLabel="تم النسخ">نسخ الرابط</button>
      </div>
    </div>
  `,
})
export class CopyButtonLab {
  protected readonly variants = ['default', 'secondary', 'outline', 'ghost', 'destructive', 'link'] as const;
  protected readonly sizes = ['xs', 'sm', 'default', 'lg'] as const;
  protected readonly iconSizes = ['icon-xs', 'icon-sm', 'icon', 'icon-lg'] as const;
  protected readonly last = signal('nothing yet');
}
