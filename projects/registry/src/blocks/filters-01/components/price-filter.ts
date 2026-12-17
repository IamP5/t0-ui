import { Component, computed, input, output } from '@angular/core';
import { LucideChevronDown } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import { Popover, PopoverContent, PopoverHeader, PopoverTitle, PopoverTrigger } from '@/components/ui/popover/popover';
import { Slider, SliderHistogram } from '@/components/ui/slider/slider';
import { PopupLazy } from '@/lib/popup';
import { MAX_PRICE, STAYS } from './stays';

export type PriceRange = readonly [low: number, high: number];

export const ANY_PRICE: PriceRange = [0, MAX_PRICE];

@Component({
  selector: 't0-price-filter',
  imports: [Button, LucideChevronDown, Popover, PopoverContent, PopoverHeader, PopoverTitle, PopoverTrigger, PopupLazy, Slider, SliderHistogram],
  host: { class: 'contents' },
  template: `
    <ng-container t0Popover presentation="auto">
      <!-- A chip has a shape of its own in each style, which a button cannot take. So this one stands at the end of the row, as a button of the style, and is filled while a range is set. -->
      <button t0PopoverTrigger [variant]="active() ? 'secondary' : 'outline'" size="sm" class="ms-auto tabular-nums">
        {{ active() ? 'Price: ' + text() : 'Price' }}
        <svg lucideChevronDown data-icon="inline-end" class="motion-morph group-aria-expanded/button:rotate-180" />
      </button>
      <div t0PopoverContent align="start">
        <ng-container *t0PopupLazy>
          <div t0PopoverHeader class="flex-row items-center justify-between gap-2">
            <h2 t0PopoverTitle>Price per night</h2>
            <span class="text-sm text-muted-foreground tabular-nums">{{ text() }}</span>
          </div>
          <div
            t0Slider
            aria-label="Price per night"
            [thumbLabels]="['Lowest price', 'Highest price']"
            [value]="[range()[0], range()[1]]"
            (valueChange)="change($event)"
            [max]="max"
            [step]="5"
            [minStepsBetweenThumbs]="2"
            [format]="dollars"
          >
            <div t0SliderHistogram [values]="prices" [bins]="15"></div>
          </div>
          <button t0Button variant="outline" size="sm" focusableWhenDisabled [disabled]="!active()" (action)="rangeChange.emit(any)">Any price</button>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class PriceFilter {
  readonly range = input.required<PriceRange>();
  readonly rangeChange = output<PriceRange>();

  protected readonly any = ANY_PRICE;
  protected readonly max = MAX_PRICE;
  protected readonly prices = STAYS.map(({ price }) => price);
  protected readonly active = computed(() => this.range()[0] > 0 || this.range()[1] < MAX_PRICE);
  protected readonly text = computed(() => this.dollars(this.range()[0]) + ' to ' + this.dollars(this.range()[1]));
  protected readonly dollars = (value: number) => '$' + value;

  protected change(value: number | number[]): void {
    const [low = 0, high = MAX_PRICE] = [value].flat();
    this.rangeChange.emit([low, high]);
  }
}
