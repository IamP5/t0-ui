import { Component } from '@angular/core';
import { LucideCheck } from '@lucide/angular';
import { Chip, ChipGroup } from '@/components/ui/chip-group/chip-group';

@Component({
  selector: 'docs-chip-group-demo',
  imports: [Chip, ChipGroup, LucideCheck],
  template: `
    <div t0ChipGroup multiple [defaultValue]="['design', 'motion']" aria-label="Topics" class="max-w-sm justify-center">
      @for (topic of topics; track topic.value) {
        <button t0Chip [value]="topic.value"><svg lucideCheck data-show="selected" /> {{ topic.label }}</button>
      }
    </div>
  `,
})
export class ChipGroupDemo {
  protected readonly topics = [
    { value: 'design', label: 'Design' },
    { value: 'engineering', label: 'Engineering' },
    { value: 'motion', label: 'Motion' },
    { value: 'accessibility', label: 'Accessibility' },
    { value: 'typography', label: 'Typography' },
    { value: 'color', label: 'Color' },
  ];
}
