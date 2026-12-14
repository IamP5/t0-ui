import { Component } from '@angular/core';
import { LucideCheck } from '@lucide/angular';
import { Chip, ChipGroup } from '@/components/ui/chip-group/chip-group';

@Component({
  selector: 'docs-chip-group-disabled-demo',
  imports: [Chip, ChipGroup, LucideCheck],
  template: `
    <div class="flex flex-col items-center gap-4">
      <div t0ChipGroup multiple [defaultValue]="['small']" aria-label="Size">
        <button t0Chip value="small"><svg lucideCheck data-show="selected" /> Small</button>
        <button t0Chip value="medium"><svg lucideCheck data-show="selected" /> Medium</button>
        <button t0Chip value="large" disabled><svg lucideCheck data-show="selected" /> Sold out</button>
      </div>
      <div t0ChipGroup multiple disabled [defaultValue]="['cotton']" aria-label="Fabric">
        <button t0Chip value="cotton"><svg lucideCheck data-show="selected" /> Cotton</button>
        <button t0Chip value="linen"><svg lucideCheck data-show="selected" /> Linen</button>
      </div>
    </div>
  `,
})
export class ChipGroupDisabledDemo {}
