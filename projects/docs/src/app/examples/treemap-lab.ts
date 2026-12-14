import { Component, computed, signal } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { Treemap, TreemapButton, TreemapItem, TreemapLabel, TreemapValue, type TreemapColor, type TreemapLevel } from '@/components/ui/treemap/treemap';

@Component({
  selector: 'docs-treemap-lab',
  imports: [Button, Treemap, TreemapButton, TreemapItem, TreemapLabel, TreemapValue],
  template: `
    <div class="flex flex-col gap-8">
      <div class="flex flex-wrap gap-2">
        <button t0Button variant="secondary" (action)="turn.set(turn() + 1)">New values</button>
        <button t0Button variant="secondary" (action)="count.set(count() + 1)">One more</button>
        <button t0Button variant="secondary" (action)="count.set(count() - 1)">One less</button>
      </div>
      <ul t0Treemap aria-label="Values that change" class="max-w-md">
        @for (tile of tiles(); track tile.name) {
          <li [t0TreemapItem]="tile.name" [value]="tile.value"><button t0TreemapButton><span t0TreemapLabel>{{ tile.name }}</span><span t0TreemapValue>{{ tile.value }}</span></button></li>
        }
      </ul>
      <ul t0Treemap aria-label="Colors and levels" class="max-w-md aspect-auto h-56">
        @for (color of colors; track color) {
          @for (level of levels; track level) {
            <li [t0TreemapItem]="color + ' at ' + level" [value]="1" [color]="color || undefined" [level]="level"><span t0TreemapLabel>{{ color || 'p' }}.{{ level }}</span></li>
          }
        }
      </ul>
      <div dir="rtl">
        <ul t0Treemap aria-label="From right to left" class="max-w-md">
          @for (tile of tiles(); track tile.name) {
            <li [t0TreemapItem]="tile.name" [value]="tile.value" [color]="2"><span t0TreemapLabel>{{ tile.name }}</span><span t0TreemapValue>{{ tile.value }}</span></li>
          }
        </ul>
      </div>
      <ul t0Treemap aria-label="One tile" class="aspect-auto h-16 max-w-md"><li t0TreemapItem="all" value="1"><span t0TreemapLabel>A name that is far too long for the tile it is in and goes on</span></li></ul>
    </div>
  `,
})
export class TreemapLab {
  protected readonly turn = signal(0);
  protected readonly count = signal(9);
  protected readonly colors: readonly (TreemapColor | 0)[] = [0, 1, 2, 3, 4, 5];
  protected readonly levels: readonly TreemapLevel[] = [1, 2, 3, 4];
  protected readonly tiles = computed(() =>
    Array.from({ length: Math.max(0, this.count()) }, (_, at) => ({ name: 'Tile ' + (at + 1), value: 2 + ((at * 37 + this.turn() * 23) % 60) })),
  );
}
