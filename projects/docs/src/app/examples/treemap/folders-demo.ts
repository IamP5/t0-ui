import { Component, computed, signal, viewChild } from '@angular/core';
import { LucideFolder } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import { Treemap, TreemapButton, TreemapItem, TreemapLabel, TreemapValue } from '@/components/ui/treemap/treemap';

interface Entry {
  readonly name: string;
  readonly size: number;
  readonly entries?: readonly Entry[];
}

const PROJECT: Entry = {
  name: 'project',
  size: 640,
  entries: [
    {
      name: 'media',
      size: 310,
      entries: [
        { name: 'intro.mp4', size: 180 },
        { name: 'photos.zip', size: 90 },
        { name: 'cover.png', size: 40 },
      ],
    },
    {
      name: 'src',
      size: 170,
      entries: [
        { name: 'pages', size: 90, entries: [{ name: 'home.ts', size: 50 }, { name: 'about.ts', size: 40 }] },
        { name: 'theme.css', size: 50 },
        { name: 'main.ts', size: 30 },
      ],
    },
    { name: 'data.json', size: 110 },
    { name: 'todo.md', size: 50 },
  ],
};

@Component({
  selector: 'docs-treemap-folders-demo',
  imports: [Button, LucideFolder, Treemap, TreemapButton, TreemapItem, TreemapLabel, TreemapValue],
  template: `
    <div class="flex w-full max-w-md flex-col gap-3">
      <div class="flex items-center justify-between gap-3">
        <p class="truncate text-sm font-medium" aria-live="polite">{{ names() }}</p>
        <button t0Button variant="outline" size="sm" [disabled]="path().length === 1" focusableWhenDisabled (action)="back()">Back</button>
      </div>
      <ul t0Treemap [attr.aria-label]="'Files in ' + folder().name">
        @for (entry of folder().entries; track entry.name) {
          <li animate.leave="motion-leave" [t0TreemapItem]="entry.name" [value]="entry.size" [level]="entry.entries ? 3 : 1">
            @if (entry.entries) {
              <button t0TreemapButton (click)="open(entry)">
                <span t0TreemapLabel><svg lucideFolder class="me-1.5 inline size-3.5 align-[-0.125em]" />{{ entry.name }}</span>
                <span t0TreemapValue>{{ entry.size }} MB</span>
              </button>
            } @else {
              <span t0TreemapLabel>{{ entry.name }}</span>
              <span t0TreemapValue>{{ entry.size }} MB</span>
            }
          </li>
        }
      </ul>
    </div>
  `,
})
export class TreemapFoldersDemo {
  protected readonly path = signal<readonly Entry[]>([PROJECT]);
  protected readonly folder = computed(() => this.path().at(-1)!);
  protected readonly names = computed(() => this.path().map((entry) => entry.name).join(' / '));
  private readonly treemap = viewChild.required(Treemap);

  protected open(folder: Entry): void {
    this.path.update((path) => [...path, folder]);
  }

  protected back(): void {
    const from = this.folder().name;
    this.path.update((path) => path.slice(0, -1));
    this.treemap().focusItem(from);
  }
}
