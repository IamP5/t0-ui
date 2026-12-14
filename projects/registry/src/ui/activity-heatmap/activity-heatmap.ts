import {
  Component,
  Directive,
  ElementRef,
  LOCALE_ID,
  afterRenderEffect,
  computed,
  inject,
  input,
  viewChild,
} from '@angular/core';
import { usePart, usePrimitive } from '@ui-sdk/angular/primitive';
import { createTooltipController } from '@ui-sdk/angular/tooltip';
import { byCell, createGridFocus, definePrimitive, isRTL, selects, type GridCell } from '@ui-sdk/core';
import { addDays, daysBetween, firstDayOfWeek, formatDate, isISODate, monthNames, startOfWeek, weekdayNames } from '@ui-sdk/core/date';
import type { ClassValue } from 'clsx';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip/tooltip';
import { InView } from '@/lib/in-view';
import { override } from '@/lib/utils';

/** How busy a day was: 0 for a day with nothing, 4 for the busiest. */
export type ActivityLevel = 0 | 1 | 2 | 3 | 4;

export interface ActivityDay {
  /** The day as `2026-05-04`. */
  readonly date: string;
  readonly count: number;
  readonly level: ActivityLevel;
}

interface HeatmapOptions {
  /** The first day of the grid, which is the first day of a week. It can be before `from`. */
  start?: string;
  from?: string;
  to?: string;
}

const LEVELS: readonly ActivityLevel[] = [0, 1, 2, 3, 4];
const ROWS = [0, 1, 2, 3, 4, 5, 6];

// ui-sdk ships no part for a heatmap. This primitive gives the table the keys of a grid with one tab
// stop, and lets an agent go to a day. Each column is a week, so right is a week later and down a day.
export const activityHeatmap = definePrimitive({
  name: 'activity-heatmap',
  options: { start: 'string', from: 'string', to: 'string' },
  state: ({ start, to }: HeatmapOptions): { active: GridCell | null } => ({ active: cellOf(start, to) }),
  api: (context) => {
    const dateOf = ({ row, col }: GridCell) => addDays(context.options().start!, col * 7 + row);
    const weeks = () => {
      const { start, to } = context.options();
      return start && to ? Math.floor(daysBetween(start, to) / 7) + 1 : 0;
    };
    const grid = createGridFocus(context, {
      key: 'active',
      rows: () => 7,
      cols: weeks,
      disabled: (cell) => {
        const { from, to } = context.options();
        const date = dateOf(cell);
        return !from || !to || date < from || date > to;
      },
    });
    let { start, from, to } = context.options();
    context.onOptions((options) => {
      if (options.start === start && options.from === from && options.to === to) return;
      ({ start, from, to } = options);
      // The last day is the one that people look for first.
      context.store.set({ active: cellOf(start, to) });
    });
    return {
      grid,
      focusDay(date: string) {
        const { start, from, to } = context.options();
        const cell = isISODate(date) ? cellOf(start, date) : null;
        if (!cell || !grid.focus(cell)) throw new Error(`No day "${date}". The days go from ${from} to ${to}.`);
      },
    };
  },
  slots: (slot) => ({
    root: slot({ role: 'grid', keys: { none: 'The days handle them.' }, attrs: () => ({ 'aria-readonly': 'true' }) }),
    day: slot<{ id: string; row: number; col: number }>({
      props: { id: 'string', row: 'number', col: 'number' },
      role: 'gridcell',
      focus: 'roving',
      selects: selects({ active: byCell }),
      keys: ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Home', 'End', 'mod+Home', 'mod+End', 'PageUp', 'PageDown'],
      attrs: (state, { props, api }) => ({ tabindex: api.grid.tabIndex(state, props) }),
      on: {
        keydown: (event, { api }) => void api.grid.keydown(event),
        pointerdown: (event, { api, props }) => void api.grid.focus(props, { reason: 'item-press', event }),
      },
      bind: (el, { api, props }) => api.grid.bind(el, props),
    }),
  }),
  agent: { actions: ['focusDay'] },
});

function cellOf(start: string | undefined, date: string | undefined): GridCell | null {
  if (!start || !date) return null;
  const days = daysBetween(start, date);
  return { row: ((days % 7) + 7) % 7, col: Math.floor(days / 7) };
}

/** A day in the grid, or the place of one that is before the first day or after the last one. */
interface Cell extends ActivityDay {
  readonly row: number;
  readonly col: number;
  readonly label: string;
}

@Directive({
  selector: 'td[t0ActivityHeatmapDay]',
  host: {
    '[attr.data-level]': 'cell().level',
    '[attr.aria-label]': 'cell().label',
    '[attr.data-starting-style]': "pending() ? '' : null",
    '[style.--motion-index]': 'cell().col / weeks()',
  },
})
export class ActivityHeatmapDay {
  readonly cell = input.required<Cell>({ alias: 't0ActivityHeatmapDay' });

