import { Component, Directive, computed, inject, input, numberAttribute } from '@angular/core';
import {
  Meter as MeterPrimitive,
  MeterIndicator as MeterIndicatorPrimitive,
  MeterLabel as MeterLabelPrimitive,
  MeterTrack as MeterTrackPrimitive,
  MeterValue as MeterValuePrimitive,
} from '@ui-sdk/angular/meter';
import type { ClassValue } from 'clsx';
import { override } from '@/lib/utils';

export type MeterLevel = 'good' | 'warning' | 'critical';

export interface MeterRange {
  readonly value: number;
  readonly min?: number;
  readonly max?: number;
  readonly low?: number;
  readonly high?: number;
  readonly optimum?: number;
}

/**
 * How good a value is, by the rules of the HTML `<meter>` element. `low` and `high` split the range
 * into three parts, and the part that holds `optimum` is the good one. The part next to it is a
 * warning, and the one after that is critical. Without `optimum` the best value is
 * halfway between `min` and `max`, and the part that holds it is the good one.
 */
export function meterLevel({ value, min = 0, max = 100, low = min, high = max, optimum = (min + max) / 2 }: MeterRange): MeterLevel {
  const at = Math.min(Math.max(value, min), max);
  if (optimum < low) return at <= low ? 'good' : at <= high ? 'warning' : 'critical';
  if (optimum > high) return at >= high ? 'good' : at >= low ? 'warning' : 'critical';
  return at < low || at > high ? 'warning' : 'good';
}

/** A number, or undefined for an input that is not set. */
export const optionalNumber = (value: unknown): number | undefined => (value == null ? undefined : numberAttribute(value));

// The theme has no color for a warning, so it is `--destructive` turned to amber and a step lighter,
// which is 3.4:1 on the track in light. A tenth lighter would be 2.8:1.
// It follows the theme and its dark mode.
@Directive({
  selector: '[t0MeterIndicator]',
  hostDirectives: [MeterIndicatorPrimitive],
  host: { '[class]': 'classes()', '[attr.data-level]': 'level()' },
})
export class MeterIndicator {
  readonly userClass = input<ClassValue>('', { alias: 'class' });
  readonly state = inject(MeterIndicatorPrimitive).state;

  private readonly meter = inject(Meter, { optional: true });

  protected readonly level = computed(() => this.meter?.level());
  protected readonly classes = computed(() =>
    override(
      'cn-progress-indicator motion-morph h-full data-[level=critical]:bg-destructive data-[level=warning]:bg-[oklch(from_var(--destructive)_calc(l_+_0.05)_calc(c*0.7)_60)]',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0MeterTrack]',
  hostDirectives: [MeterTrackPrimitive],
  host: { '[class]': 'classes()' },
})
export class MeterTrack {
  readonly userClass = input<ClassValue>('', { alias: 'class' });
  readonly state = inject(MeterTrackPrimitive).state;

  protected readonly classes = computed(() =>
    override('cn-progress-track relative flex w-full items-center overflow-x-hidden', this.userClass()),
  );
}

@Directive({
  selector: '[t0MeterLabel]',
  hostDirectives: [MeterLabelPrimitive],
  host: { '[class]': 'classes()' },
})
export class MeterLabel {
  readonly userClass = input<ClassValue>('', { alias: 'class' });
  readonly state = inject(MeterLabelPrimitive).state;

  protected readonly classes = computed(() => override('cn-progress-label', this.userClass()));
}

@Directive({
  selector: '[t0MeterValue]',
  exportAs: 't0MeterValue',
  hostDirectives: [MeterValuePrimitive],
  host: { '[class]': 'classes()' },
})
export class MeterValue {
  readonly userClass = input<ClassValue>('', { alias: 'class' });
  readonly state = inject(MeterValuePrimitive).state;

  protected readonly classes = computed(() => override('cn-progress-value', this.userClass()));
}

@Component({
  selector: '[t0Meter]',
  exportAs: 't0Meter',
  imports: [MeterIndicator, MeterTrack],
  hostDirectives: [
    {
      directive: MeterPrimitive,
      inputs: ['value', 'min', 'max', 'format', 'locale', 'getValueLabel', 'debug'],
    },
  ],
  host: { '[class]': 'classes()', '[attr.data-level]': 'level()' },
  template: `<ng-content /><div t0MeterTrack><div t0MeterIndicator></div></div>`,
})
export class Meter {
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

  protected readonly classes = computed(() => override('flex flex-wrap gap-3', this.userClass()));
}
