import { Component } from '@angular/core';
import { Treemap, TreemapItem, TreemapLabel, TreemapValue } from '@/components/ui/treemap/treemap';

@Component({
  selector: 'docs-treemap-demo',
  imports: [Treemap, TreemapItem, TreemapLabel, TreemapValue],
  template: `
    <div class="flex w-full max-w-md flex-col gap-3">
      <p class="text-sm font-medium">412 GB of 1 TB used</p>
      <ul t0Treemap aria-label="Storage by kind of file">
        @for (kind of kinds; track kind.name) {
          <li [t0TreemapItem]="kind.name" [value]="kind.size">
            <span t0TreemapLabel>{{ kind.name }}</span>
            <span t0TreemapValue>{{ kind.size }} GB</span>
          </li>
        }
      </ul>
    </div>
  `,
})
export class TreemapDemo {
  protected readonly kinds = [
    { name: 'Photos', size: 148 },
    { name: 'Videos', size: 96 },
    { name: 'Apps', size: 71 },
    { name: 'System', size: 42 },
    { name: 'Music', size: 28 },
    { name: 'Documents', size: 17 },
    { name: 'Mail', size: 10 },
  ];
}
