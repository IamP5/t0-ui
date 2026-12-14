import { Component } from '@angular/core';
import { LucideCheck } from '@lucide/angular';
import { Chip, ChipGroup } from '@/components/ui/chip-group/chip-group';

@Component({
  selector: 'docs-chip-group-single-demo',
  imports: [Chip, ChipGroup, LucideCheck],
  template: `
    <div t0ChipGroup [defaultValue]="['open']" [deselectable]="false" aria-label="Status">
      <button t0Chip value="open"><svg lucideCheck data-show="selected" /> Open</button>
      <button t0Chip value="closed"><svg lucideCheck data-show="selected" /> Closed</button>
      <button t0Chip value="merged"><svg lucideCheck data-show="selected" /> Merged</button>
    </div>
  `,
})
export class ChipGroupSingleDemo {}
