import { Component, computed, signal } from '@angular/core';
import { SegmentedControl, SegmentedControlIndicator, SegmentedControlItem } from '@/components/ui/segmented-control/segmented-control';
import { Treemap, TreemapItem, TreemapLabel, TreemapValue, type TreemapLevel } from '@/components/ui/treemap/treemap';

const STORAGE: Readonly<Record<string, Readonly<Record<string, number>>>> = {
  laptop: { Photos: 148, Videos: 96, Apps: 71, System: 42, Music: 28, Other: 27 },
  phone: { Photos: 44, Videos: 23, Apps: 61, System: 18, Music: 34, Other: 12 },
};

@Component({
  selector: 'docs-treemap-demo',
  imports: [SegmentedControl, SegmentedControlIndicator, SegmentedControlItem, Treemap, TreemapItem, TreemapLabel, TreemapValue],
  template: `
    <div class="flex w-full max-w-md flex-col gap-3">
      <div class="flex items-center justify-between gap-3">
        <p class="text-sm font-medium" aria-live="polite">{{ total() }} GB used</p>
        <div t0SegmentedControl size="sm" [(value)]="device" aria-label="Device">
          <span t0SegmentedControlIndicator></span>
          <button t0SegmentedControlItem value="laptop">Laptop</button>
          <button t0SegmentedControlItem value="phone">Phone</button>
        </div>
      </div>
      <ul t0Treemap [attr.aria-label]="'Storage of the ' + device()">
        @for (kind of kinds(); track kind.name) {
          <li [t0TreemapItem]="kind.name" [value]="kind.size" [level]="kind.level">
            <span t0TreemapLabel>{{ kind.name }}</span>
            <span t0TreemapValue>{{ kind.size }} GB</span>
          </li>
        }
      </ul>
    </div>
  `,
})
export class TreemapDemo {
  protected readonly device = signal('laptop');
  protected readonly total = computed(() => this.kinds().reduce((sum, { size }) => sum + size, 0));
  protected readonly kinds = computed(() =>
    Object.entries(STORAGE[this.device()]!)
      .sort(([, a], [, b]) => b - a)
      // The largest kinds have the strongest color.
      .map(([name, size], at) => ({ name, size, level: Math.max(1, 4 - at) as TreemapLevel })),
  );
}
