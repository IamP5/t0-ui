import {
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  afterEveryRender,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  output,
} from '@angular/core';
import { Area } from '@unovis/ts/components/area';
import { Axis } from '@unovis/ts/components/axis';
import { XYContainer } from '@unovis/ts/containers/xy-container';
import { CurveType } from '@unovis/ts/types/curve';
import {
  columnFilteringFeature,
  columnVisibilityFeature,
  createColumnHelper,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  injectTable,
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
  tableFeatures,
} from '@tanstack/angular-table';
import { usePart, usePrimitive } from '@ui-sdk/angular/primitive';
import { createChange, createReorder, definePrimitive, type ChangeDetails, type ReorderDraft } from '@ui-sdk/core';
import { Badge } from '@/components/ui/badge/badge';
import { Button } from '@/components/ui/button/button';
import {
  ChartContainer,
  ChartCrosshair,
  chartTicks,
  type ChartConfig,
  type ChartFactory,
} from '@/components/ui/chart/chart';
import { Checkbox } from '@/components/ui/checkbox/checkbox';
import {
  Drawer,
  DrawerBackdrop,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '@/components/ui/drawer/drawer';
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from '@/components/ui/dropdown-menu/dropdown-menu';
import { Input } from '@/components/ui/input/input';
import { Label } from '@/components/ui/label/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select/select';
import { Separator } from '@/components/ui/separator/separator';
import { Table, TableBody, TableCell, TableContainer, TableHead, TableHeader, TableRow } from '@/components/ui/table/table';
import { Tabs, TabsList, TabsPanel, TabsTab } from '@/components/ui/tabs/tabs';
import { toast } from '@/components/ui/toast/toast';
import { PopupLazy } from '@/lib/popup';
import { injectIsMobile } from '@/lib/use-mobile';
import { TablerIcon } from './icons';

export interface Section {
  id: number;
  header: string;
  type: string;
  status: string;
  target: string;
  limit: string;
  reviewer: string;
}

// Declare the features this table uses. Anything you don't register is tree-shaken out of the bundle.
const features = tableFeatures({
  columnFilteringFeature,
  columnVisibilityFeature,
  rowPaginationFeature,
  rowSelectionFeature,
  rowSortingFeature,
  filteredRowModel: createFilteredRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  sortedRowModel: createSortedRowModel(),
});

const columnHelper = createColumnHelper<typeof features, Section>();

// The template draws each cell by its column id, so a column says only what the table needs to know.
const columns = columnHelper.columns([
  columnHelper.display({ id: 'drag' }),
  columnHelper.display({ id: 'select', enableSorting: false, enableHiding: false }),
  columnHelper.accessor('header', { header: 'Header', enableHiding: false }),
  columnHelper.accessor('type', { header: 'Section Type' }),
  columnHelper.accessor('status', { header: 'Status' }),
  columnHelper.accessor('target', { header: 'Target' }),
  columnHelper.accessor('limit', { header: 'Limit' }),
  columnHelper.accessor('reviewer', { header: 'Reviewer' }),
  columnHelper.display({ id: 'actions' }),
]);

interface Visitors {
  month: string;
  desktop: number;
  mobile: number;
}

const chartData: Visitors[] = [
  { month: 'January', desktop: 186, mobile: 80 },
  { month: 'February', desktop: 305, mobile: 200 },
  { month: 'March', desktop: 237, mobile: 120 },
  { month: 'April', desktop: 73, mobile: 190 },
  { month: 'May', desktop: 209, mobile: 130 },
  { month: 'June', desktop: 214, mobile: 140 },
];

const chartConfig = {
  desktop: {
    label: 'Desktop',
    color: 'var(--primary)',
  },
  mobile: {
    label: 'Mobile',
    color: 'var(--primary)',
  },
} satisfies ChartConfig;

const KEYS = ['mobile', 'desktop'] as const;
const COLORS = ['var(--color-mobile)', 'var(--color-desktop)'];
const OPACITIES = [0.6, 0.4];
const yTicks = chartTicks(0, Math.max(...chartData.map((row) => row.desktop + row.mobile)));

const visitorsChart: ChartFactory = (element, chart) =>
  new XYContainer<Visitors>(
    element,
    {
      margin: { top: 5, right: 10, bottom: 5, left: 0 },
      yDomain: [0, yTicks.at(-1)],
      components: KEYS.map(
        (key, index) =>
          new Area<Visitors>({
            x: (_, at) => at,
            y: (row) => row[key],
            baseline: (row) => (index === 0 ? 0 : row.mobile),
            color: COLORS[index],
            opacity: OPACITIES[index],
            curveType: CurveType.Natural,
            line: true,
            lineColor: COLORS[index],
            lineWidth: 1,
          }),
      ),
      yAxis: new Axis<Visitors>({
        type: 'y',
        domainLine: false,
        tickLine: false,
        tickPadding: 0,
        tickSize: 0,
        tickValues: yTicks,
        tickFormat: () => '',
      }),
      crosshair: new ChartCrosshair<Visitors>({
        color: (_, index) => COLORS[index]!,
        template: (row) =>
          chart.tooltipContent({
            indicator: 'dot',
            label: row.month,
            payload: KEYS.map((key, index) => ({ dataKey: key, name: key, value: row[key], color: COLORS[index]!, payload: row })),
          }),
      }),
    },
    chartData,
  );

const TYPES = [
  'Table of Contents',
  'Executive Summary',
  'Technical Approach',
  'Design',
  'Capabilities',
  'Focus Documents',
  'Narrative',
  'Cover Page',
];
const STATUSES = ['Done', 'In Progress', 'Not Started'];
const REVIEWERS = ['Eddie Lake', 'Jamik Tashpulatov', 'Emily Whalen'];

@Component({
  selector: 't0-table-cell-viewer',
  imports: [
    Button,
    ChartContainer,
    Drawer,
    DrawerBackdrop,
    DrawerClose,
    DrawerContent,
    DrawerDescription,
    DrawerFooter,
    DrawerHeader,
    DrawerTitle,
    DrawerTrigger,
    Input,
    Label,
    PopupLazy,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
    Separator,
    TablerIcon,
  ],
  template: `
    <ng-container t0Drawer [side]="isMobile() ? 'bottom' : 'right'">
      <button t0DrawerTrigger variant="link" class="w-fit px-0 text-left text-foreground">{{ item().header }}</button>
      <div t0DrawerBackdrop></div>
      <div t0DrawerContent>
        <ng-container *t0PopupLazy>
          <div t0DrawerHeader class="gap-1">
            <h2 t0DrawerTitle>{{ item().header }}</h2>
            <p t0DrawerDescription>Showing total visitors for the last 6 months</p>
          </div>
          <div class="flex flex-col gap-4 overflow-y-auto px-4 text-sm">
            @if (!isMobile()) {
              <div
                t0ChartContainer
                [config]="config"
                [cursor]="false"
                [chart]="chart"
                label="Mobile and desktop visitors per month, January to June, stacked area chart"
              ></div>
              <div t0Separator></div>
              <div class="grid gap-2">
                <div class="flex gap-2 leading-none font-medium">
                  Trending up by 5.2% this month
                  <svg tablerIcon="trending-up" class="size-4" />
                </div>
                <div class="text-muted-foreground">
                  Showing total visitors for the last 6 months. This is just some random text to test the layout. It spans
                  multiple lines and should wrap around.
                </div>
              </div>
              <div t0Separator></div>
            }
            <form class="flex flex-col gap-4">
              <div class="flex flex-col gap-3">
                <label t0Label [for]="id('header')">Header</label>
                <input t0Input [id]="id('header')" [defaultValue]="item().header" />
              </div>
              <div class="grid grid-cols-2 gap-4">
                <div class="flex flex-col gap-3">
                  <label t0Label [for]="id('type')">Type</label>
                  <ng-container t0Select [items]="types" [defaultValue]="item().type" placeholder="Select a type">
                    <button t0SelectTrigger [id]="id('type')" class="w-full"><span t0SelectValue></span></button>
                    <div t0SelectContent>
                      <ng-container *t0PopupLazy>
                        @for (type of types; track type) {
                          <div t0SelectItem [value]="type">{{ type }}</div>
                        }
                      </ng-container>
                    </div>
                  </ng-container>
                </div>
                <div class="flex flex-col gap-3">
                  <label t0Label [for]="id('status')">Status</label>
                  <ng-container t0Select [items]="statuses" [defaultValue]="item().status" placeholder="Select a status">
                    <button t0SelectTrigger [id]="id('status')" class="w-full"><span t0SelectValue></span></button>
                    <div t0SelectContent>
                      <ng-container *t0PopupLazy>
                        @for (status of statuses; track status) {
                          <div t0SelectItem [value]="status">{{ status }}</div>
                        }
                      </ng-container>
                    </div>
                  </ng-container>
                </div>
              </div>
              <div class="grid grid-cols-2 gap-4">
                <div class="flex flex-col gap-3">
                  <label t0Label [for]="id('target')">Target</label>
                  <input t0Input [id]="id('target')" [defaultValue]="item().target" />
                </div>
                <div class="flex flex-col gap-3">
                  <label t0Label [for]="id('limit')">Limit</label>
                  <input t0Input [id]="id('limit')" [defaultValue]="item().limit" />
                </div>
              </div>
              <div class="flex flex-col gap-3">
                <label t0Label [for]="id('reviewer')">Reviewer</label>
                <ng-container t0Select [items]="reviewers" [defaultValue]="item().reviewer" placeholder="Select a reviewer">
                  <button t0SelectTrigger [id]="id('reviewer')" class="w-full"><span t0SelectValue></span></button>
                  <div t0SelectContent>
                    <ng-container *t0PopupLazy>
                      @for (reviewer of reviewers; track reviewer) {
                        <div t0SelectItem [value]="reviewer">{{ reviewer }}</div>
                      }
                    </ng-container>
                  </div>
                </ng-container>
              </div>
            </form>
          </div>
          <div t0DrawerFooter>
            <button t0Button>Submit</button>
            <button t0DrawerClose variant="outline">Done</button>
          </div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class TableCellViewer {
  readonly item = input.required<Section>();

  protected readonly isMobile = injectIsMobile();
  protected readonly config = chartConfig;
  protected readonly chart = visitorsChart;
  protected readonly types = TYPES;
  protected readonly statuses = STATUSES;
  protected readonly reviewers = REVIEWERS;

  // Every row has a drawer, so a field's id carries the row's.
  protected id(field: string): string {
    return `${this.item().id}-drawer-${field}`;
  }
}

interface SortableRowsOptions {
  value?: string[];
  label?: (key: string) => string | undefined;
  onValueChange?: (value: string[], details: ChangeDetails) => void;
}

// shadcn drags the rows with dnd-kit: a vertical sortable list, moved by the handle with a pointer, a
// finger or the keyboard. The order is the page's row ids. A drop commits it once, and the table
// writes it back into the data, so the order holds when the page turns.
const sortableRows = definePrimitive({
  name: 'sortable-rows',
  options: { value: 'list', label: 'callback', onValueChange: 'callback' },
  controlled: ['value'],
  state: (options: SortableRowsOptions) => ({ value: options.value ?? [], moving: null as ReorderDraft | null }),
  sync: (options) => ({ value: options.value ?? [] }),
  api: (context) => {
    const change = createChange(context);
    // dnd-kit names the row picked up and the row whose place it takes by their ids, and a row's
    // place is its index in the order the drag started from.
    let start: string[] = [];
    const reorder = createReorder(context, {
      slot: 'row',
      key: 'value',
      draft: 'moving',
      set: (value, details) => change('value', value, details),
      label: (key) => context.options().label?.(key),
      message: ({ type, key, position }) => {
        if (type === 'grab') start = context.store.get().value;
        const over = start[position - 1] ?? key;
        if (type === 'grab') return `Picked up draggable item ${key}.`;
        if (type === 'move') return `Draggable item ${key} was moved over droppable area ${over}.`;
        if (type === 'drop') return `Draggable item ${key} was dropped over droppable area ${over}`;
        return `Dragging was cancelled. Draggable item ${key} was dropped.`;
      },
    });
    return {
      reorder,
      move: (key: string, index: number) => {
        start = context.store.get().value;
        return reorder.move(key, index);
      },
      items: () => context.store.get().value.map((value) => ({ value, label: context.options().label?.(value) ?? value })),
      /** Runs `listener` on every change, after the state changes and before the page draws it. */
      watch: (listener: () => void) => context.store.subscribe(() => listener()),
      draft: () => context.store.get().moving,
    };
  },
  slots: (slot) => ({
    root: slot<object, { order: string[] }>({
      state: (state, { api }) => ({ order: api.reorder.order(state) }),
    }),
    row: slot<{ value: string }>({
      props: { value: 'string' },
      attrs: (state, { api, key }) => ({ 'data-dragging': String(api.reorder.moving(state, key)) }),
      bind: (el, part) => part.api.reorder.bind(el, part),
    }),
  }),
  agent: { actions: ['move'], items: (api) => api.items() },
});

let nextInstructions = 0;

// @dnd-kit/sortable's default transition, `{ duration: 200, easing: 'ease' }`, on `transform`.
const SLIDE_MS = 200;
const SLIDE = `transform ${SLIDE_MS}ms ease`;

@Directive({ selector: '[t0SortableRows]', exportAs: 't0SortableRows' })
export class SortableRows {
  readonly value = input.required<string[]>();
  readonly label = input<(key: string) => string | undefined>();
  readonly valueChange = output<string[]>();

  readonly instructionsId = `sortable-rows-instructions-${nextInstructions++}`;
  readonly handle = usePrimitive(sortableRows, () => ({
    value: this.value(),
    label: this.label(),
    onValueChange: (value, details) => {
      if (!details.canceled) this.valueChange.emit(value);
    },
  }));
  readonly state = usePart(this.handle, 'root').state;

  // dnd-kit slides the rows that make room, and the dropped row into its place, with
  // @dnd-kit/sortable's default transition. The list here reorders its rows instead of moving
  // them, so each row that changes place starts where it was drawn and slides to where it is.
  private readonly rows = new Map<string, HTMLElement>();
  private readonly timers = new Map<HTMLElement, ReturnType<typeof setTimeout>>();
  private before: Map<string, number> | null = null;
  // The dropped row's last place under the pointer: the drag clears its offset before the drop.
  private pointerTop: { key: string; top: number } | null = null;

  constructor() {
    if (typeof window === 'undefined') return;
    const destroyRef = inject(DestroyRef);
    // The instance reads the inputs, so the list listens from its first render on.
    let unwatch: (() => void) | undefined;
    const watch = () => this.handle.api.watch(() => {
      this.before ??= new Map([...this.rows].map(([key, el]) => [key, el.getBoundingClientRect().top]));
      const draft = this.handle.api.draft();
      if (this.pointerTop && !draft?.pointer) this.before.set(this.pointerTop.key, this.pointerTop.top);
      if (!draft?.pointer) this.pointerTop = null;
    });
    const track = () => {
      const draft = this.handle.api.draft();
      const el = draft?.pointer ? this.rows.get(draft.key) : undefined;
      if (draft && el) this.pointerTop = { key: draft.key, top: el.getBoundingClientRect().top };
    };
    window.addEventListener('pointermove', track, { passive: true });
    afterEveryRender({
      write: () => {
        unwatch ??= watch();
        this.slide();
      },
    });
    destroyRef.onDestroy(() => {
      unwatch?.();
      window.removeEventListener('pointermove', track);
      for (const timer of this.timers.values()) clearTimeout(timer);
    });
  }

  /** Called by each row while it is on the page. */
  register(key: string, el: HTMLElement): () => void {
    this.rows.set(key, el);
    return () => {
      if (this.rows.get(key) === el) this.rows.delete(key);
    };
  }

  private slide(): void {
    const before = this.before;
    this.before = null;
    if (!before) return;
    const draft = this.handle.api.draft();
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const moved: [HTMLElement, number][] = [];
    for (const [key, el] of this.rows) {
      const from = before.get(key);
      // The row under the pointer follows it, and slides only once it is dropped.
      if (from === undefined || (draft?.pointer && draft.keys.includes(key))) {
        if (from !== undefined) this.settle(el);
        continue;
      }
      el.style.transition = '';
      el.style.transform = '';
      const by = from - el.getBoundingClientRect().top;
      if (Math.abs(by) >= 1 && !reduced) moved.push([el, by]);
    }
    if (!moved.length) return;
    // As dnd-kit does, the rows take their old places for a frame with no transition, then slide.
    for (const [el, by] of moved) {
      clearTimeout(this.timers.get(el));
      el.style.transform = `translateY(${by}px)`;
    }
    requestAnimationFrame(() => {
      for (const [el] of moved) {
        if (!el.style.transform) continue;
        el.style.transition = SLIDE;
        el.style.transform = '';
        this.timers.set(el, setTimeout(() => this.settle(el), SLIDE_MS + 50));
      }
    });
  }

  private settle(el: HTMLElement): void {
    clearTimeout(this.timers.get(el));
    this.timers.delete(el);
    el.style.transition = '';
    el.style.transform = '';
  }

  /** The rows in the order the list shows: the draft's while a row moves. */
  arrange<Row extends { id: string }>(rows: Row[]): Row[] {
    const order = this.state().order;
    if (!order) return rows;
    const at = new Map(order.map((key, index) => [key, index]));
    return [...rows].sort((a, b) => (at.get(a.id) ?? 0) - (at.get(b.id) ?? 0));
  }
}

@Directive({ selector: '[t0SortableRow]' })
export class SortableRow {
  readonly value = input.required<string>();
  private readonly list = inject(SortableRows);
  readonly state = usePart(this.list.handle, 'row', () => ({ value: this.value() })).state;

  constructor() {
    const el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    let unregister = () => {};
    effect(() => {
      unregister();
      unregister = this.list.register(this.value(), el);
    });
    inject(DestroyRef).onDestroy(() => unregister());
  }
}

// The handle stays out of the primitive's parts: an agent, which cannot drag, calls the list's
// `move`, and a part that agents may not see would close the whole list to them.
@Directive({
  selector: '[t0SortableRowHandle]',
  host: {
    'aria-roledescription': 'sortable',
    'data-agent-hidden': '',
    '[style.touch-action]': '"none"',
    '(keydown)': 'reorder.keydown($event, value())',
    '(pointerdown)': 'reorder.pointerdown($event, value())',
  },
})
export class SortableRowHandle {
  readonly value = input.required<string>();
  protected readonly reorder = inject(SortableRows).handle.api.reorder;
}

const INSTRUCTIONS =
  'To pick up a draggable item, press the space bar. While dragging, use the arrow keys to move the item. Press space again to drop the item in its new position, or press escape to cancel.';

const PAGE_SIZES = [10, 20, 30, 40, 50];
const VIEWS = [
  { value: 'outline', label: 'Outline' },
  { value: 'past-performance', label: 'Past Performance' },
  { value: 'key-personnel', label: 'Key Personnel' },
  { value: 'focus-documents', label: 'Focus Documents' },
];
const CELL_INPUT =
  'h-8 w-16 border-transparent bg-transparent text-right shadow-none hover:bg-input/30 focus-visible:border focus-visible:bg-background dark:bg-transparent dark:hover:bg-input/30 dark:focus-visible:bg-input/30';

@Component({
  selector: 't0-data-table',
  imports: [
    Badge,
    Button,
    Checkbox,
    Input,
    Label,
    Menu,
    MenuCheckboxItem,
    MenuContent,
    MenuItem,
    MenuSeparator,
    MenuTrigger,
    PopupLazy,
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
    SortableRow,
    SortableRowHandle,
    SortableRows,
    Table,
    TableBody,
    TableCell,
    TableCellViewer,
    TableContainer,
    TableHead,
    TableHeader,
    TableRow,
    TablerIcon,
    Tabs,
    TabsList,
    TabsPanel,
    TabsTab,
  ],
  host: { class: 'contents' },
  template: `
    <div t0Tabs defaultValue="outline" class="w-full flex-col justify-start gap-6">
      <div class="flex items-center justify-between px-4 lg:px-6">
        <label t0Label for="view-selector" class="sr-only">View</label>
        <ng-container t0Select [items]="views" defaultValue="outline" placeholder="Select a view">
          <button t0SelectTrigger size="sm" id="view-selector" class="flex w-fit @4xl/main:hidden"><span t0SelectValue></span></button>
          <div t0SelectContent>
            <ng-container *t0PopupLazy>
              @for (view of views; track view.value) {
                <div t0SelectItem [value]="view.value">{{ view.label }}</div>
              }
            </ng-container>
          </div>
        </ng-container>
        <div
          t0TabsList
          aria-label="Sections"
          class="hidden **:data-[slot=badge]:size-5 **:data-[slot=badge]:rounded-full **:data-[slot=badge]:bg-muted-foreground/30 **:data-[slot=badge]:px-1 @4xl/main:flex"
        >
          <button t0TabsTab value="outline">Outline</button>
          <button t0TabsTab value="past-performance">Past Performance <span t0Badge variant="secondary">3</span></button>
          <button t0TabsTab value="key-personnel">Key Personnel <span t0Badge variant="secondary">2</span></button>
          <button t0TabsTab value="focus-documents">Focus Documents</button>
        </div>
        <div class="flex items-center gap-2">
          <ng-container t0Menu>
            <button t0MenuTrigger variant="outline" size="sm">
              <svg tablerIcon="layout-columns" />
              <span class="hidden lg:inline">Customize Columns</span>
              <span class="lg:hidden">Columns</span>
              <svg tablerIcon="chevron-down" />
            </button>
            <div t0MenuContent align="end" class="w-56">
              <ng-container *t0PopupLazy>
                @for (column of table.getAllColumns(); track column.id) {
                  @if (column.accessorFn !== undefined && column.getCanHide()) {
                    <div
                      t0MenuCheckboxItem
                      class="capitalize"
                      [value]="column.id"
                      [checked]="column.getIsVisible()"
                      (checkedChange)="column.toggleVisibility($event)"
                    >
                      {{ column.id }}
                    </div>
                  }
                }
              </ng-container>
            </div>
          </ng-container>
          <button t0Button variant="outline" size="sm" aria-label="Add Section">
            <svg tablerIcon="plus" />
            <span class="hidden lg:inline">Add Section</span>
          </button>
        </div>
      </div>
      <div t0TabsPanel value="outline" class="relative flex flex-col gap-4 overflow-auto px-4 lg:px-6">
        <div [id]="sortable.instructionsId" hidden>{{ instructions }}</div>
        <div class="overflow-hidden rounded-lg border">
          <div t0TableContainer>
            <table t0Table>
              <thead t0TableHeader class="sticky top-0 z-10 bg-muted">
                @for (headerGroup of table.getHeaderGroups(); track headerGroup.id) {
                  <tr t0TableRow>
                    @for (header of headerGroup.headers; track header.id) {
                      <th t0TableHead [attr.colspan]="header.colSpan">
                        @switch (header.column.id) {
                          @case ('select') {
                            <div class="flex items-center justify-center">
                              <button
                                t0Checkbox
                                aria-label="Select all"
                                [checked]="table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && 'indeterminate')"
                                (checkedChange)="table.toggleAllPageRowsSelected($event === true)"
                              ></button>
                            </div>
                          }
                          @case ('target') {
                            <div class="w-full text-right">Target</div>
                          }
                          @case ('limit') {
                            <div class="w-full text-right">Limit</div>
                          }
                          @case ('drag') {}
                          @case ('actions') {}
                          @default {
                            {{ header.column.columnDef.header }}
                          }
                        }
                      </th>
                    }
                  </tr>
                }
              </thead>
              <tbody
                t0TableBody
                t0SortableRows
                #sortable="t0SortableRows"
                aria-label="Section order"
                [value]="pageIds()"
                [label]="headerOf"
                (valueChange)="reorder($event)"
                class="**:data-[slot=table-cell]:first:w-8"
              >
                @for (row of sortable.arrange(table.getRowModel().rows); track row.id) {
                  <tr
                    t0TableRow
                    t0SortableRow
                    [value]="row.id"
                    [attr.data-state]="row.getIsSelected() ? 'selected' : null"
                    class="relative z-0 data-[dragging=true]:z-10 data-[dragging=true]:translate-y-(--drag-y) data-[dragging=true]:opacity-80"
                  >
                    @for (cell of row.getVisibleCells(); track cell.id) {
                      <td t0TableCell>
                        @switch (cell.column.id) {
                          @case ('drag') {
                            <button
                              t0Button
                              t0SortableRowHandle
                              variant="ghost"
                              size="icon"
                              class="size-7 text-muted-foreground hover:bg-transparent"
                              [value]="row.id"
                              [attr.aria-describedby]="sortable.instructionsId"
                            >
                              <svg tablerIcon="grip-vertical" class="size-3 text-muted-foreground" />
                              <span class="sr-only">Drag to reorder row {{ row.original.id }}</span>
                            </button>
                          }
                          @case ('select') {
                            <div class="flex items-center justify-center">
                              <button
                                t0Checkbox
                                [attr.aria-label]="'Select row ' + row.original.id"
                                [checked]="row.getIsSelected()"
                                (checkedChange)="row.toggleSelected($event === true)"
                              ></button>
                            </div>
                          }
                          @case ('header') {
                            <t0-table-cell-viewer [item]="row.original" />
                          }
                          @case ('type') {
                            <div class="w-32">
                              <span t0Badge variant="outline" class="px-1.5 text-muted-foreground">{{ row.original.type }}</span>
                            </div>
                          }
                          @case ('status') {
                            <span t0Badge variant="outline" class="px-1.5 text-muted-foreground">
                              @if (row.original.status === 'Done') {
                                <svg tablerIcon="circle-check-filled" class="fill-green-500 dark:fill-green-400" />
                              } @else {
                                <svg tablerIcon="loader" />
                              }
                              {{ row.original.status }}
                            </span>
                          }
                          @case ('target') {
                            <form (submit)="save($event, row.original)">
                              <label t0Label [for]="row.original.id + '-target'" class="sr-only">Target of {{ row.original.header }}</label>
                              <input t0Input [class]="cellInput" [defaultValue]="row.original.target" [id]="row.original.id + '-target'" />
                            </form>
                          }
                          @case ('limit') {
                            <form (submit)="save($event, row.original)">
                              <label t0Label [for]="row.original.id + '-limit'" class="sr-only">Limit of {{ row.original.header }}</label>
                              <input t0Input [class]="cellInput" [defaultValue]="row.original.limit" [id]="row.original.id + '-limit'" />
                            </form>
                          }
                          @case ('reviewer') {
                            @if (row.original.reviewer !== 'Assign reviewer') {
                              {{ row.original.reviewer }}
                            } @else {
                              <label t0Label [for]="row.original.id + '-reviewer'" class="sr-only">Reviewer of {{ row.original.header }}</label>
                              <ng-container t0Select [items]="assignable" placeholder="Assign reviewer">
                                <button
                                  t0SelectTrigger
                                  size="sm"
                                  [id]="row.original.id + '-reviewer'"
                                  class="w-38 **:data-[slot=select-value]:block **:data-[slot=select-value]:truncate"
                                >
                                  <span t0SelectValue></span>
                                </button>
                                <div t0SelectContent align="end">
                                  <ng-container *t0PopupLazy>
                                    @for (reviewer of assignable; track reviewer) {
                                      <div t0SelectItem [value]="reviewer">{{ reviewer }}</div>
                                    }
                                  </ng-container>
                                </div>
                              </ng-container>
                            }
                          }
                          @case ('actions') {
                            <ng-container t0Menu>
                              <button
                                t0MenuTrigger
                                variant="ghost"
                                size="icon"
                                [attr.aria-label]="'Open menu for row ' + row.original.id"
                                class="flex size-8 text-muted-foreground data-open:bg-muted"
                              >
                                <svg tablerIcon="dots-vertical" />
                              </button>
                              <div t0MenuContent align="end" class="w-32">
                                <ng-container *t0PopupLazy>
                                  <div t0MenuItem value="edit">Edit</div>
                                  <div t0MenuItem value="copy">Make a copy</div>
                                  <div t0MenuItem value="favorite">Favorite</div>
                                  <div t0MenuSeparator></div>
                                  <div t0MenuItem value="delete" variant="destructive">Delete</div>
                                </ng-container>
                              </div>
                            </ng-container>
                          }
                        }
                      </td>
                    }
                  </tr>
                } @empty {
                  <tr t0TableRow>
                    <td t0TableCell [attr.colspan]="columnCount" class="h-24 text-center">No results.</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
        <div class="flex items-center justify-between px-4">
          <div class="hidden flex-1 text-sm text-muted-foreground lg:flex">
            {{ table.getFilteredSelectedRowModel().rows.length }} of {{ table.getFilteredRowModel().rows.length }} row(s) selected.
          </div>
          <div class="flex w-full items-center gap-8 lg:w-fit">
            <div class="hidden items-center gap-2 lg:flex">
              <label t0Label for="rows-per-page" class="text-sm font-medium">Rows per page</label>
              <ng-container t0Select [value]="pageSize()" (valueChange)="table.setPageSize(+$any($event))">
                <button t0SelectTrigger size="sm" id="rows-per-page" class="w-20"><span t0SelectValue></span></button>
                <div t0SelectContent side="top">
                  <ng-container *t0PopupLazy>
                    @for (size of pageSizes; track size) {
                      <div t0SelectItem [value]="size">{{ size }}</div>
                    }
                  </ng-container>
                </div>
              </ng-container>
            </div>
            <div class="flex w-fit items-center justify-center text-sm font-medium">
              Page {{ pageIndex() + 1 }} of {{ table.getPageCount() }}
            </div>
            <div class="ml-auto flex items-center gap-2 lg:ml-0">
              <button
                t0Button
                variant="outline"
                class="hidden h-8 w-8 p-0 lg:flex"
                [disabled]="!table.getCanPreviousPage()"
                (action)="table.setPageIndex(0)"
              >
                <span class="sr-only">Go to first page</span>
                <svg tablerIcon="chevrons-left" />
              </button>
              <button
                t0Button
                variant="outline"
                size="icon"
                class="size-8"
                [disabled]="!table.getCanPreviousPage()"
                (action)="table.previousPage()"
              >
                <span class="sr-only">Go to previous page</span>
                <svg tablerIcon="chevron-left" />
              </button>
              <button t0Button variant="outline" size="icon" class="size-8" [disabled]="!table.getCanNextPage()" (action)="table.nextPage()">
                <span class="sr-only">Go to next page</span>
                <svg tablerIcon="chevron-right" />
              </button>
              <button
                t0Button
                variant="outline"
                size="icon"
                class="hidden size-8 lg:flex"
                [disabled]="!table.getCanNextPage()"
                (action)="table.setPageIndex(table.getPageCount() - 1)"
              >
                <span class="sr-only">Go to last page</span>
                <svg tablerIcon="chevrons-right" />
              </button>
            </div>
          </div>
        </div>
      </div>
      <div t0TabsPanel value="past-performance" class="flex flex-col px-4 lg:px-6">
        <div class="aspect-video w-full flex-1 rounded-lg border border-dashed"></div>
      </div>
      <div t0TabsPanel value="key-personnel" class="flex flex-col px-4 lg:px-6">
        <div class="aspect-video w-full flex-1 rounded-lg border border-dashed"></div>
      </div>
      <div t0TabsPanel value="focus-documents" class="flex flex-col px-4 lg:px-6">
        <div class="aspect-video w-full flex-1 rounded-lg border border-dashed"></div>
      </div>
    </div>
  `,
})
export class DataTable {
  readonly data = input.required<Section[]>();

  protected readonly rows = linkedSignal(() => this.data());
  protected readonly views = VIEWS;
  protected readonly pageSizes = PAGE_SIZES;
  protected readonly assignable = REVIEWERS.slice(0, 2);
  protected readonly cellInput = CELL_INPUT;
  protected readonly columnCount = columns.length;

  protected readonly table = injectTable(() => ({
    features,
    columns,
    data: this.rows(),
    getRowId: (row: Section) => row.id.toString(),
    enableRowSelection: true,
  }));

  protected readonly pageIds = computed(() => this.table.getRowModel().rows.map((row) => row.id), {
    equal: (a, b) => a.length === b.length && a.every((id, index) => id === b[index]),
  });
  protected readonly instructions = INSTRUCTIONS;
  protected readonly headerOf = (key: string) => this.rows().find((row) => String(row.id) === key)?.header;

  protected readonly pageSize = computed(() => this.table.atoms.pagination.get().pageSize);
  protected readonly pageIndex = computed(() => this.table.atoms.pagination.get().pageIndex);

  // The page's rows hold the same places in the data after a drop, in their new order.
  protected reorder(order: string[]): void {
    const moved = new Set(order);
    const byId = new Map(this.rows().map((row) => [String(row.id), row]));
    let next = 0;
    this.rows.set(this.rows().map((row) => (moved.has(String(row.id)) ? byId.get(order[next++]!)! : row)));
  }

  protected save(event: Event, row: Section): void {
    event.preventDefault();
    toast.promise(new Promise((resolve) => setTimeout(resolve, 1000)), {
      loading: `Saving ${row.header}`,
      success: 'Done',
      error: 'Error',
    });
  }
}
