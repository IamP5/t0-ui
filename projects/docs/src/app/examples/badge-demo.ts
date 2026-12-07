import { Component } from '@angular/core';
import { Badge } from '@/components/ui/badge/badge';

@Component({
  selector: 'docs-badge-demo',
  imports: [Badge],
  template: `
    <div class="flex w-full flex-wrap justify-center gap-2">
      <span t0Badge>Badge</span>
      <span t0Badge variant="secondary">Secondary</span>
      <span t0Badge variant="destructive">Destructive</span>
      <span t0Badge variant="outline">Outline</span>
    </div>
  `,
})
export class BadgeDemo {}
