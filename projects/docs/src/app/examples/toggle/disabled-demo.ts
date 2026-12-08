import { Component } from '@angular/core';
import { Toggle } from '@/components/ui/toggle/toggle';

// Upstream names the two toggles "Toggle disabled" and "Toggle disabled outline". The first name is part
// of the second, so an agent could not tell them apart (K5): the first is "Toggle disabled default" here.
@Component({
  selector: 'docs-toggle-disabled-demo',
  imports: [Toggle],
  template: `
    <div class="flex flex-wrap items-center gap-2">
      <button t0Toggle aria-label="Toggle disabled default" disabled>Disabled</button>
      <button t0Toggle variant="outline" aria-label="Toggle disabled outline" disabled>Disabled</button>
    </div>
  `,
})
export class ToggleDisabledDemo {}
