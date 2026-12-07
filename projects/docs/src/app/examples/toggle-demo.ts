import { Component } from '@angular/core';
import { LucideBookmark } from '@lucide/angular';
import { Toggle } from '@/components/ui/toggle/toggle';

@Component({
  selector: 'docs-toggle-demo',
  imports: [LucideBookmark, Toggle],
  template: `
    <button t0Toggle aria-label="Toggle bookmark" size="sm" variant="outline">
      <svg lucideBookmark class="group-aria-pressed/toggle:fill-foreground" />
      Bookmark
    </button>
  `,
})
export class ToggleDemo {}
