import { Component } from '@angular/core';
import { LucideArrowUpRight, LucideCheck } from '@lucide/angular';
import { Badge, BadgeLink } from '@/components/ui/badge/badge';

@Component({
  selector: 'docs-badge-lab',
  imports: [Badge, BadgeLink, LucideArrowUpRight, LucideCheck],
  template: `
    <div class="flex flex-col gap-4">
      <div class="flex flex-wrap items-center gap-2">
        @for (variant of variants; track variant) {
          <span t0Badge [variant]="variant">{{ variant }}</span>
        }
      </div>
      <div class="flex flex-wrap items-center gap-2">
        @for (variant of variants; track variant) {
          <a t0BadgeLink [variant]="variant" href="/components/badge">Visit {{ variant }}</a>
        }
      </div>
      <div class="flex flex-wrap items-center gap-2">
        @for (variant of variants; track variant) {
          <span t0Badge [variant]="variant"><svg lucideCheck data-icon="inline-start" /> {{ variant }}</span>
        }
      </div>
      <div class="flex flex-wrap items-center gap-2">
        @for (variant of variants; track variant) {
          <a t0BadgeLink [variant]="variant" href="/components/badge">
            Open {{ variant }} <svg lucideArrowUpRight data-icon="inline-end" class="rtl:-scale-x-100" />
          </a>
        }
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <span t0Badge class="h-5 min-w-5 rounded-full px-1 tabular-nums">8</span>
        <span t0Badge variant="destructive" class="h-5 min-w-5 rounded-full px-1 tabular-nums">99</span>
        <span t0Badge variant="outline" class="h-5 min-w-5 rounded-full px-1 tabular-nums">20+</span>
        <a t0BadgeLink variant="outline" href="/components/badge" aria-invalid="true">Invalid</a>
      </div>
    </div>
  `,
})
export class BadgeLab {
  protected readonly variants = ['default', 'secondary', 'destructive', 'outline', 'ghost', 'link'] as const;
}
