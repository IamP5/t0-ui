import { Component, computed, signal } from '@angular/core';
import { LucideGripVertical } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import { ItemContent, ItemDescription, ItemTitle } from '@/components/ui/item/item';
import { ReorderableHandle, ReorderableItem, ReorderableList } from '@/components/ui/reorderable-list/reorderable-list';

@Component({
  selector: 'docs-reorderable-list-lab',
  imports: [Button, ItemContent, ItemDescription, ItemTitle, LucideGripVertical, ReorderableHandle, ReorderableItem, ReorderableList],
  template: `
    <div class="flex w-full max-w-sm flex-col gap-6">
      <div class="flex flex-col gap-2">
        <ul t0ReorderableList #tasks="t0ReorderableList" aria-label="Tasks" [disabled]="locked()" [(order)]="names">
          @for (name of tasks.items(); track name) {
            <li t0ReorderableItem [value]="name">
              <button t0ReorderableHandle [attr.aria-label]="'Reorder ' + name"><svg lucideGripVertical /></button>
              <div t0ItemContent><div t0ItemTitle>{{ name }}</div></div>
            </li>
          }
        </ul>
        <div class="flex flex-wrap gap-2">
          <button t0Button variant="outline" size="sm" (action)="add()">Add a task</button>
          <button t0Button variant="outline" size="sm" (action)="names.set(names().slice(1))">Remove the first</button>
          <button t0Button variant="outline" size="sm" (action)="names.set(reversed())">Turn the order around</button>
          <button t0Button variant="outline" size="sm" (action)="locked.set(!locked())">{{ locked() ? 'Unlock' : 'Lock' }} the list</button>
        </div>
      </div>

      <ul t0ReorderableList #sizes="t0ReorderableList" aria-label="Sizes and variants" [(order)]="looks">
        @for (look of sizes.items(); track look.id) {
          <li t0ReorderableItem [value]="look.id" [label]="look.id" [variant]="look.variant" [size]="look.size" [disabled]="look.locked">
            <button t0ReorderableHandle [size]="look.size === 'xs' ? 'icon-xs' : 'icon-sm'" [attr.aria-label]="'Reorder ' + look.id"><svg lucideGripVertical /></button>
            <div t0ItemContent>
              <div t0ItemTitle>{{ look.id }}</div>
              <p t0ItemDescription>{{ look.text }}</p>
            </div>
          </li>
        }
      </ul>

      <div t0ReorderableList #days="t0ReorderableList" orientation="horizontal" aria-label="Days" [(order)]="week">
        @for (day of days.items(); track day) {
          <div t0ReorderableItem [value]="day" class="p-0">
            <button t0ReorderableHandle size="sm" class="rounded-[inherit]" [attr.aria-label]="'Reorder ' + day">{{ day }}</button>
          </div>
        }
      </div>

      <ul t0ReorderableList #tiles="t0ReorderableList" orientation="grid" aria-label="Numbers" class="grid-cols-4" [(order)]="numbers">
        @for (number of tiles.items(); track number) {
          <li t0ReorderableItem [value]="number" class="justify-between">
            {{ number }}
            <button t0ReorderableHandle size="icon-xs" [attr.aria-label]="'Reorder number ' + number"><svg lucideGripVertical /></button>
          </li>
        }
      </ul>
    </div>
  `,
})
export class ReorderableListLab {
  protected readonly locked = signal(false);
  protected readonly names = signal(['Write the brief', 'Book a room', 'Invite the team']);
  protected readonly reversed = computed(() => [...this.names()].reverse());
  protected readonly looks = signal([
    { id: 'Default size', text: 'With an outline', variant: 'outline' as const, size: 'default' as const, locked: false },
    { id: 'Extra small size', text: 'With an outline', variant: 'outline' as const, size: 'xs' as const, locked: false },
    { id: 'No outline', text: 'It has the color of the page', variant: 'default' as const, size: 'sm' as const, locked: false },
    { id: 'Locked item', text: 'Others move past it', variant: 'outline' as const, size: 'sm' as const, locked: true },
  ]);
  protected readonly week = signal(['Mon', 'Tue', 'Wed', 'Thu']);
  protected readonly numbers = signal([1, 2, 3, 4, 5, 6, 7, 8]);
  #added = 0;

  protected add(): void {
    const name = `New task ${++this.#added}`;
    this.names.update((names) => [name, ...names]);
  }
}
