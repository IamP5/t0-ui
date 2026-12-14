import { Component, computed, provideZonelessChangeDetection, signal, viewChild } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { Treemap, TreemapButton, TreemapItem, TreemapLabel, TreemapValue } from '@/components/ui/treemap/treemap';

interface Tile {
  readonly name: string;
  readonly value: number;
}
const SPENDING: Readonly<Record<string, Readonly<Record<string, number>>>> = {
  spring: { Rent: 1200, Food: 640, Travel: 220, Health: 180, Books: 90 },
  summer: { Rent: 1200, Food: 520, Travel: 1480, Health: 60, Books: 160 },
};
const LEVELS: Readonly<Record<string, readonly Tile[]>> = {
  '': [
    { name: 'photos', value: 60 },
    { name: 'music', value: 25 },
    { name: 'mail', value: 15 },
  ],
  photos: [
    { name: 'beach', value: 30 },
    { name: 'city', value: 20 },
    { name: 'forest', value: 10 },
  ],
  music: [],
};

@Component({
  selector: 'app-root',
  imports: [Treemap, TreemapButton, TreemapItem, TreemapLabel, TreemapValue],
  template: `
    <div class="flex w-120 flex-col gap-10 px-2 py-10">
      <ul id="top" t0Treemap aria-label="Top">
        @for (tile of tiles(); track tile.name) {
          <li animate.leave="motion-leave" [id]="tile.name" [t0TreemapItem]="tile.name" [value]="tile.value"><span t0TreemapLabel>{{ tile.name }}</span><span t0TreemapValue>{{ tile.value }}</span></li>
        }
      </ul>
      <div class="w-60" [hidden]="closed()">
        <ul id="closed" t0Treemap aria-label="Closed" class="aspect-auto h-100">
          @for (tile of three; track tile.name) {
            <li [id]="'closed-' + tile.name" [t0TreemapItem]="tile.name" [value]="tile.value"></li>
          }
        </ul>
      </div>
      <div [style.width.px]="width()">
        <ul id="sized" t0Treemap aria-label="Sized" class="aspect-auto h-60">
          @for (tile of three; track tile.name) {
            <li [id]="'sized-' + tile.name" [t0TreemapItem]="tile.name" [value]="tile.value"><span t0TreemapLabel [id]="'label-' + tile.name">{{ tile.name }}</span></li>
          }
        </ul>
      </div>
      <button id="before" type="button" tabindex="0">Before</button>
      <ul id="drill" t0Treemap #drill="t0Treemap" aria-label="Files">
        @for (tile of level(); track tile.name) {
          <li animate.leave="motion-leave" [id]="tile.name + '-tile'" [t0TreemapItem]="tile.name" [value]="tile.value">
            <button t0TreemapButton [id]="tile.name + '-button'" (click)="open(tile.name)">
              <span t0TreemapLabel>{{ tile.name }}</span>
              <span t0TreemapValue>{{ tile.value }}</span>
            </button>
          </li>
        }
      </ul>
      <button id="back" type="button" tabindex="0" (click)="path.set('')">Back</button>
      <ul id="sorted" t0Treemap aria-label="Sorted">
        @for (tile of sorted(); track tile.name) {
          <li [id]="tile.name" [t0TreemapItem]="tile.name" [value]="tile.value"><button t0TreemapButton [id]="tile.name + '-press'"><span t0TreemapLabel>{{ tile.name }}</span></button></li>
        }
      </ul>
    </div>
    <div class="h-[200vh]"></div>
    <ul id="below" t0Treemap aria-label="Below" class="w-100">
      @for (tile of many; track tile.name) {
        <li [t0TreemapItem]="tile.name" [value]="tile.value"></li>
      }
    </ul>
    <div class="h-[50vh]"></div>
  `,
})
export class App {
  readonly three = LEVELS['']!;
  readonly many = Array.from({ length: 8 }, (_, at): Tile => ({ name: `many-${at}`, value: 20 - at }));
  readonly tiles = signal<readonly Tile[]>(['a', 'b', 'c', 'd', 'e'].map((name, at) => ({ name, value: 40 - 8 * at })));
  readonly period = signal('spring');
  /** From the largest to the smallest, so another period puts the tiles in another order. */
  readonly sorted = computed(() =>
    Object.entries(SPENDING[this.period()]!)
      .map(([name, value]): Tile => ({ name, value }))
      .sort((a, b) => b.value - a.value),
  );
  readonly closed = signal(true);
  readonly width = signal(600);
  readonly path = signal('');
  readonly level = computed(() => LEVELS[this.path()] ?? []);
  readonly drill = viewChild.required<Treemap>('drill');
  readonly opened: string[] = [];

  constructor() {
    Object.assign(globalThis, { app: this });
  }

  open(name: string): void {
    this.opened.push(name);
    if (LEVELS[name]) this.path.set(name);
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
