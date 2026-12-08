import { Component } from '@angular/core';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group/toggle-group';

@Component({
  selector: 'docs-toggle-group-spacing-demo',
  imports: [ToggleGroup, ToggleGroupItem],
  template: `
    <div t0ToggleGroup size="sm" [defaultValue]="['top']" variant="outline" spacing="2" aria-label="Position">
      <button t0ToggleGroupItem value="top" aria-label="Toggle top">Top</button>
      <button t0ToggleGroupItem value="bottom" aria-label="Toggle bottom">Bottom</button>
      <button t0ToggleGroupItem value="left" aria-label="Toggle left">Left</button>
      <button t0ToggleGroupItem value="right" aria-label="Toggle right">Right</button>
    </div>
  `,
})
export class ToggleGroupSpacingDemo {}
