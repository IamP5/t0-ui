import { Component, DestroyRef, Directive, ElementRef, afterNextRender, computed, inject, input, signal } from '@angular/core';
import {
  Meter as MeterPrimitive,
  MeterLabel as MeterLabelPrimitive,
  MeterValue as MeterValuePrimitive,
} from '@ui-sdk/angular/meter';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ClassValue } from 'clsx';
import { meterLevel, optionalNumber } from '@/components/ui/usage-meter/usage-meter';
import { InView } from '@/lib/in-view';
import { override } from '@/lib/utils';

export type GaugeShape = 'arc' | 'half' | 'ring';

// Each arc is drawn clockwise around 50,50 with a radius of 44, so a line up to 12 wide stays inside
// the box. The gap of `arc` is the bottom quarter. `ring` starts at the top.
const SHAPES: Record<GaugeShape, { readonly box: string; readonly path: string }> = {
  arc: { box: '0 0 100 88', path: 'M18.887 81.113A44 44 0 1 1 81.113 81.113' },
  half: { box: '0 0 100 56', path: 'M6 50A44 44 0 0 1 94 50' },
  ring: { box: '0 0 100 100', path: 'M50 6A44 44 0 0 1 50 94A44 44 0 0 1 50 6' },
};

export const gaugeVariants = cva('group/gauge relative block max-w-full shrink-0', {
  variants: {
    size: {
      sm: 'w-24',
      default: 'w-40',
      lg: 'w-56',
    },
  },
  defaultVariants: {
    size: 'default',
  },
});

// The sweep starts when the gauge is well on the screen. Until then the dial is empty, so the value
// is hidden too, and fades in with the sweep.
export const gaugeValueVariants = cva(
  'motion-effects font-heading font-semibold text-foreground tabular-nums not-print:group-data-[reveal=pending]/gauge:opacity-0',
  {
    variants: {
      size: {
        sm: 'text-lg/none',
        default: 'text-2xl/none',
        lg: 'text-4xl/none',
      },
    },
    defaultVariants: {
      size: 'default',
    },
  },
);

export type GaugeVariants = VariantProps<typeof gaugeVariants>;
export type GaugeValueVariants = VariantProps<typeof gaugeValueVariants>;
export type GaugeSize = NonNullable<GaugeVariants['size']>;

@Component({
  selector: '[t0GaugeTrack]',
  host: { 'data-slot': 'gauge-track', '[class]': 'classes()' },
  template: `<svg:path [attr.d]="path()" class="cn-gauge-line" />`,
})
export class GaugeTrack {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  private readonly gauge = inject(Gauge);

  protected readonly path = computed(() => SHAPES[this.gauge.shape()].path);
  protected readonly classes = computed(() => override('stroke-muted', this.userClass()));
}

// The color fades on the group and the line inherits it, because the line has the transition of its
// length. The color of a warning is the one of `MeterIndicator`.
@Component({
  selector: '[t0GaugeIndicator]',
  host: { 'data-slot': 'gauge-indicator', '[class]': 'classes()', '[attr.data-level]': 'level()' },
  template: `
    <svg:path
      pathLength="1"
      [attr.d]="path()"
      [style.--gauge-amount]="amount()"
      class="cn-gauge-line motion-draw [--motion-draw-amount:var(--gauge-amount)] not-print:group-data-[reveal=pending]/gauge:[--motion-draw-amount:0]"
    />
  `,
})
export class GaugeIndicator {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  private readonly gauge = inject(Gauge);

  protected readonly path = computed(() => SHAPES[this.gauge.shape()].path);
  protected readonly amount = computed(() => this.gauge.state().percent / 100);
  protected readonly level = computed(() => this.gauge.level());
  protected readonly classes = computed(() =>
    override(
      'motion-effects stroke-primary data-[level=critical]:stroke-destructive data-[level=warning]:stroke-[oklch(from_var(--destructive)_calc(l_+_0.05)_calc(c*0.7)_60)]',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0GaugeValue]',
  exportAs: 't0GaugeValue',
  hostDirectives: [MeterValuePrimitive],
  host: { '[class]': 'classes()' },
})
export class GaugeValue {
  readonly userClass = input<ClassValue>('', { alias: 'class' });
  readonly state = inject(MeterValuePrimitive).state;

