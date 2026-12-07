import { Component } from '@angular/core';
import { LucideSearch } from '@lucide/angular';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group/input-group';

@Component({
  selector: 'docs-input-group-demo',
  imports: [InputGroup, InputGroupAddon, InputGroupInput, LucideSearch],
  template: `
    <div t0InputGroup class="max-w-xs">
      <input t0InputGroupInput aria-label="Search" placeholder="Search..." />
      <div t0InputGroupAddon><svg lucideSearch /></div>
      <div t0InputGroupAddon align="inline-end">12 results</div>
    </div>
  `,
})
export class InputGroupDemo {}
