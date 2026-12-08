import { Component, computed, signal } from '@angular/core';
import { LucideChevronDown } from '@lucide/angular';
import { formatDate } from '@ui-sdk/core/date';
import type { CalendarValue } from '@ui-sdk/angular/calendar';
import { Calendar } from '@/components/ui/calendar/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover/popover';
import { PopupLazy } from '@/lib/popup';

@Component({
  selector: 'docs-date-picker-demo-demo',
  imports: [Calendar, LucideChevronDown, Popover, PopoverContent, PopoverTrigger, PopupLazy],
  template: `
    <ng-container t0Popover>
      <button
        t0PopoverTrigger
        variant="outline"
        [attr.data-empty]="!date()"
        class="w-[212px] justify-between text-left font-normal data-[empty=true]:text-muted-foreground"
      >
        @if (label(); as label) {
          {{ label }}
        } @else {
          <span>Pick a date</span>
        }
        <svg lucideChevronDown data-icon="inline-end" />
      </button>
      <div t0PopoverContent align="start" class="w-auto p-0">
        <ng-container *t0PopupLazy>
          <div t0Calendar aria-label="Date" mode="single" [(value)]="date"></div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class DatePickerDemo {
  protected readonly date = signal<CalendarValue>(null);
  protected readonly label = computed(() => {
    const date = this.date();
    return typeof date === 'string' ? formatDate(date, 'en-US', { dateStyle: 'long' }) : '';
  });
}