  private readonly gauge = inject(Gauge);

  protected readonly classes = computed(() => override(gaugeValueVariants({ size: this.gauge.size() }), this.userClass()));
}

@Directive({
  selector: '[t0GaugeLabel]',
  hostDirectives: [MeterLabelPrimitive],
  host: { '[class]': 'classes()' },
})
export class GaugeLabel {
  readonly userClass = input<ClassValue>('', { alias: 'class' });
  readonly state = inject(MeterLabelPrimitive).state;

  protected readonly classes = computed(() => override('text-xs text-balance text-muted-foreground', this.userClass()));
}

@Component({
  selector: '[t0Gauge]',
  exportAs: 't0Gauge',
  imports: [GaugeIndicator, GaugeTrack],
  hostDirectives: [
    {
      directive: MeterPrimitive,
      inputs: ['value', 'min', 'max', 'format', 'locale', 'getValueLabel', 'debug'],
    },
    InView,
  ],
  host: {
    '[class]': 'classes()',
    '[attr.data-level]': 'level()',
    '[attr.data-shape]': 'shape()',
    '[attr.data-size]': 'size()',
  },
  template: `
    <svg aria-hidden="true" fill="none" [attr.viewBox]="box()" class="block w-full">
      <g t0GaugeTrack></g>
      <g t0GaugeIndicator></g>
    </svg>
    <div
      class="absolute inset-x-0 top-0 flex aspect-square flex-col items-center justify-center gap-1 px-[15%] text-center group-data-[shape=half]/gauge:top-auto group-data-[shape=half]/gauge:bottom-0 group-data-[shape=half]/gauge:aspect-auto"
    >
      <ng-content />
    </div>
  `,
})
export class Gauge {
  /** Three quarters of a circle, half of one, or a whole one. */
  readonly shape = input<GaugeShape>('arc');
  readonly size = input<GaugeSize>('default');
  /** The end of the low part of the range, in the unit of `value`. */
  readonly low = input(undefined, { transform: optionalNumber });
  /** The start of the high part of the range, in the unit of `value`. */
  readonly high = input(undefined, { transform: optionalNumber });
  /** The best value. The part of the range that holds it is the good one. */
  readonly optimum = input(undefined, { transform: optionalNumber });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  private readonly primitive = inject(MeterPrimitive);

  readonly state = this.primitive.state;
  /** `good`, `warning` or `critical`, by `low`, `high` and `optimum`. */
  readonly level = computed(() =>
    meterLevel({
      value: this.primitive.value(),
      min: this.primitive.min(),
      max: this.primitive.max(),
      low: this.low(),
      high: this.high(),
      optimum: this.optimum(),
    }),
  );
  readonly #inView = inject(InView);
  readonly #held = signal(false);
  /**
   * True while the line is empty because the gauge is below the screen. The line sweeps from zero when
   * it turns false. A gauge that has nothing to sweep, such as one on the screen at load, is never pending.
   */
  readonly pending = computed(() => this.#held() && !this.#inView.entered());

  protected readonly box = computed(() => SHAPES[this.shape()].box);
  protected readonly classes = computed(() => override(gaugeVariants({ size: this.size() }), this.userClass()));

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    let observer: IntersectionObserver | undefined;
    // `t0InView` says with an attribute alone that it holds its host back, and does so in its first
    // answer. It began to watch before this one, so it has answered when this one does.
    afterNextRender({
      read: () => {
        if (typeof IntersectionObserver === 'undefined') return;
        observer = new IntersectionObserver(() => {
          observer!.disconnect();
          this.#held.set(host.dataset['reveal'] === 'pending');
        });
        observer.observe(host);
      },
    });
    inject(DestroyRef).onDestroy(() => observer?.disconnect());
  }
}