  private readonly heatmap = inject(ActivityHeatmap);
  protected readonly weeks = this.heatmap.weeks;
  protected readonly pending = this.heatmap.pending;

  readonly state = usePart(this.heatmap.handle, 'day', () => ({ id: this.cell().date, row: this.cell().row, col: this.cell().col })).state;
}

@Directive({ selector: 'table[t0ActivityHeatmapGrid]' })
export class ActivityHeatmapGrid {
  readonly state = usePart(inject(ActivityHeatmap).handle, 'root').state;
}

@Component({
  selector: '[t0ActivityHeatmap]',
  exportAs: 't0ActivityHeatmap',
  imports: [ActivityHeatmapDay, ActivityHeatmapGrid, Tooltip, TooltipContent, TooltipTrigger],
  hostDirectives: [InView],
  host: { 'data-slot': 'activity-heatmap-container', '[class]': 'classes()' },
  template: `
    <div #scroller class="-m-1 overflow-x-auto p-1">
      <table
        t0ActivityHeatmapGrid
        [attr.aria-label]="label()"
        class="border-separate border-spacing-0.75 [--motion-stagger-max:var(--motion-duration-slower)] [--motion-stagger:var(--motion-duration-slower)]"
      >
        <thead aria-hidden="true">
          <tr>
            <td></td>
            @for (month of months(); track $index) {
              <td [colSpan]="month.weeks" [class]="labelClasses">
                <span class="relative block h-(--cell-size)"><span class="absolute start-0 bottom-0">{{ month.name }}</span></span>
              </td>
            }
          </tr>
        </thead>
        <tbody>
          @for (row of rows(); track $index) {
            <tr>
              <th scope="row" [class]="labelClasses">
                <span class="sr-only">{{ row.weekday }}</span>
                @if ($odd) {
                  <span aria-hidden="true" class="block h-(--cell-size) pe-1 leading-(--cell-size)">{{ row.short }}</span>
                }
              </th>
              @for (cell of row.cells; track cell.date) {
                @if (cell.label) {
                  <td
                    [t0ActivityHeatmapDay]="cell"
                    t0TooltipTrigger
                    [controller]="tooltip"
                    [payload]="cell.label"
                    class="cn-activity-heatmap-day size-(--cell-size) min-w-(--cell-size) bg-(--heatmap-color)/8 p-0 outline-offset-1 outline-ring focus-visible:outline-2 data-[level=1]:bg-(--heatmap-color)/25 data-[level=2]:bg-(--heatmap-color)/50 data-[level=3]:bg-(--heatmap-color)/75 data-[level=4]:bg-(--heatmap-color) motion-effects motion-fade motion-zoom print:[--motion-fade-from:1] print:[--motion-zoom-from:1]"
                  ></td>
                } @else {
                  <td class="p-0"></td>
                }
              }
            </tr>
          }
        </tbody>
      </table>
    </div>
    @if (legend(); as ends) {
      <div aria-hidden="true" data-slot="activity-heatmap-legend" class="flex items-center justify-end gap-1">
        <span [class]="labelClasses">{{ ends[0] }}</span>
        @for (level of levels; track level) {
          <span [attr.data-level]="level" [class]="swatchClasses"></span>
        }
        <span [class]="labelClasses">{{ ends[1] }}</span>
      </div>
    }
    @if (weeks()) {
      <ng-container t0Tooltip [controller]="tooltip" [delay]="0" type="label">
        <div t0TooltipContent #tip="t0TooltipContent" class="pointer-events-none">{{ tip.state().payload }}</div>
      </ng-container>
    }
  `,
})
export class ActivityHeatmap {
  /** The count of each day, by its date: `{ '2026-05-04': 3 }`. A day that is not there has 0. */
  readonly data = input.required<Readonly<Record<string, number>>>();
  /** What the grid shows, for a screen reader, such as "Contributions in 2026". */
  readonly label = input.required<string>();
  /** The first day. Unset, it is the first one of `data`. */
  readonly from = input<string>();
  /** The last day. Unset, it is the last one of `data`. */
  readonly to = input<string>();
  /** The count from which each of the levels 1 to 4 starts. Unset, they are quarters of the highest count. */
  readonly thresholds = input<readonly [number, number, number, number]>();
  /** The first day of the week, from 0 for Sunday to 6 for Saturday. Unset, it is that of the language. */
  readonly weekStartsOn = input<number>();
  /** The words at the ends of the legend, or false for no legend. */
  readonly legend = input<readonly [less: string, more: string] | false>(['Less', 'More']);
  /** The text of a day in the tooltip and for a screen reader. Unset, it is "3 on May 4, 2026". */
  readonly getDayLabel = input<(day: ActivityDay) => string>();
  /** The language of the dates and the numbers, such as `de-DE`. Unset, it is the `LOCALE_ID` of the app. */
  readonly locale = input<string>();
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly #locale = inject(LOCALE_ID);
  /** @internal True while the days wait below the screen, to appear week by week. */
  readonly pending = inject(InView).pending;

