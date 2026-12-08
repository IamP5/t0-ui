import { Component } from '@angular/core';
import { LucideBadgeCheck, LucideBookmark } from '@lucide/angular';
import { Badge } from '@/components/ui/badge/badge';

@Component({
  selector: 'docs-badge-icon-demo',
  imports: [Badge, LucideBadgeCheck, LucideBookmark],
  template: `
    <div class="flex flex-wrap gap-2">
      <span t0Badge variant="secondary">
        <svg lucideBadgeCheck data-icon="inline-start" />
        Verified
      </span>
      <span t0Badge variant="outline">
        Bookmark
        <svg lucideBookmark data-icon="inline-end" />
      </span>
    </div>
  `,
})
export class BadgeIconDemo {}
