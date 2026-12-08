import { Component, computed, signal } from '@angular/core';
import { formatDate, isoDate, todayDate } from '@ui-sdk/core/date';
import type { CalendarValue } from '@ui-sdk/angular/calendar';
import { Calendar } from '@/components/ui/calendar/calendar';
import { Field, FieldControl, FieldLabel } from '@/components/ui/field/field';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover/popover';
import { PopupLazy } from '@/lib/popup';

@Component({
  selector: 'docs-date-picker-dob-demo',
  imports: [Calendar, Field, FieldControl, FieldLabel, Popover, PopoverContent, PopoverTrigger, PopupLazy],
  template: `
    <div t0Field class="mx-auto w-44">
      <label t0FieldLabel>Date of birth</label>
      <ng-container t0Popover [(open)]="open">
        <button t0PopoverTrigger t0FieldControl variant="outline" class="justify-start font-normal">
          {{ label() || 'Select date' }}
        </button>
        <div t0PopoverContent align="start" class="w-auto overflow-hidden p-0">
          <ng-container *t0PopupLazy>
            <div
              t0Calendar
              aria-label="Date of birth"
              mode="single"
              captionLayout="dropdown"
              monthFormat="short"
              [min]="min"
              [max]="max"
              [(value)]="date"
              (valueChange)="open.set(false)"
            ></div>
          </ng-container>
        </div>
      </ng-container>
    </div>
  `,
})
export class DatePickerDobDemo {
  protected readonly max = todayDate();
  protected readonly min = isoDate(Number(this.max.slice(0, 4)) - 100, 1, 1)!;
  protected readonly open = signal(false);
  protected readonly date = signal<CalendarValue>(null);
  protected readonly label = computed(() => {
    const date = this.date();
    return typeof date === 'string' ? formatDate(date, 'en-US', { year: 'numeric', month: 'numeric', day: 'numeric' }) : '';
  });
}
