import { Component, signal } from '@angular/core';
import { LucideArrowDown, LucideArrowUp, LucideArrowUpToLine, LucideEllipsis, LucideGripVertical } from '@lucide/angular';
import { Menu, MenuContent, MenuItem, MenuTrigger } from '@/components/ui/dropdown-menu/dropdown-menu';
import { ItemContent, ItemTitle } from '@/components/ui/item/item';
import { ReorderableHandle, ReorderableItem, ReorderableList } from '@/components/ui/reorderable-list/reorderable-list';
import { PopupLazy } from '@/lib/popup';

@Component({
  selector: 'docs-reorderable-list-menu-demo',
  imports: [
    ItemContent,
    ItemTitle,
    LucideArrowDown,
    LucideArrowUp,
    LucideArrowUpToLine,
    LucideEllipsis,
    LucideGripVertical,
    Menu,
    MenuContent,
    MenuItem,
    MenuTrigger,
    PopupLazy,
    ReorderableHandle,
    ReorderableItem,
    ReorderableList,
  ],
  template: `
    <ol t0ReorderableList #list="t0ReorderableList" aria-label="Steps" class="w-full max-w-sm" [(order)]="steps">
      @for (step of list.items(); track step) {
        <li t0ReorderableItem [value]="step" [label]="step">
          <button t0ReorderableHandle [attr.aria-label]="'Reorder ' + step"><svg lucideGripVertical /></button>
          <div t0ItemContent><div t0ItemTitle>{{ step }}</div></div>
          <ng-container t0Menu>
            <button t0MenuTrigger variant="ghost" size="icon-sm" [attr.aria-label]="'Actions for ' + step"><svg lucideEllipsis /></button>
            <div t0MenuContent align="end" class="w-40">
              <ng-container *t0PopupLazy>
                <div t0MenuItem value="top" [disabled]="$first" (select)="list.move(step, 0)"><svg lucideArrowUpToLine /> Move to top</div>
                <div t0MenuItem value="up" [disabled]="$first" (select)="list.move(step, $index - 1)"><svg lucideArrowUp /> Move up</div>
                <div t0MenuItem value="down" [disabled]="$last" (select)="list.move(step, $index + 1)"><svg lucideArrowDown /> Move down</div>
              </ng-container>
            </div>
          </ng-container>
        </li>
      }
    </ol>
  `,
})
export class ReorderableListMenuDemo {
  protected readonly steps = signal(['Preheat the oven', 'Mix the dough', 'Shape the loaf', 'Bake']);
}
