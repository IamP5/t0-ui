import { Component, input } from '@angular/core';
import { LucideArrowDown, LucideArrowUp, LucideChevronsUpDown, LucideEyeOff } from '@lucide/angular';
import { type CellData, type Column, type RowData } from '@tanstack/angular-table';
import type { ClassValue } from 'clsx';
import { Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger } from '@/components/ui/dropdown-menu/dropdown-menu';
import { PopupLazy } from '@/lib/popup';
import { cn } from '@/lib/utils';
import { type DataTableFeatures } from './data-table-features';

@Component({
  selector: 'app-data-table-column-header',
  imports: [Menu, MenuContent, MenuItem, MenuSeparator, MenuTrigger, PopupLazy, LucideArrowDown, LucideArrowUp, LucideChevronsUpDown, LucideEyeOff],
  template: `
    @if (!column().getCanSort()) {
      <div [class]="cn(userClass())">{{ title() }}</div>
    } @else {
      <div [class]="cn('flex items-center gap-2', userClass())">
        <ng-container t0Menu>
          <button t0MenuTrigger variant="ghost" size="sm" class="-ml-3 h-8">
            <span>{{ title() }}</span>
            @switch (column().getIsSorted()) {
              @case ('desc') {
                <svg lucideArrowDown />
              }
              @case ('asc') {
                <svg lucideArrowUp />
              }
              @default {
                <svg lucideChevronsUpDown />
              }
            }
          </button>
          <div t0MenuContent align="start">
            <ng-container *t0PopupLazy>
              <div t0MenuItem (select)="column().toggleSorting(false)"><svg lucideArrowUp /> Asc</div>
              <div t0MenuItem (select)="column().toggleSorting(true)"><svg lucideArrowDown /> Desc</div>
              <div t0MenuSeparator></div>
              <div t0MenuItem (select)="column().toggleVisibility(false)"><svg lucideEyeOff /> Hide</div>
            </ng-container>
          </div>
        </ng-container>
      </div>
    }
  `,
})
export class DataTableColumnHeader<TData extends RowData, TValue extends CellData> {
  readonly column = input.required<Column<DataTableFeatures, TData, TValue>>();
  readonly title = input.required<string>();
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly cn = cn;
}
