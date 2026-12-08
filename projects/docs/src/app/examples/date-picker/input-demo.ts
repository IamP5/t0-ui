import { Component, signal } from '@angular/core';
import { LucideCalendar } from '@lucide/angular';
import { formatDate, parseDate } from '@ui-sdk/core/date';
import type { CalendarValue } from '@ui-sdk/angular/calendar';
import { Calendar } from '@/components/ui/calendar/calendar';
import { Field, FieldLabel } from '@/components/ui/field/field';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
  inputGroupButtonVariants,
} from '@/components/ui/input-group/input-group';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover/popover';
import { PopupLazy } from '@/lib/popup';

const long = (date: string) => formatDate(date, 'en-US', { day: '2-digit', month: 'long', year: 'numeric' });

// Upstream's field is w-48. max-w-48 draws it at the same 192 px without setting a width narrower than
// the input's own. A popover trigger is a ui-sdk part, so it takes the input group button's classes instead of being a
// t0InputGroupButton: one element holds one ui-sdk part.
@Component({
  selector: 'docs-date-picker-input-demo',
  imports: [Calendar, Field, FieldLabel, InputGroup, InputGroupAddon, InputGroupInput, LucideCalendar, Popover, PopoverContent, PopoverTrigger, PopupLazy],
  template: `
    <div t0Field class="mx-auto max-w-48">
      <label t0FieldLabel>Subscription Date</label>
      <div t0InputGroup>
        <input
          t0InputGroupInput
          placeholder="June 01, 2025"
          [value]="text()"
          (valueChange)="type($event)"
          (keydown.arrowdown)="$event.preventDefault(); open.set(true)"
        />
        <div t0InputGroupAddon align="inline-end">
          <ng-container t0Popover [(open)]="open">
            <button t0PopoverTrigger variant="ghost" [class]="iconButton" aria-label="Select date">
              <svg lucideCalendar />
            </button>
            <div t0PopoverContent align="end" [alignOffset]="-8" [sideOffset]="10" class="w-auto overflow-hidden p-0">
              <ng-container *t0PopupLazy>
                <div t0Calendar aria-label="Subscription date" mode="single" [(value)]="date" [(month)]="month" (valueChange)="pick($event)"></div>
              </ng-container>
            </div>
          </ng-container>
        </div>
      </div>
    </div>
  `,
})
export class DatePickerInputDemo {
  protected readonly iconButton = inputGroupButtonVariants({ size: 'icon-xs' });
  protected readonly open = signal(false);
  protected readonly date = signal<CalendarValue>('2025-06-01');
  protected readonly month = signal('2025-06');
  protected readonly text = signal(long('2025-06-01'));

  protected type(text: string) {
    this.text.set(text);
    const date = parseDate(text, 'en-US');
    if (date) {
      this.date.set(date);
      this.month.set(date.slice(0, 7));
    }
  }

  protected pick(date: CalendarValue) {
    if (typeof date === 'string') this.text.set(long(date));
    this.open.set(false);
  }
}
