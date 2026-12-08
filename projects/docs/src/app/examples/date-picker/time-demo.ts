import { Component, computed, signal } from '@angular/core';
import { LucideChevronDown } from '@lucide/angular';
import { formatDate } from '@ui-sdk/core/date';
import type { CalendarValue } from '@ui-sdk/angular/calendar';
import { Calendar } from '@/components/ui/calendar/calendar';
import { Field, FieldControl, FieldGroup, FieldLabel } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover/popover';
import { PopupLazy } from '@/lib/popup';

// Upstream's time input also takes bg-background. override() would let it drop the input's
// dark:bg-input/30, which React's merge keeps, so it is left out.
@Component({
  selector: 'docs-date-picker-time-demo',
  imports: [Calendar, Field, FieldControl, FieldGroup, FieldLabel, Input, LucideChevronDown, Popover, PopoverContent, PopoverTrigger, PopupLazy],
  template: `
    <div t0FieldGroup class="mx-auto max-w-xs flex-row">
      <div t0Field>
        <label t0FieldLabel>Date</label>
        <ng-container t0Popover [(open)]="open">
          <button t0PopoverTrigger t0FieldControl variant="outline" class="w-32 justify-between font-normal">
            {{ label() || 'Select date' }}
            <svg lucideChevronDown data-icon="inline-end" />
          </button>
          <div t0PopoverContent align="start" class="w-auto overflow-hidden p-0">
            <ng-container *t0PopupLazy>
              <div
                t0Calendar
                aria-label="Date"
                mode="single"
                captionLayout="dropdown"
                monthFormat="short"
                [(value)]="date"
                (valueChange)="open.set(false)"
              ></div>
            </ng-container>
          </div>
        </ng-container>
      </div>
      <div t0Field class="w-32">
        <label t0FieldLabel>Time</label>
        <input
          t0Input
          type="time"
          step="1"
          defaultValue="10:30:00"
          class="appearance-none [&::-webkit-calendar-picker-indicator]:hidden [&::-webkit-calendar-picker-indicator]:appearance-none"
        />
      </div>
    </div>
  `,
})
export class DatePickerTimeDemo {
  protected readonly open = signal(false);
  protected readonly date = signal<CalendarValue>(null);
  protected readonly label = computed(() => {
    const date = this.date();
    return typeof date === 'string' ? formatDate(date, 'en-US', { dateStyle: 'long' }) : '';
  });
}
