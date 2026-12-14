import { Component } from '@angular/core';
import { LucideBike, LucideBus, LucideCar, LucideCheck } from '@lucide/angular';
import { Chip, ChipGroup } from '@/components/ui/chip-group/chip-group';

@Component({
  selector: 'docs-chip-group-icons-demo',
  imports: [Chip, ChipGroup, LucideBike, LucideBus, LucideCar, LucideCheck],
  template: `
    <div t0ChipGroup multiple [defaultValue]="['bus']" aria-label="Transport">
      <button t0Chip value="car"><svg lucideCar data-show="idle" /><svg lucideCheck data-show="selected" /> Car</button>
      <button t0Chip value="bus"><svg lucideBus data-show="idle" /><svg lucideCheck data-show="selected" /> Bus</button>
      <button t0Chip value="bike"><svg lucideBike data-show="idle" /><svg lucideCheck data-show="selected" /> Bike</button>
    </div>
  `,
})
export class ChipGroupIconsDemo {}
