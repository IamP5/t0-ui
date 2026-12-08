import { Component } from '@angular/core';
import { LucideSearch } from '@lucide/angular';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group/input-group';
import { Kbd } from '@/components/ui/kbd/kbd';

@Component({
  selector: 'docs-kbd-input-group-demo',
  imports: [InputGroup, InputGroupAddon, InputGroupInput, Kbd, LucideSearch],
  template: `
    <div class="flex w-full max-w-xs flex-col gap-6">
      <div t0InputGroup>
        <input t0InputGroupInput aria-label="Search" placeholder="Search..." />
        <div t0InputGroupAddon>
          <svg lucideSearch />
        </div>
        <div t0InputGroupAddon align="inline-end">
          <kbd t0Kbd>⌘</kbd>
          <kbd t0Kbd>K</kbd>
        </div>
      </div>
    </div>
  `,
})
export class KbdInputGroupDemo {}
