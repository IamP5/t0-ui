import { Component, computed, signal } from '@angular/core';
import { LucideCalendar } from '@lucide/angular';
import { addDays, formatDate, isoDate } from '@ui-sdk/core/date';
import type { CalendarValue } from '@ui-sdk/angular/calendar';
import { Calendar } from '@/components/ui/calendar/calendar';
import { Field, FieldControl, FieldLabel } from '@/components/ui/field/field';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover/popover';
import { PopupLazy } from '@/lib/popup';

const short = (date: string) => formatDate(date, 'en-US', { month: 'short', day: '2-digit', year: 'numeric' });

// Upstream's trigger also takes px-2.5, the button's own padding. override() would let it drop the
// button's pl-2 beside the icon, which React's merge keeps, so it is left out.
@Component({
  selector: 'docs-date-picker-range-demo',
  imports: [Calendar, Field, FieldControl, FieldLabel, LucideCalendar, Popover, PopoverContent, PopoverTrigger, PopupLazy],
  template: `
    <div t0Field class="mx-auto w-60">
      <label t0FieldLabel>Date Picker Range</label>
      <ng-container t0Popover>
        <button t0PopoverTrigger t0FieldControl variant="outline" class="justify-start font-normal">
          <svg lucideCalendar data-icon="inline-start" />
          @if (label(); as label) {
            {{ label }}
          } @else {
            <span>Pick a date</span>
          }
        </button>
        <div t0PopoverContent align="start" class="w-auto p-0">
          <ng-container *t0PopupLazy>
            <div t0Calendar aria-label="Date range" mode="range" [(value)]="date" [months]="2"></div>
          </ng-container>
        </div>
      </ng-container>
    </div>
  `,
})
export class DatePickerRangeDemo {
  readonly #from = isoDate(new Date().getFullYear(), 1, 20)!;

  protected readonly date = signal<CalendarValue>([this.#from, addDays(this.#from, 20)]);
  protected readonly label = computed(() => {
    const date = this.date();
    if (!Array.isArray(date) || date.length !== 2) return '';
    return short(date[0]) + ' - ' + short(date[1]);
  });
}
