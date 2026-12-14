import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  EnvironmentInjector,
  Injector,
  Renderer2,
  afterRenderEffect,
  computed,
  createComponent,
  effect,
  inject,
  input,
  booleanAttribute,
  untracked,
  viewChild,
  type ComponentRef,
} from '@angular/core';
import { LucideDynamicIcon, type LucideIconInput } from '@lucide/angular';
import { Axis } from '@unovis/ts/components/axis';
import type { AxisConfigInterface } from '@unovis/ts/components/axis/config';
import { Crosshair } from '@unovis/ts/components/crosshair';
import { Tooltip } from '@unovis/ts/components/tooltip';
import type { TooltipConfigInterface } from '@unovis/ts/components/tooltip/config';
import type { ClassValue } from 'clsx';
import { InView } from '@/lib/in-view';
import { injectMotion, motionOf, type MotionState } from '@/lib/motion-policy';
import { cn } from '@/lib/utils';

const THEMES = { light: '', dark: '.dark' } as const;

export type ChartConfig = Record<
  string,
  { label?: string; icon?: LucideIconInput } & (
    | { color?: string; theme?: never }
    | { color?: never; theme: Record<keyof typeof THEMES, string> }
  )
>;

export type ChartIndicator = 'dot' | 'line' | 'dashed';

/** One series under the pointer, or one legend entry. Recharts calls the list a payload. */
export interface ChartPayloadItem {
  name?: string | number;
  dataKey?: string | number;
  value?: string | number | null;
  color?: string;
  /** `'none'` leaves the item out. */
  type?: string;
  /** The data row the item was read from. */
  payload?: object;
}

export interface ChartTooltipContentInputs {
  active?: boolean;
  payload?: readonly ChartPayloadItem[];
  indicator?: ChartIndicator;
  hideLabel?: boolean;
  hideIndicator?: boolean;
  label?: string | number;
  labelFormatter?: (value: string | number | undefined, payload: readonly ChartPayloadItem[]) => string;
  labelClass?: ClassValue;
  formatter?: (
    value: string | number,
    name: string | number,
    item: ChartPayloadItem,
    index: number,
    payload: object | undefined,
  ) => string;
  color?: string;
  nameKey?: string;
  labelKey?: string;
  class?: ClassValue;
}

const TOOLTIP_DEFAULTS: Record<keyof ChartTooltipContentInputs, unknown> = {
  active: true,
  payload: [],
  indicator: 'dot',
  hideLabel: false,
  hideIndicator: false,
  label: undefined,
  labelFormatter: undefined,
  labelClass: '',
  formatter: undefined,
  color: undefined,
  nameKey: undefined,
  labelKey: undefined,
  class: '',
};

/** What a chart factory gets besides the element to draw in. */
export interface ChartContext {
  readonly config: ChartConfig;
  /** Renders `ChartTooltipContent` with these inputs and returns its element, for a Unovis `template` or `triggers` callback. */
  tooltipContent(inputs: ChartTooltipContentInputs): HTMLElement;
}

/**
 * Draws a Unovis chart in `element`. The container calls `destroy` on what it returns, and shortens its durations to
 * the motion level when that is a Unovis container.
 */
export type ChartFactory = (element: HTMLElement, chart: ChartContext) => { destroy(): void };

interface Timed {
  config?: { duration?: number };
}

/** What `paceChart` reads of a Unovis container. Anything else a factory returns has none of it. */
interface TimedContainer {
  destroy(): void;
  config?: Partial<Record<'component' | 'xAxis' | 'yAxis' | 'crosshair' | 'annotations', Timed>> & {
    duration?: number;
    components?: readonly Timed[];
  };
  render?(): unknown;
}

// The duration the app gave a container or a part, and the one `paceChart` set in its place. A factory may return the
// same part twice, and a level may change, so the app's own is never lost.
const paced = new WeakMap<object, { readonly own: number; readonly set: number }>();

function pace(timed: object, duration: number, speed: number): number {
  const last = paced.get(timed);
  const own = last?.set === duration ? last.own : duration;
  paced.set(timed, { own, set: own * speed });
  return own * speed;
}

/**
 * Sets the durations of a Unovis container and of its parts to the app's own times `speed`. Unovis reads those of the
 * parts in the frame after the container was made, and the one of the container when it asks for that frame. Returns
 * whether the one of the container changed, so a first drawing has to ask again.
 */
