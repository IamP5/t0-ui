import { Component } from '@angular/core';
import { Badge } from '@/components/ui/badge/badge';

@Component({
  selector: 'docs-badge-lab',
  imports: [Badge],
  template: `
    <div class="flex flex-wrap gap-2">
      <span t0Badge>Default</span>
      <span t0Badge variant="secondary">Secondary</span>
      <span t0Badge variant="destructive">Destructive</span>
      <span t0Badge variant="outline">Outline</span>
      <span t0Badge variant="ghost">Ghost</span>
      <a t0Badge variant="link" href="/components/badge">Link</a>
    </div>
  `,
})
export class BadgeLab {}
