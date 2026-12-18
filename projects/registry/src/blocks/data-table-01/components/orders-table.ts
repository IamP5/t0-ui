import { CurrencyPipe, DatePipe } from '@angular/common';
import { Component, ElementRef, computed, effect, input, linkedSignal, signal, untracked, viewChild } from '@angular/core';
import {
  LucideArchive,
  LucideArrowUp,
  LucideChevronDown,
  LucideChevronsUpDown,
  LucideCircleCheck,
  LucideClock,
  LucideSearch,
  LucideTruck,
  LucideX,
} from '@lucide/angular';
import { injectTable, type Column, type Row } from '@tanstack/angular-table';
import { announce } from '@ui-sdk/core';
import { Badge } from '@/components/ui/badge/badge';
import { Button } from '@/components/ui/button/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card/card';
import { Checkbox } from '@/components/ui/checkbox/checkbox';
import { Menu, MenuContent, MenuHighlight, MenuItem, MenuTrigger } from '@/components/ui/dropdown-menu/dropdown-menu';
import {
  FloatingButtonGroup,
  FloatingButtonGroupItem,
  FloatingButtonGroupSeparator,
} from '@/components/ui/floating-button-group/floating-button-group';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group/input-group';
import { Pagination, PaginationContent, PaginationItem, PaginationNext, PaginationPrevious } from '@/components/ui/pagination/pagination';
import { Table, TableBody, TableCell, TableContainer, TableHead, TableHeader, TableRow } from '@/components/ui/table/table';
import { Toaster, createToaster } from '@/components/ui/toast/toast';
import { ToolbarItem } from '@/components/ui/toolbar/toolbar';
import { AutoSize } from '@/lib/auto-size';
import { Flip, FlipItem } from '@/lib/flip';
import { PopupLazy } from '@/lib/popup';
import { STATUSES, type Order, type Status } from './data';
import { columns, features } from './columns';
import { TableView } from './table-view';

const PAGE_SIZE = 8;

// In rem. The table has a fixed layout, so a sort never changes the width of a column.
const WIDTHS: Readonly<Record<string, number>> = { select: 2.25, id: 6, customer: 9.5, status: 8, placed: 8.5, items: 6, total: 7 };

const count = (orders: number) => `${orders} ${orders === 1 ? 'order' : 'orders'}`;

