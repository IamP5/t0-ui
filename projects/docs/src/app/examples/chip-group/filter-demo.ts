import { Component, computed, signal } from '@angular/core';
import { LucideCheck } from '@lucide/angular';
import { Chip, ChipGroup } from '@/components/ui/chip-group/chip-group';

@Component({
  selector: 'docs-chip-group-filter-demo',
  imports: [Chip, ChipGroup, LucideCheck],
  template: `
    <div class="flex w-full max-w-xs flex-col gap-4">
      <div t0ChipGroup multiple [(value)]="kinds" aria-label="Kind of file">
        <button t0Chip value="image"><svg lucideCheck data-show="selected" /> Images</button>
        <button t0Chip value="document"><svg lucideCheck data-show="selected" /> Documents</button>
        <button t0Chip value="video"><svg lucideCheck data-show="selected" /> Videos</button>
      </div>
      <ul class="flex min-h-32 flex-col gap-2 text-sm" aria-live="polite">
        @for (file of shown(); track file.name) {
          <li>{{ file.name }}</li>
        }
      </ul>
    </div>
  `,
})
export class ChipGroupFilterDemo {
  protected readonly kinds = signal<string[]>(['image']);
  protected readonly files = [
    { name: 'harbor.png', kind: 'image' },
    { name: 'contract.pdf', kind: 'document' },
    { name: 'launch.mp4', kind: 'video' },
    { name: 'portrait.jpg', kind: 'image' },
  ];
  // With no chip selected there is no filter.
  protected readonly shown = computed(() =>
    this.files.filter((file) => !this.kinds().length || this.kinds().includes(file.kind)),
  );
}