function paceChart(chart: TimedContainer, speed: number): boolean {
  const { config } = chart;
  if (!config) return false;
  const { components = [], component, xAxis, yAxis, crosshair, annotations } = config;
  for (const part of [...components, component, xAxis, yAxis, crosshair, annotations]) {
    // A new object, because a part made with no config shares the defaults of Unovis.
    if (part?.config?.duration !== undefined) part.config = { ...part.config, duration: pace(part, part.config.duration, speed) };
  }
  const before = config.duration;
  if (before === undefined) return false;
  config.duration = pace(chart, before, speed);
  return config.duration !== before;
}

const chartSpeed = ({ mode, speed }: MotionState): number => (mode === 'full' ? speed : 0);

/** The `<style>` text that gives each config key its `--color-<key>`, for light and for dark. */
export function chartStyle(id: string, config: ChartConfig): string {
  const colorConfig = Object.entries(config).filter(([, item]) => item.theme ?? item.color);
  if (!colorConfig.length) return '';
  return (Object.keys(THEMES) as (keyof typeof THEMES)[])
    .map((theme) => {
      const lines = colorConfig.map(([key, item]) => {
        const color = item.theme?.[theme] ?? item.color;
        return color ? `  --color-${key}: ${color};` : null;
      });
      return `\n${THEMES[theme]} [data-chart=${id}] {\n${lines.join('\n')}\n}\n`;
    })
    .join('\n');
}

function payloadConfig(config: ChartConfig, item: ChartPayloadItem | undefined, key: string) {
  if (!item) return undefined;
  const own = (item as Record<string, unknown>)[key];
  const row = (item.payload as Record<string, unknown> | undefined)?.[key];
  const labelKey = typeof own === 'string' ? own : typeof row === 'string' ? row : key;
  return labelKey in config ? config[labelKey] : config[key];
}

let nextChartId = 0;

@Directive({
  selector: '[t0ChartStyle]',
  host: { 'data-slot': 'chart-style', hidden: '' },
})
export class ChartStyle {
  readonly id = input.required<string>();
  readonly config = input.required<ChartConfig>();

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const renderer = inject(Renderer2);
    let style: HTMLStyleElement | undefined;
    effect(() => {
      const css = chartStyle(this.id(), this.config());
      if (!css) {
        if (style) renderer.removeChild(host, style);
        style = undefined;
        return;
      }
      if (!style) {
        style = renderer.createElement('style') as HTMLStyleElement;
        renderer.appendChild(host, style);
      }
      style.textContent = css;
    });
  }
}

/**
 * The element `ChartContainer` renders around the drawing, named as an image. Unovis writes its own
 * role and aria-label on the element it draws in, so that element sits inside this one.
 */
@Directive({
  selector: '[t0ChartPlot]',
  host: {
    'data-slot': 'chart-plot',
    role: 'img',
    '[attr.aria-label]': 'label() || null',
    '[attr.aria-hidden]': 'label() ? null : "true"',
  },
})
export class ChartPlot {
  readonly label = input<string>();
}

