import { Component, computed, input } from '@angular/core';
import { LucideCheck, LucideCirclePlus, LucideDynamicIcon } from '@lucide/angular';
import { type CellData, type Column, type RowData } from '@tanstack/angular-table';
import { Badge } from '@/components/ui/badge/badge';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from '@/components/ui/command/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover/popover';
import { Separator } from '@/components/ui/separator/separator';
import { PopupLazy } from '@/lib/popup';
import { cn } from '@/lib/utils';
import { type Option } from '../data/data';
import { type TasksTableFeatures } from './data-table-features';

@Component({
  selector: 'docs-tasks-faceted-filter',
  imports: [
    Badge,
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
    CommandSeparator,
    LucideCheck,
    LucideCirclePlus,
    LucideDynamicIcon,
    Popover,
    PopoverContent,
    PopoverTrigger,
    PopupLazy,
    Separator,
  ],
  host: { class: 'contents' },
  template: `
    <ng-container t0Popover>
      <!-- The column header beside it is named by the same title, so this one says what it does. -->
      <button t0PopoverTrigger variant="outline" size="sm" class="h-8 border-dashed" [attr.aria-label]="'Filter by ' + title()">
        <svg lucideCirclePlus />
        {{ title() }}
        @if (selectedValues().size > 0) {
          <div t0Separator orientation="vertical" class="mx-2 h-4"></div>
          <span t0Badge variant="secondary" class="rounded-sm px-1 font-normal lg:hidden">{{ selectedValues().size }}</span>
          <div class="hidden gap-1 lg:flex">
            @if (selectedValues().size > 2) {
              <span t0Badge variant="secondary" class="rounded-sm px-1 font-normal">{{ selectedValues().size }} selected</span>
            } @else {
              @for (option of options(); track option.value) {
                @if (selectedValues().has(option.value)) {
                  <span t0Badge variant="secondary" class="rounded-sm px-1 font-normal">{{ option.label }}</span>
                }
              }
            }
          </div>
        }
      </button>
      <div t0PopoverContent class="w-[200px] p-0" align="start">
        <ng-container *t0PopupLazy>
          <div t0Command>
            <div t0CommandInput [placeholder]="title() ?? ''"></div>
            <div t0CommandList>
              <div t0CommandEmpty>No results found.</div>
              <div t0CommandGroup>
                @for (option of options(); track option.value) {
                  <div t0CommandItem [value]="option.value" [label]="option.label" (select)="toggle(option.value)">
                    <div
                      [class]="
                        cn(
                          'flex size-4 items-center justify-center rounded-[4px] border',
                          selectedValues().has(option.value)
                            ? 'border-primary bg-primary text-primary-foreground'
                            : 'border-input [&_svg]:invisible'
                        )
                      "
                    >
                      <svg lucideCheck class="size-3.5 text-primary-foreground" />
                    </div>
                    @if (option.icon) {
                      <svg [lucideIcon]="option.icon" class="size-4 text-muted-foreground" />
                    }
                    <span>{{ option.label }}</span>
                    @if (facets()?.get(option.value)) {
                      <span class="ml-auto flex size-4 items-center justify-center font-mono text-xs text-muted-foreground">
                        {{ facets()?.get(option.value) }}
                      </span>
                    }
                  </div>
                }
              </div>
              @if (selectedValues().size > 0) {
                <div t0CommandSeparator></div>
                <div t0CommandGroup>
                  <div t0CommandItem value="clear" class="justify-center text-center" (select)="column()?.setFilterValue(undefined)">
                    Clear filters
                  </div>
                </div>
              }
            </div>
          </div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class DataTableFacetedFilter<TData extends RowData, TValue extends CellData> {
  readonly column = input<Column<TasksTableFeatures, TData, TValue>>();
  readonly title = input<string>();
  readonly options = input.required<Option[]>();

  protected readonly cn = cn;
  protected readonly facets = computed(() => this.column()?.getFacetedUniqueValues());
  protected readonly selectedValues = computed(() => new Set(this.column()?.getFilterValue() as string[] | undefined));

  protected toggle(value: string): void {
    const selectedValues = new Set(this.selectedValues());
    if (selectedValues.has(value)) {
      selectedValues.delete(value);
    } else {
      selectedValues.add(value);
    }
    const filterValues = Array.from(selectedValues);
    this.column()?.setFilterValue(filterValues.length ? filterValues : undefined);
  }
}
