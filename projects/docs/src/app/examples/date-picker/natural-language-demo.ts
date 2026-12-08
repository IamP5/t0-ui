import { Component, computed, signal } from '@angular/core';
import { LucideCalendar } from '@lucide/angular';
import { addDays, addMonths, addYears, formatDate, parseDate, todayDate } from '@ui-sdk/core/date';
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

const ADD: Record<string, (date: string, count: number) => string> = {
  day: addDays,
  week: (date, count) => addDays(date, count * 7),
  month: addMonths,
  year: addYears,
};

// Reads "today", "tomorrow", "yesterday", "in 2 days", "in a week" and "next month", then any date
// parseDate reads, such as "March 3". A library such as chrono-node reads far more.
function parseNatural(text: string): string | undefined {
  const words = text.trim().toLowerCase();
  const today = todayDate();
  const near: Record<string, number> = { today: 0, tomorrow: 1, yesterday: -1 };
  if (words in near) return addDays(today, near[words]);
  const match = /^(?:in (\d+|an?) (day|week|month|year)s?|next (week|month|year))$/.exec(words);
  if (match) return ADD[match[2] ?? match[3]](today, Number(match[1]) || 1);
  return parseDate(text, 'en-US');
}

@Component({
  selector: 'docs-date-picker-natural-language-demo',
  imports: [Calendar, Field, FieldLabel, InputGroup, InputGroupAddon, InputGroupInput, LucideCalendar, Popover, PopoverContent, PopoverTrigger, PopupLazy],
  template: `
    <div t0Field class="mx-auto max-w-xs">
      <label t0FieldLabel>Schedule Date</label>
      <div t0InputGroup>
        <input
          t0InputGroupInput
          placeholder="Tomorrow or next week"
          [value]="text()"
          (valueChange)="type($event)"
          (keydown.arrowdown)="$event.preventDefault(); open.set(true)"
        />
        <div t0InputGroupAddon align="inline-end">
          <ng-container t0Popover [(open)]="open">
            <button t0PopoverTrigger variant="ghost" size="icon-xs" [class]="iconButton" aria-label="Select date">
              <svg lucideCalendar />
            </button>
            <div t0PopoverContent align="end" [sideOffset]="8" class="w-auto overflow-hidden p-0">
              <ng-container *t0PopupLazy>
                <div
                  t0Calendar
                  aria-label="Schedule date"
                  mode="single"
                  captionLayout="dropdown"
                  monthFormat="short"
                  [(value)]="date"
                  [(month)]="month"
                  (valueChange)="pick($event)"
                ></div>
              </ng-container>
            </div>
          </ng-container>
        </div>
      </div>
      <div class="px-1 text-sm text-muted-foreground">
        Your post will be published on <span class="font-medium">{{ label() }}</span>.
      </div>
    </div>
  `,
})
export class DatePickerNaturalLanguageDemo {
  protected readonly iconButton = inputGroupButtonVariants({ size: 'icon-xs' });
  protected readonly open = signal(false);
  readonly #start = parseNatural('In 2 days')!;

  protected readonly text = signal('In 2 days');
  protected readonly date = signal<CalendarValue>(this.#start);
  protected readonly month = signal(this.#start.slice(0, 7));
  protected readonly label = computed(() => {
    const date = this.date();
    return typeof date === 'string' ? long(date) : '';
  });

  protected type(text: string) {
    this.text.set(text);
    const date = parseNatural(text);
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