@Component({
  selector: '[t0ChartContainer]',
  imports: [ChartPlot, ChartStyle, InView],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { 'data-slot': 'chart', '[attr.data-chart]': 'chartId()', '[class]': 'classes()' },
  template: `
    <span t0ChartStyle [id]="chartId()" [config]="config()"></span>
    @if (chart()) {
      <div
        t0ChartPlot
        [label]="label()"
        [class]="plotClasses"
        [style.--vis-crosshair-line-stroke-color]="cursor() ? null : 'transparent'"
      >
        <div #canvas t0InView class="motion-reveal absolute inset-0 [--motion-reveal-distance:0px]"></div>
      </div>
    }
    <ng-content />
  `,
})
export class ChartContainer {
  readonly config = input.required<ChartConfig>();
  readonly id = input<string>();
  readonly chart = input<ChartFactory>();
  /** The accessible name of the drawing. Without one the drawing is hidden from assistive technology. */
  readonly label = input<string>();
  /** Whether a Crosshair draws its line under the pointer. Its tooltip and circles show either way. */
  readonly cursor = input(true, { transform: booleanAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  private readonly unique = `t0-${++nextChartId}`;
  protected readonly chartId = computed(() => `chart-${this.id() ?? this.unique}`);

  protected readonly classes = computed(() =>
    cn('flex aspect-video flex-col justify-center text-xs', this.userClass()),
  );

  protected readonly plotClasses =
    'flex min-h-0 flex-1 text-muted-foreground relative h-full [--vis-font-family:var(--font-sans)] [--vis-axis-tick-label-color:currentColor] [--vis-axis-tick-label-weight:400] [--vis-axis-label-color:currentColor] [--vis-axis-tick-color:var(--border)] [--vis-axis-grid-color:color-mix(in_oklab,var(--border)_50%,transparent)] [--vis-crosshair-line-stroke-color:var(--border)] [--vis-crosshair-circle-stroke-color:transparent] [--vis-plotline-color:var(--border)] [--vis-plotline-label-color:currentColor] [--vis-donut-segment-stroke-color:transparent] [--vis-donut-background-color:var(--muted)] [--vis-donut-central-label-text-color:var(--foreground)] [--vis-donut-central-sub-label-text-color:currentColor] [--vis-radial-bar-background-color:var(--muted)] [--vis-radial-bar-central-label-text-color:var(--foreground)] [--vis-radial-bar-central-sub-label-text-color:currentColor] [--vis-tooltip-background-color:transparent] [--vis-tooltip-border-color:transparent] [--vis-tooltip-box-shadow:none] [--vis-tooltip-padding:0] [--vis-tooltip-text-color:var(--foreground)]';

  private readonly canvas = viewChild<ElementRef<HTMLElement>>('canvas');
  private readonly view = viewChild(InView);
  /** Whether the drawing was hidden below the screen and has come into view. */
  private readonly revealed = computed(
    () => !!this.view()?.entered() && this.canvas()?.nativeElement.dataset['reveal'] === 'shown',
  );
  private readonly injector = inject(Injector);
  private readonly environment = inject(EnvironmentInjector);
  private tooltip: ComponentRef<ChartTooltipContent> | undefined;
  private drawn: TimedContainer | undefined;
  private waiting: ResizeObserver | undefined;

  constructor() {
    afterRenderEffect(() => {
      const factory = this.chart();
      const element = this.canvas()?.nativeElement;
      // Unovis plays its enter animation as it draws, so a chart that comes into view is drawn again.
      this.revealed();
      untracked(() => this.draw(factory, element));
    });
    // The tooltip and the next change of the data take the new level. The drawing itself stays as it is.
    const motion = injectMotion();
    effect(() => {
      const speed = chartSpeed(motion());
      if (this.drawn) paceChart(this.drawn, speed);
    });
    inject(DestroyRef).onDestroy(() => {
      this.clear();
      this.tooltip?.destroy();
    });
  }

  private clear(): void {
    this.waiting?.disconnect();
    this.waiting = undefined;
    this.drawn?.destroy();
    this.drawn = undefined;
  }

  // Unovis measures the element it draws in, so a chart inside a hidden panel waits for its size.
  private draw(factory: ChartFactory | undefined, element: HTMLElement | undefined): void {
    this.clear();
    if (!factory || !element) return;
    const start = () => {
      this.drawn = factory(element, {
        config: this.config(),
        tooltipContent: (inputs) => this.tooltipContent(inputs),
      });
      if (paceChart(this.drawn, chartSpeed(motionOf(element)))) this.drawn.render?.();
    };
    if (element.clientWidth > 0) return start();
    if (typeof ResizeObserver === 'undefined') return;
    this.waiting = new ResizeObserver(() => {
      if (element.clientWidth === 0) return;
      this.waiting?.disconnect();
      this.waiting = undefined;
      start();
    });
    this.waiting.observe(element);
  }

  private tooltipContent(inputs: ChartTooltipContentInputs): HTMLElement {
    this.tooltip ??= createComponent(ChartTooltipContent, {
      environmentInjector: this.environment,
      elementInjector: this.injector,
      hostElement: document.createElement('div'),
    });
    const all = { ...TOOLTIP_DEFAULTS, ...inputs };
    for (const [name, value] of Object.entries(all)) this.tooltip.setInput(name, value);
    this.tooltip.changeDetectorRef.detectChanges();
    return this.tooltip.location.nativeElement as HTMLElement;
  }
}

/**
 * Unovis' Tooltip, placed as Recharts places shadcn's `ChartTooltip`: below and right of the pointer,
 * and above or left of it where the drawing has no room on that side.
 */
export class ChartTooltip extends Tooltip {
  constructor(config: TooltipConfigInterface = {}) {
    // Unovis leaves 4px beside the pointer and 5px under it before the shift. Recharts leaves 10px.
    super({ horizontalShift: 5, verticalShift: 4, ...config });
  }

  override place(pos: { x: number; y: number }): void {
    const room = this.getContainer();
    const tooltip = this.element;
    // 10px from the pointer, and the 10px Unovis keeps between a tooltip and the edge of the drawing.
    const fits = (at: number, size: number, limit: number) => at + size + 20 <= limit;
    this.config.verticalPlacement = fits(pos.y, tooltip.offsetHeight, room.clientHeight) ? 'bottom' : 'top';
    this.overrideHorizontalPlacement(fits(pos.x, tooltip.offsetWidth, room.clientWidth) ? 'right' : 'left');
    super.place(pos);
  }
}

/**
 * Unovis' Crosshair with a `ChartTooltip`. It takes no room at the edges of the drawing, so a line
 * or an area runs from edge to edge as Recharts draws it.
 */
export class ChartCrosshair<Datum> extends Crosshair<Datum> {
  override createTooltip(): Tooltip {
    return new ChartTooltip();
  }

  override get bleed(): { top: number; bottom: number; left: number; right: number } {
    return { top: 0, bottom: 0, left: 0, right: 0 };
  }
}

/**
 * Recharts' layout for `count` bars: each bar has a `count`th of the width and fills 80% of it.
 * Give `xDomain` to the container and `groupPadding` to `GroupedBar`. Unovis alone puts the first
 * and the last bar against the edges and divides the width by one more than `count`.
 */
export function chartBands(count: number): { xDomain: [number, number]; groupPadding: number } {
  return {
    xDomain: [-0.5, count - 0.5],
    groupPadding: Math.max(0, 1 - (0.8 * (count + 1)) / count),
  };
}

/**
 * The ticks Recharts gives a y axis: `count` round numbers, the first at or below `min` and the last
 * at or above `max`. Give the last to `yDomain` and a chart keeps the headroom shadcn's has.
 */
export function chartTicks(min: number, max: number, count = 5): number[] {
  if (!(max > min) || count < 2) return [min];
  for (let correction = 0; ; correction++) {
    const rough = (max - min) / (count - 1);
    const digits = Math.floor(Math.log10(rough)) + 1;
    const unit = (digits === 1 ? 0.1 : 0.05) * 10 ** digits;
    // The quotient is rounded first: 0.8 / 0.05 is a hair above 16 in floating point.
    const step = (Math.ceil(Number((rough / unit).toPrecision(12))) + correction) * unit;
    const middle = min <= 0 && max >= 0 ? 0 : Math.floor((min + max) / 2 / step) * step;
    let below = Math.ceil((middle - min) / step);
    let above = Math.ceil((max - middle) / step);
    const spare = count - (below + above + 1);
    if (spare < 0) continue;
    if (max > 0) above += spare;
    else below += spare;
    return Array.from({ length: count }, (_, index) =>
      Number((middle + (index - below) * step).toPrecision(12)),
    );
  }
}

/**
 * Recharts' room around the plot: the `margin` of the chart, 30px under it for an x axis and 60px
 * left of it for a y axis. Spread it into the config of an `XYContainer`. A chart with no `margin`
 * has 5px on each side, and a side left out of `margin` has none. Unovis alone sizes the room from
 * the labels, and widens it for a first or last label that hangs over the edge of the plot.
 */
export function chartFrame(
  margin?: { top?: number; right?: number; bottom?: number; left?: number },
  axes: { x?: boolean; y?: boolean } = { x: true },
): {
  autoMargin: false;
  margin: { top: number; right: number; bottom: number; left: number };
  bleed: { top: number; right: number; bottom: number; left: number };
} {
  const { top = 0, right = 0, bottom = 0, left = 0 } = margin ?? { top: 5, right: 5, bottom: 5, left: 5 };
  return {
    autoMargin: false,
    margin: { top, right, bottom: bottom + (axes.x ? 30 : 0), left: left + (axes.y ? 60 : 0) },
    // An area with a line keeps half the width of the line free above it. Recharts draws to the edge.
    bleed: { top: 0, right: 0, bottom: 0, left: 0 },
  };
}

/**
 * shadcn's `<XAxis tickLine={false} axisLine={false} tickMargin={8} />`: the labels alone, on every
 * width. `config` adds to it or replaces a part of it.
 */
export function chartXAxis<Datum>(config: AxisConfigInterface<Datum> = {}): Axis<Datum> {
  return new Axis<Datum>({
    type: 'x',
    gridLine: false,
    domainLine: false,
    tickLine: false,
    // Recharts hangs a label 0.71em under its 6px tick and the 8px of `tickMargin`. Unovis centers the
    // label on a line half the font size under tick and padding, which is 1.5px lower at 12px.
    tickPadding: 6.5,
    // Unovis keeps only the two ends of the axis on a chart under 250px.
    minMaxTicksOnlyWhenWidthIsLess: 0,
    ...config,
  });
}

/**
 * shadcn's `<CartesianGrid vertical={false} />` with `<YAxis tickLine={false} axisLine={false} tickMargin={8} />`:
 * a line across the plot and a label at each of `ticks`, which `chartTicks` returns.
 */
export function chartYAxis<Datum>(
  ticks: readonly number[],
  config: AxisConfigInterface<Datum> = {},
): Axis<Datum> {
  return new Axis<Datum>({
    type: 'y',
    domainLine: false,
    tickLine: false,
    tickPadding: 8,
    tickValues: [...ticks],
    ...config,
  });
}

/** shadcn's `<CartesianGrid vertical={false} />` in a chart with no y axis: the lines of `chartYAxis` and no labels. */
export function chartGrid<Datum>(ticks: readonly number[]): Axis<Datum> {
  return chartYAxis<Datum>(ticks, { tickFormat: () => '' });
}

/**
 * The payload Recharts builds for a tooltip or a legend: one item for each of `keys`, colored
 * `var(--color-<key>)`. Give `row` for a tooltip, and leave it out for a legend.
 */
export function chartPayload<Row extends object>(
  keys: readonly (keyof Row & string)[],
  row?: Row,
): ChartPayloadItem[] {
  return keys.map((key) => ({
    dataKey: key,
    name: key,
    value: row?.[key] as ChartPayloadItem['value'],
    color: `var(--color-${key})`,
    payload: row,
  }));
}

interface TooltipRow {
  readonly formatted: string | undefined;
  readonly icon: LucideIconInput | undefined;
  readonly color: string | undefined;
  readonly label: string | number | undefined;
  readonly value: string | undefined;
}

@Component({
  selector: '[t0ChartTooltipContent]',
  imports: [LucideDynamicIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    'data-slot': 'chart-tooltip-content',
    '[class]': 'classes()',
    '[attr.hidden]': 'shown() ? null : ""',
  },
  template: `
    @if (shown()) {
      @if (!nestLabel() && tooltipLabel(); as heading) {
        <div [class]="labelClasses()">{{ heading.text }}</div>
      }
      <div class="grid gap-1.5">
        @for (row of rows(); track $index) {
          <div [class]="rowClasses()">
            @if (row.formatted !== undefined) {
              {{ row.formatted }}
            } @else {
              @if (row.icon) {
                <svg [lucideIcon]="row.icon" />
              } @else if (!hideIndicator()) {
                <div
                  data-slot="chart-tooltip-indicator"
                  [class]="indicatorClasses()"
                  [style.--color-bg]="row.color"
                  [style.--color-border]="row.color"
                ></div>
              }
              <div [class]="bodyClasses()">
                <div class="grid gap-1.5">
                  @if (nestLabel() && tooltipLabel(); as heading) {
                    <div [class]="labelClasses()">{{ heading.text }}</div>
                  }
                  <span [class]="nameClasses">{{ row.label }}</span>
                </div>
                @if (row.value !== undefined) {
                  <span [class]="valueClasses">{{ row.value }}</span>
                }
              </div>
            }
          </div>
        }
      </div>
    }
  `,
})
export class ChartTooltipContent {
  readonly active = input(true);
  readonly payload = input<readonly ChartPayloadItem[]>([]);
  readonly indicator = input<ChartIndicator>('dot');
  readonly hideLabel = input(false, { transform: booleanAttribute });
  readonly hideIndicator = input(false, { transform: booleanAttribute });
  readonly label = input<string | number>();
  readonly labelFormatter = input<ChartTooltipContentInputs['labelFormatter']>();
  readonly labelClass = input<ClassValue>('');
  readonly formatter = input<ChartTooltipContentInputs['formatter']>();
  readonly color = input<string>();
  readonly nameKey = input<string>();
  readonly labelKey = input<string>();
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  private readonly config = inject(ChartContainer).config;

  protected readonly shown = computed(() => this.active() && this.payload().length > 0);
  protected readonly nestLabel = computed(
    () => this.payload().length === 1 && this.indicator() !== 'dot',
  );

  protected readonly classes = computed(() =>
    cn(
      'cn-chart-tooltip grid min-w-32 items-start',
      this.userClass(),
    ),
  );
  protected readonly labelClasses = computed(() => cn('font-medium', this.labelClass()));
  protected readonly rowClasses = computed(() =>
    cn(
      'flex w-full flex-wrap items-stretch gap-2 [&>svg]:h-2.5 [&>svg]:w-2.5 [&>svg]:text-muted-foreground',
      this.indicator() === 'dot' && 'items-center',
    ),
  );
  protected readonly indicatorClasses = computed(() =>
    cn(
      'shrink-0 rounded-[2px] border-(--color-border) bg-(--color-bg)',
      this.indicator() === 'dot' && 'h-2.5 w-2.5',
      this.indicator() === 'line' && 'w-1',
      this.indicator() === 'dashed' && 'w-0 border-[1.5px] border-dashed bg-transparent',
      this.nestLabel() && this.indicator() === 'dashed' && 'my-0.5',
    ),
  );
  protected readonly bodyClasses = computed(() =>
    cn('flex flex-1 justify-between leading-none', this.nestLabel() ? 'items-end' : 'items-center'),
  );
  protected readonly nameClasses = 'text-muted-foreground';
  protected readonly valueClasses = 'font-mono font-medium text-foreground tabular-nums';

  protected readonly tooltipLabel = computed(() => {
    const payload = this.payload();
    if (this.hideLabel() || !payload.length) return null;
    const [item] = payload;
    const config = this.config();
    const label = this.label();
    const labelKey = this.labelKey();
    const key = `${labelKey ?? item.dataKey ?? item.name ?? 'value'}`;
    const value =
      !labelKey && typeof label === 'string'
        ? (config[label]?.label ?? label)
        : payloadConfig(config, item, key)?.label;
    const format = this.labelFormatter();
    if (format) return { text: format(value, payload) };
    return value ? { text: value } : null;
  });

  protected readonly rows = computed<TooltipRow[]>(() => {
    const config = this.config();
    const format = this.formatter();
    return this.payload()
      .filter((item) => item.type !== 'none')
      .map((item, index) => {
        const key = `${this.nameKey() ?? item.name ?? item.dataKey ?? 'value'}`;
        const itemConfig = payloadConfig(config, item, key);
        const { value } = item;
        return {
          formatted:
            format && value != null && item.name
              ? format(value, item.name, item, index, item.payload)
              : undefined,
          icon: itemConfig?.icon,
          color: this.color() ?? (item.payload as { fill?: string } | undefined)?.fill ?? item.color,
          label: itemConfig?.label ?? item.name,
          value:
            value == null ? undefined : typeof value === 'number' ? value.toLocaleString() : value,
        };
      });
  });
}

interface LegendRow {
  readonly icon: LucideIconInput | undefined;
  readonly color: string | undefined;
  readonly label: string | undefined;
}

@Component({
  selector: '[t0ChartLegendContent]',
  imports: [LucideDynamicIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    'data-slot': 'chart-legend-content',
    '[class]': 'classes()',
    '[attr.hidden]': 'payload().length ? null : ""',
  },
  template: `
    @for (row of rows(); track $index) {
      <div class="flex items-center gap-1.5 [&>svg]:h-3 [&>svg]:w-3 [&>svg]:text-muted-foreground">
        @if (row.icon) {
          <svg [lucideIcon]="row.icon" />
        } @else {
          <div
            data-slot="chart-legend-indicator"
            class="h-2 w-2 shrink-0 rounded-[2px]"
            [style.background-color]="row.color"
          ></div>
        }
        {{ row.label }}
      </div>
    }
  `,
})
export class ChartLegendContent {
  readonly payload = input<readonly ChartPayloadItem[]>([]);
  readonly hideIcon = input(false, { transform: booleanAttribute });
  readonly verticalAlign = input<'top' | 'bottom'>('bottom');
  readonly nameKey = input<string>();
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  private readonly config = inject(ChartContainer).config;

  protected readonly classes = computed(() =>
    cn(
      'flex items-center justify-center gap-4',
      this.verticalAlign() === 'top' ? 'order-first pb-3' : 'pt-3',
      this.userClass(),
    ),
  );

  protected readonly rows = computed<LegendRow[]>(() => {
    const config = this.config();
    return this.payload()
      .filter((item) => item.type !== 'none')
      .map((item) => {
        const itemConfig = payloadConfig(config, item, `${this.nameKey() ?? item.dataKey ?? 'value'}`);
        return {
          icon: this.hideIcon() ? undefined : itemConfig?.icon,
          color: item.color,
          label: itemConfig?.label,
        };
      });
  });
}
