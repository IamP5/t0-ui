import { Component, input } from '@angular/core';
import { LucideEllipsis } from '@lucide/angular';
import { type Row } from '@tanstack/angular-table';
import {
  Menu,
  MenuContent,
  MenuItem,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuShortcut,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
} from '@/components/ui/dropdown-menu/dropdown-menu';
import { PopupLazy } from '@/lib/popup';
import { labels } from '../data/data';
import { type Task } from '../data/schema';
import { type TasksTableFeatures } from './data-table-features';

@Component({
  selector: 'docs-tasks-row-actions',
  imports: [
    LucideEllipsis,
    Menu,
    MenuContent,
    MenuItem,
    MenuRadioGroup,
    MenuRadioItem,
    MenuSeparator,
    MenuShortcut,
    MenuSub,
    MenuSubContent,
    MenuSubTrigger,
    MenuTrigger,
    PopupLazy,
  ],
  template: `
    <ng-container t0Menu>
      <button t0MenuTrigger variant="ghost" size="icon" class="size-8 data-open:bg-muted">
        <svg lucideEllipsis />
        <span class="sr-only">Open menu for {{ row().original.id }}</span>
      </button>
      <div t0MenuContent align="end" class="w-[160px]">
        <ng-container *t0PopupLazy>
          <div t0MenuItem>Edit</div>
          <div t0MenuItem>Make a copy</div>
          <div t0MenuItem>Favorite</div>
          <div t0MenuSeparator></div>
          <ng-container t0MenuSub>
            <div t0MenuSubTrigger>Labels</div>
            <div t0MenuSubContent>
              <ng-container *t0PopupLazy>
                <div t0MenuRadioGroup [value]="row().original.label">
                  @for (label of labels; track label.value) {
                    <div t0MenuRadioItem [value]="label.value">{{ label.label }}</div>
                  }
                </div>
              </ng-container>
            </div>
          </ng-container>
          <div t0MenuSeparator></div>
          <div t0MenuItem variant="destructive">
            Delete
            <span t0MenuShortcut>⌘⌫</span>
          </div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class DataTableRowActions {
  readonly row = input.required<Row<TasksTableFeatures, Task>>();

  protected readonly labels = labels;
}