@Component({
  selector: 't0-orders-table',
  imports: [
    AutoSize,
    Badge,
    Button,
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
    Checkbox,
    CurrencyPipe,
    DatePipe,
    Flip,
    FlipItem,
    FloatingButtonGroup,
    FloatingButtonGroupItem,
    FloatingButtonGroupSeparator,
    InputGroup,
    InputGroupAddon,
    InputGroupInput,
    LucideArchive,
    LucideArrowUp,
    LucideChevronDown,
    LucideChevronsUpDown,
    LucideCircleCheck,
    LucideClock,
    LucideSearch,
    LucideTruck,
    LucideX,
    Menu,
    MenuContent,
    MenuHighlight,
    MenuItem,
    MenuTrigger,
    Pagination,
    PaginationContent,
    PaginationItem,
    PaginationNext,
    PaginationPrevious,
    PopupLazy,
    Table,
    TableBody,
    TableCell,
    TableContainer,
    TableHead,
    TableHeader,
    TableRow,
    TableView,
    Toaster,
    ToolbarItem,
  ],
  host: { class: 'group/orders block' },
  template: `
    <section #section tabindex="-1" aria-label="Orders" class="outline-none">
      <div t0Card>
        <div t0CardHeader>
          <h1 t0CardTitle>Orders</h1>
          <p t0CardDescription>Search, sort and update the orders of your store.</p>
        </div>
        <div t0CardContent>
          <div class="flex items-center justify-between gap-2">
            <div t0InputGroup class="max-w-xs">
              <input
                t0InputGroupInput
                type="search"
                placeholder="Search orders"
                aria-label="Search orders"
                class="[&::-webkit-search-cancel-button]:hidden"
                (valueChange)="search($event)"
              />
              <div t0InputGroupAddon><svg lucideSearch /></div>
            </div>
            <t0-table-view [table]="table" />
          </div>
        </div>
        <div t0CardContent>
          <div t0TableContainer class="max-lg:scroll-fade-x" (keydown.escape)="escape($event)">
            <!-- The height runs on the spring of the rows, so no row is cut off on its way. -->
            <div
              t0AutoSize
              class="motion-morph flow-root overflow-y-clip [--motion-duration:var(--motion-duration-spatial)] [--motion-ease:var(--motion-ease-spatial)]"
            >
              <!-- Separate borders belong to the cells, so a line moves with its row. -->
              <table t0Table aria-label="Orders" class="table-fixed border-separate border-spacing-0" [style.min-width.rem]="minWidth()">
                <thead t0TableHeader>
                  <tr t0TableRow class="*:border-b">
                    @for (header of table.getFlatHeaders(); track header.id) {
                      @let column = header.column;
                      <th
                        t0TableHead
                        [attr.aria-label]="column.columnDef.header"
                        [attr.aria-sort]="ariaSort(column)"
                        [class]="isNumber(column.id) ? 'group/head text-end' : 'group/head'"
                        [style.width.rem]="column.id === widest() ? null : widths[column.id]"
                      >
                        @if (column.id === 'select') {
                          <button
                            t0Checkbox
                            class="block"
                            aria-label="Select all orders on this page"
                            [disabled]="!rows().length"
                            [checked]="table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && 'indeterminate')"
                            (checkedChange)="selectPage($event === true)"
                          ></button>
                        } @else {
                          <button
                            t0Button
                            variant="link"
                            size="sm"
                            [attr.aria-label]="'Sort by ' + column.columnDef.header"
                            class="-mx-1.5 border-0 px-1.5 text-inherit no-underline in-[.text-end]:flex-row-reverse hover:underline"
                            (action)="sort(column)"
                          >
                            {{ column.columnDef.header }}
                            @if (column.getIsSorted()) {
                              <svg
                                lucideArrowUp
                                class="motion-follow [--motion-duration:var(--motion-duration-effects)] [--motion-ease:var(--motion-ease-effects)] group-aria-[sort=descending]/head:[--motion-rotate:180deg]"
                              />
                            } @else {
                              <svg lucideChevronsUpDown class="opacity-50" />
                            }
                          </button>
                        }
                      </th>
                    }
                  </tr>
                </thead>
                <!-- A row that comes in is there at once, and stays behind the rows that glide until they have arrived. -->
                <tbody t0TableBody t0Flip class="isolate">
                  @for (row of rows(); track row.id) {
                    <tr
                      t0TableRow
                      [class]="rowClasses"
                      [t0FlipItem]="row.id"
                      [attr.data-state]="row.getIsSelected() ? 'selected' : null"
                    >
                      @for (cell of row.getVisibleCells(); track cell.column.id) {
                        @let id = cell.column.id;
                        <td
                          t0TableCell
                          [class]="isNumber(id) ? 'text-end tabular-nums' : id === 'customer' ? 'truncate font-medium' : 'tabular-nums'"
                        >
                          @switch (id) {
                            @case ('select') {
                              <button
                                t0Checkbox
                                class="block"
                                [attr.aria-label]="'Select order ' + row.id"
                                [checked]="row.getIsSelected()"
                                (beforeCheckedChange)="select(row, $event)"
                              ></button>
                            }
                            @case ('status') {
                              <span t0Badge variant="outline">
                                @switch (row.original.status) {
                                  @case ('Pending') {
                                    <svg lucideClock data-icon="inline-start" />
                                  }
                                  @case ('Paid') {
                                    <svg lucideCircleCheck data-icon="inline-start" />
                                  }
                                  @case ('Shipped') {
                                    <svg lucideTruck data-icon="inline-start" />
                                  }
                                }
                                {{ row.original.status }}
                              </span>
                            }
                            @case ('placed') {
                              {{ row.original.placed | date }}
                            }
                            @case ('total') {
                              {{ row.original.total | currency }}
                            }
                            @default {
                              {{ cell.getValue() }}
                            }
                          }
                        </td>
                      }
                    </tr>
                  } @empty {
                    <tr t0TableRow>
                      <td t0TableCell class="h-24 text-center" [attr.colspan]="table.getVisibleLeafColumns().length">No orders found.</td>
                    </tr>
                  }
                  <!-- A short last page keeps its height, so the buttons below stay under the pointer. -->
                  @for (blank of blanks(); track blank) {
                    <tr aria-hidden="true">
                      <td t0TableCell class="border-b border-transparent" [attr.colspan]="table.getVisibleLeafColumns().length">
                        &nbsp;
                        @if (table.getColumn('status')?.getIsVisible()) {
                          <span t0Badge variant="outline" class="invisible">&nbsp;</span>
                        }
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        </div>
        <div t0CardFooter class="justify-between gap-2">
          <p class="tabular-nums">{{ range() }}</p>
          <nav t0Pagination class="mx-0 w-auto">
            <ul t0PaginationContent>
              <li t0PaginationItem>
                <a t0PaginationPrevious focusableWhenDisabled [disabled]="!table.getCanPreviousPage()" (action)="turn(-1)"></a>
              </li>
              <li t0PaginationItem>
                <a t0PaginationNext focusableWhenDisabled [disabled]="!table.getCanNextPage()" (action)="turn(1)"></a>
              </li>
            </ul>
          </nav>
        </div>
      </div>
      <!-- It keeps its room below the card while the bar is hidden, so nothing moves when the bar opens. -->
      <!-- While a toast is open it floats above it. From xl up the two are side by side. -->
      <div [class]="barClasses">
        <div
          t0FloatingButtonGroup
          aria-label="Selected orders"
          class="pointer-events-auto"
          [open]="selected().length > 0"
          (keydown.escape)="escape($event)"
        >
          <span class="px-2 tabular-nums">{{ shownCount() }} selected</span>
          <div t0FloatingButtonGroupSeparator></div>
          <ng-container t0Menu presentation="auto" [(open)]="menuOpen">
            <button t0MenuTrigger t0ToolbarItem variant="ghost" size="sm">
              Set status
              <svg lucideChevronDown data-icon="inline-end" />
            </button>
            <div t0MenuContent side="top" align="center" class="w-36">
              <ng-container *t0PopupLazy>
                <span t0MenuHighlight></span>
                @for (status of statuses; track status) {
                  <div t0MenuItem [value]="status" (select)="setStatus(status)">{{ status }}</div>
                }
              </ng-container>
            </div>
          </ng-container>
          <button t0FloatingButtonGroupItem (click)="archive()">
            <svg lucideArchive data-icon="inline-start" />
            <span class="max-sm:sr-only">Archive</span>
          </button>
          <div t0FloatingButtonGroupSeparator></div>
          <button t0FloatingButtonGroupItem size="icon-sm" aria-label="Clear the selection" (click)="clear()"><svg lucideX /></button>
        </div>
      </div>
    </section>
    <div t0Toaster [toaster]="toaster" aria-label="Order notifications"></div>
  `,
})
export class OrdersTable {
  readonly data = input.required<readonly Order[]>();

