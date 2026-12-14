import { Component, provideZonelessChangeDetection, signal, viewChild } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import {
  ReorderableHandle,
  ReorderableItem,
  ReorderableList,
  type ReorderableListOrderChange,
  type ReorderableListOrientation,
} from '@/components/ui/reorderable-list/reorderable-list';

const LETTERS = 'abcdefghijklmnopqrst';

/** Lists on a page, each in a box that can scroll, be dark and have a motion level of its own. */
@Component({
  selector: 'app-root',
  imports: [ReorderableHandle, ReorderableItem, ReorderableList],
  template: `
    <div class="p-10">
      <div id="box" class="w-80" [class]="box()" [attr.data-motion]="level()">
        <ul
          t0ReorderableList
          #list="t0ReorderableList"
          id="list"
          aria-label="Songs"
          [(order)]="order"
          [orientation]="orientation()"
          [disabled]="saving()"
          [class]="orientation() === 'grid' ? 'grid-cols-3' : ''"
          (beforeOrderChange)="changed($event)"
        >
          @for (song of list.items(); track song) {
            <li
              t0ReorderableItem
              [value]="song"
              [id]="song"
              [disabled]="song === locked()"
              class="h-12"
            >
              <button
                t0ReorderableHandle
                [id]="song + '-handle'"
                [attr.aria-label]="'Reorder ' + song"
              >
                =
              </button>
              {{ song }}
            </li>
          }
        </ul>
      </div>
      <button id="after">After</button>
    </div>
  `,
})
export class App {
  readonly order = signal([...'abcd']);
  readonly orientation = signal<ReorderableListOrientation>('vertical');
  readonly box = signal('');
  readonly level = signal<string | null>(null);
  readonly locked = signal('');
  readonly saving = signal(false);
  readonly list = viewChild.required<ReorderableList<string>>('list');
  readonly changes: string[] = [];
  refuse = false;

  constructor() {
    Object.assign(globalThis, { app: this });
  }

  /** More items than the box shows. */
  overflow(): void {
    this.order.set([...LETTERS]);
    this.box.set('h-60 overflow-x-hidden overflow-y-auto');
  }
  darken(): void {
    this.box.set('dark text-foreground');
  }
  changed(change: ReorderableListOrderChange<string>): void {
    this.changes.push(`${change.order.slice(0, 4).join('')}:${change.reason}:${change.source}`);
    if (this.refuse) change.cancel();
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
