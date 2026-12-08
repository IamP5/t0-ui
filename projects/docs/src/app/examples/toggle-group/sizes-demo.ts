import { Component } from '@angular/core';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group/toggle-group';

@Component({
  selector: 'docs-toggle-group-sizes-demo',
  imports: [ToggleGroup, ToggleGroupItem],
  template: `
    <div class="flex flex-col gap-4">
      <div t0ToggleGroup size="sm" [defaultValue]="['top']" variant="outline" aria-label="Small toggles">
        <button t0ToggleGroupItem value="top" aria-label="Toggle top small">Top</button>
        <button t0ToggleGroupItem value="bottom" aria-label="Toggle bottom small">Bottom</button>
        <button t0ToggleGroupItem value="left" aria-label="Toggle left small">Left</button>
        <button t0ToggleGroupItem value="right" aria-label="Toggle right small">Right</button>
      </div>
      <div t0ToggleGroup [defaultValue]="['top']" variant="outline" aria-label="Default toggles">
        <button t0ToggleGroupItem value="top" aria-label="Toggle top default">Top</button>
        <button t0ToggleGroupItem value="bottom" aria-label="Toggle bottom default">Bottom</button>
        <button t0ToggleGroupItem value="left" aria-label="Toggle left default">Left</button>
        <button t0ToggleGroupItem value="right" aria-label="Toggle right default">Right</button>
      </div>
    </div>
  `,
})
export class ToggleGroupSizesDemo {}
