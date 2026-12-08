import { Component } from '@angular/core';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group/toggle-group';

@Component({
  selector: 'docs-toggle-group-outline-demo',
  imports: [ToggleGroup, ToggleGroupItem],
  template: `
    <div t0ToggleGroup variant="outline" [defaultValue]="['all']" aria-label="Call filter">
      <button t0ToggleGroupItem value="all" aria-label="Toggle all">All</button>
      <button t0ToggleGroupItem value="missed" aria-label="Toggle missed">Missed</button>
    </div>
  `,
})
export class ToggleGroupOutlineDemo {}