  protected readonly widths = WIDTHS;
  protected readonly statuses = STATUSES;
  protected readonly menuOpen = signal(false);
  protected readonly toaster = createToaster();
  protected readonly rowClasses =
    'relative z-1 not-has-aria-expanded:bg-card *:border-b last:*:border-b-0 data-starting-style:z-0 data-starting-style:[transition:none] [transition:background-color_calc(var(--motion-duration-effects)*var(--motion-speed))_var(--motion-ease-effects),z-index_calc(var(--motion-duration-spatial)*var(--motion-speed)*var(--motion-movement))_step-end]';
  protected readonly barClasses =
    'pointer-events-none sticky bottom-4 z-10 flex min-h-16 items-end justify-center [transition:bottom_calc(var(--motion-duration-morph)*var(--motion-speed)*var(--motion-movement))_var(--motion-ease-morph)] max-xl:group-has-[[data-slot=toast]:not([data-ending-style])]/orders:bottom-28';

  private readonly section = viewChild.required<ElementRef<HTMLElement>>('section');
  private readonly orders = linkedSignal(() => this.data());
  // New data starts over, for the statuses and for the archive.
  private readonly archived = linkedSignal<readonly Order[], ReadonlySet<string>>({ source: this.data, computation: () => new Set() });
  private readonly open = computed(() => this.orders().filter(({ id }) => !this.archived().has(id)));

  protected readonly table = injectTable(() => ({
    features,
    columns,
    data: this.open(),
    getRowId: (order) => order.id,
    initialState: { pagination: { pageIndex: 0, pageSize: PAGE_SIZE }, sorting: [{ id: 'placed', desc: true }] },
    globalFilterFn: 'includesString',
    enableSortingRemoval: false,
    // A new status or an archived order leaves people on their page.
    autoResetPageIndex: false,
  }));

