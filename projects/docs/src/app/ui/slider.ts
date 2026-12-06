import { Component, input, output } from '@angular/core';
import { Field, FieldDescription, FieldLabel } from '@ui-sdk/angular/field';
import {
  Slider,
  SliderControl,
  SliderIndicator,
  SliderThumb,
  SliderTrack,
  SliderValue,
} from '@ui-sdk/angular/slider';
import type { NumberFormat } from '@ui-sdk/angular/slider';

// Stand-in until the registry ships a slider: ui-sdk's parts, labelled through a field.
@Component({
  selector: 'docs-slider',
  imports: [
    Field,
    FieldDescription,
    FieldLabel,
    Slider,
    SliderControl,
    SliderIndicator,
    SliderThumb,
    SliderTrack,
    SliderValue,
  ],
  host: { class: 'block' },
  template: `
    <div uiField class="grid gap-2">
      <div
        uiSlider
        class="grid gap-2"
        [value]="value()"
        (valueChange)="valueChange.emit(asNumber($event))"
        [min]="min()"
        [max]="max()"
        [step]="step()"
        [format]="format()"
      >
        <div class="flex items-baseline justify-between gap-4">
          <label uiFieldLabel class="text-sm font-medium">{{ label() }}</label>
          <output
            uiSliderValue
            class="font-mono text-xs text-muted-foreground tabular-nums"
          ></output>
        </div>
        <div uiSliderControl class="flex h-5 touch-none items-center select-none">
          <div uiSliderTrack class="relative h-1.5 w-full rounded-full bg-muted">
            <div uiSliderIndicator class="rounded-full bg-primary"></div>
            <div
              uiSliderThumb
              class="motion-effects top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border border-primary bg-background shadow-sm ring-ring/50 has-focus-visible:ring-3 data-dragging:ring-3"
            ></div>
          </div>
        </div>
      </div>
      @if (description()) {
        <p uiFieldDescription class="text-xs text-muted-foreground">{{ description() }}</p>
      }
    </div>
  `,
})
export class DocsSlider {
  readonly label = input.required<string>();
  readonly value = input.required<number>();
  readonly min = input(0);
  readonly max = input(1);
  readonly step = input(0.01);
  readonly format = input<NumberFormat | undefined>(undefined);
  readonly description = input<string | null>(null);
  readonly valueChange = output<number>();

  protected asNumber(value: number | number[]): number {
    return Array.isArray(value) ? value[0] : value;
  }
}
