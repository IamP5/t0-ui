import { Component } from '@angular/core';
import { LucideSearch } from '@lucide/angular';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group/input-group';
import { Kbd } from '@/components/ui/kbd/kbd';

@Component({
  selector: 'docs-input-group-kbd-demo',
  imports: [InputGroup, InputGroupAddon, InputGroupInput, Kbd, LucideSearch],
  template: `
    <div t0InputGroup class="max-w-sm">
      <input t0InputGroupInput aria-label="Search" placeholder="Search..." />
      <div t0InputGroupAddon>
        <svg lucideSearch class="text-muted-foreground" />
      </div>
      <div t0InputGroupAddon align="inline-end">
        <kbd t0Kbd>⌘K</kbd>
      </div>
    </div>
  `,
})
export class InputGroupKbdDemo {}