  // One column has no width and takes the room that is left. Under the sum of all widths the table scrolls.
  protected readonly widest = computed(() => (this.table.getColumn('customer')?.getIsVisible() ? 'customer' : 'id'));
  protected readonly minWidth = computed(() =>
    this.table.getVisibleLeafColumns().reduce((sum, { id }) => sum + WIDTHS[id], 0),
  );

  protected readonly rows = computed(() => this.table.getRowModel().rows);
  protected readonly blanks = computed(() =>
    this.table.getPageCount() > 1 ? Array.from({ length: PAGE_SIZE - this.rows().length }, (_, index) => index) : [],
  );
  protected readonly range = computed(() => {
    const first = this.table.atoms.pagination.get().pageIndex * PAGE_SIZE;
    const shown = this.rows().length;
    return shown ? `${first + 1}–${first + shown} of ${this.table.getRowCount()}` : '0 orders';
  });

  // An order that the search hides is not acted on, and not counted.
  protected readonly selected = computed(() => this.table.getFilteredSelectedRowModel().rows.map(({ id }) => id));
  // The bar is still on its way out when nothing is selected, so it keeps the last count.
  protected readonly shownCount = linkedSignal<number, number>({
    source: () => this.selected().length,
    computation: (count, previous) => count || (previous?.value ?? 0),
  });

  constructor() {
    // The last page can go away with its orders.
    effect(() => {
      const last = Math.max(0, this.table.getPageCount() - 1);
      if (this.table.atoms.pagination.get().pageIndex > last) untracked(() => this.table.setPageIndex(last));
    });
  }

  protected isNumber(column: string): boolean {
    return column === 'items' || column === 'total';
  }

  protected ariaSort(column: Column<typeof features, Order>): 'ascending' | 'descending' | 'none' | null {
    if (!column.getCanSort()) return null;
    const sorted = column.getIsSorted();
    return sorted === 'asc' ? 'ascending' : sorted === 'desc' ? 'descending' : 'none';
  }

  protected sort(column: Column<typeof features, Order>): void {
    column.toggleSorting();
    this.table.firstPage();
    announce(`Sorted by ${column.columnDef.header}, ${this.ariaSort(column)}`);
  }

  protected search(text: string): void {
    this.table.setGlobalFilter(text);
    this.table.firstPage();
    announce(`${count(this.table.getRowCount())} found`);
  }

  protected turn(by: 1 | -1): void {
    if (by === 1) this.table.nextPage();
    else this.table.previousPage();
    announce(`Page ${this.table.atoms.pagination.get().pageIndex + 1} of ${this.table.getPageCount()}`);
  }

  /** With Shift, all orders from the last one that was pressed to this one. */
  protected select(row: Row<typeof features, Order>, { value, event }: { readonly value: unknown; readonly event?: Event }): void {
    row.getToggleSelectedHandler()({ target: { checked: value === true }, shiftKey: (event as MouseEvent | undefined)?.shiftKey });
    this.sayCount();
  }

  protected selectPage(on: boolean): void {
    this.table.toggleAllPageRowsSelected(on);
    this.sayCount();
  }

  /** Not when the key closes the menu of the bar. */
  protected escape(event: Event): void {
    if (!event.defaultPrevented && !this.menuOpen()) this.clear();
  }

  protected clear(): void {
    const ids = this.selected();
    if (!ids.length) return;
    this.deselect(ids);
    this.sayCount();
  }

  protected setStatus(status: Status): void {
    const ids = new Set(this.selected());
    this.orders.update((orders) => orders.map((order) => (ids.has(order.id) ? { ...order, status } : order)));
    announce(`${count(ids.size)} set to ${status}`);
  }

  protected archive(): void {
    const ids = this.selected();
    this.archived.update((archived) => new Set([...archived, ...ids]));
    this.deselect(ids);
    // The bar gives the focus back to the checkbox it came from, which is gone with its order.
    this.section().nativeElement.focus({ preventScroll: true });
    this.toaster(`${count(ids.length)} archived`, {
      action: {
        label: 'Undo',
        onAction: () => this.archived.update((archived) => new Set([...archived].filter((id) => !ids.includes(id)))),
      },
    });
  }

  /** An order that the search hides stays selected. */
  private deselect(ids: readonly string[]): void {
    this.table.setRowSelection((all) => Object.fromEntries(Object.entries(all).filter(([id]) => !ids.includes(id))));
  }

  private sayCount(): void {
    const { length } = this.selected();
    announce(length ? `${count(length)} selected` : 'Selection cleared');
  }
}