  readonly #language = computed(() => this.locale() ?? this.#locale);
  readonly #weekStart = computed(() => this.weekStartsOn() ?? firstDayOfWeek(this.#language()));
  readonly #range = computed(
    () => {
      const dates = Object.keys(this.data()).filter(isISODate).sort();
      const from = this.from() ?? dates[0];
      const to = this.to() ?? dates.at(-1);
      if (!isISODate(from) || !isISODate(to) || from > to) return { from: undefined, to: undefined, start: undefined };
      return { from, to, start: startOfWeek(from, this.#weekStart()) };
    },
    { equal: (a, b) => a.from === b.from && a.to === b.to && a.start === b.start },
  );
  /** @internal */
  readonly weeks = computed(() => {
    const { start, to } = this.#range();
    return start ? Math.floor(daysBetween(start, to) / 7) + 1 : 0;
  });

  /** @internal */
  readonly handle = usePrimitive(activityHeatmap, () => this.#range());
  private readonly scroller = viewChild.required<ElementRef<HTMLElement>>('scroller');

  protected readonly tooltip = createTooltipController<string>();
  protected readonly levels = LEVELS;
  protected readonly classes = computed(() => override('grid w-fit max-w-full grid-cols-1 gap-2 [--cell-size:--spacing(3)] [--heatmap-color:var(--primary)]', this.userClass()));
  protected readonly labelClasses = 'cn-activity-heatmap-label p-0 text-start font-normal whitespace-nowrap text-muted-foreground';
  protected readonly swatchClasses =
    'cn-activity-heatmap-day size-(--cell-size) bg-(--heatmap-color)/8 data-[level=1]:bg-(--heatmap-color)/25 data-[level=2]:bg-(--heatmap-color)/50 data-[level=3]:bg-(--heatmap-color)/75 data-[level=4]:bg-(--heatmap-color)';

  readonly #level = computed(() => {
    const thresholds = this.thresholds();
    if (thresholds) return (count: number) => thresholds.filter((from) => count >= from).length as ActivityLevel;
    const highest = Math.max(0, ...Object.values(this.data()));
    return (count: number) => (count > 0 ? Math.ceil((4 * count) / highest) : 0) as ActivityLevel;
  });
  readonly #describe = computed(() => {
    const own = this.getDayLabel();
    if (own) return own;
    const locale = this.#language();
    const numbers = new Intl.NumberFormat(locale);
    return ({ date, count }: ActivityDay) =>
      `${numbers.format(count)} on ${formatDate(date, locale, { day: 'numeric', month: 'short', year: 'numeric' })}`;
  });

  protected readonly rows = computed(() => {
    const { from, to, start } = this.#range();
    if (!start) return [];
    const [long, short] = (['long', 'short'] as const).map((width) => weekdayNames(this.#language(), width, this.#weekStart()));
    const [data, levelOf, describe] = [this.data(), this.#level(), this.#describe()];
    return ROWS.map((row) => ({
      weekday: long![row]!,
      short: short![row]!,
      cells: Array.from({ length: this.weeks() }, (_, col): Cell => {
        const date = addDays(start, col * 7 + row);
        const count = data[date] ?? 0;
        const day = { date, count, level: levelOf(count) };
        return { ...day, row, col, label: date < from || date > to ? '' : describe(day) };
      }),
    }));
  });

  /** The months over the weeks they begin in. One of a single week has no room for its name beside another. */
  protected readonly months = computed(() => {
    const { from, start } = this.#range();
    if (!start) return [];
    const names = monthNames(this.#language(), 'short');
    const months: { key: string; name: string; weeks: number }[] = [];
    for (let col = 0; col < this.weeks(); col++) {
      const first = addDays(start, col * 7);
      const key = (first < from ? from : first).slice(0, 7);
      if (months.at(-1)?.key === key) months.at(-1)!.weeks++;
      else months.push({ key, name: names[Number(key.slice(5)) - 1]!, weeks: 1 });
    }
    return months.map(({ weeks, name }) => ({ weeks, name: weeks > 1 || months.length === 1 ? name : '' }));
  });

  constructor() {
    // Where the weeks do not fit, the last ones show first.
    afterRenderEffect({
      mixedReadWrite: () => {
        this.#range();
        const el = this.scroller().nativeElement;
        el.scrollLeft = isRTL(el) ? -el.scrollWidth : el.scrollWidth;
      },
    });
  }

  /** Moves focus to a day of the grid, such as `2026-05-04`. */
  focusDay(date: string): void {
    this.handle.api.focusDay(date);
  }
}
