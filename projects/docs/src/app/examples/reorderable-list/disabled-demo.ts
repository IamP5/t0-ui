import { Component, signal } from '@angular/core';
import { LucideGripVertical, LucideLock } from '@lucide/angular';
import { ItemContent, ItemTitle } from '@/components/ui/item/item';
import { ReorderableHandle, ReorderableItem, ReorderableList } from '@/components/ui/reorderable-list/reorderable-list';

@Component({
  selector: 'docs-reorderable-list-disabled-demo',
  imports: [ItemContent, ItemTitle, LucideGripVertical, LucideLock, ReorderableHandle, ReorderableItem, ReorderableList],
  template: `
    <ul t0ReorderableList #list="t0ReorderableList" aria-label="Form fields" class="w-full max-w-sm" [(order)]="fields">
      @for (field of list.items(); track field.id) {
        <li t0ReorderableItem [value]="field.id" [disabled]="field.locked">
          <button t0ReorderableHandle [attr.aria-label]="'Reorder ' + field.name">
            @if (field.locked) {
              <svg lucideLock />
            } @else {
              <svg lucideGripVertical />
            }
          </button>
          <div t0ItemContent><div t0ItemTitle>{{ field.name }}</div></div>
        </li>
      }
    </ul>
  `,
})
export class ReorderableListDisabledDemo {
  protected readonly fields = signal([
    { id: 1, name: 'Email', locked: true },
    { id: 2, name: 'Full name', locked: false },
    { id: 3, name: 'Company', locked: false },
  ]);
}
