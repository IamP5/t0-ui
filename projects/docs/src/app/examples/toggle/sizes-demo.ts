import { Component } from '@angular/core';
import { Toggle } from '@/components/ui/toggle/toggle';

@Component({
  selector: 'docs-toggle-sizes-demo',
  imports: [Toggle],
  template: `
    <div class="flex flex-wrap items-center gap-2">
      <button t0Toggle variant="outline" aria-label="Toggle small" size="sm">Small</button>
      <button t0Toggle variant="outline" aria-label="Toggle default" size="default">Default</button>
      <button t0Toggle variant="outline" aria-label="Toggle large" size="lg">Large</button>
    </div>
  `,
})
export class ToggleSizesDemo {}
