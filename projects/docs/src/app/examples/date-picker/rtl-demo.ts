import { Component, computed, signal } from '@angular/core';
import { LucideChevronDown } from '@lucide/angular';
import { formatDate } from '@ui-sdk/core/date';
import type { CalendarValue } from '@ui-sdk/angular/calendar';
import { Calendar } from '@/components/ui/calendar/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover/popover';
import { PopupLazy } from '@/lib/popup';
import { injectTranslation, type Translations } from '../../docs/preview/language';

const translations: Translations<{ placeholder: string }> = {
  en: { dir: 'ltr', values: { placeholder: 'Pick a date' } },
  ar: { dir: 'rtl', locale: 'ar-SA-u-ca-gregory-nu-latn', values: { placeholder: 'اختر تاريخًا' } },
  he: { dir: 'rtl', values: { placeholder: 'בחר תאריך' } },
};

@Component({
  selector: 'docs-date-picker-rtl-demo',
  imports: [Calendar, LucideChevronDown, Popover, PopoverContent, PopoverTrigger, PopupLazy],
  template: `
    <ng-container t0Popover>
      <button
        t0PopoverTrigger
        variant="outline"
        [attr.data-empty]="!date()"
        [attr.dir]="dir()"
        class="w-[212px] justify-between text-left font-normal data-[empty=true]:text-muted-foreground"
      >
        @if (label(); as label) {
          {{ label }}
        } @else {
          <span>{{ t().placeholder }}</span>
        }
        <svg lucideChevronDown data-icon="inline-end" />
      </button>
      <div t0PopoverContent align="start" [attr.dir]="dir()" class="w-auto p-0">
        <ng-container *t0PopupLazy>
          <div
            t0Calendar
            aria-label="Date"
            mode="single"
            [(value)]="date"
            [weekdayFormat]="weekdayFormat()"
            [locale]="locale()"
            [attr.dir]="dir()"
          ></div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class DatePickerRtlDemo {
  readonly #translation = injectTranslation(translations);

  protected readonly dir = this.#translation.dir;
  protected readonly locale = this.#translation.locale;
  protected readonly t = this.#translation.t;
  // Arabic and Hebrew short weekday names do not fit a cell, so they show one letter.
  protected readonly weekdayFormat = computed(() => (this.dir() === 'rtl' ? 'narrow' : undefined));
  protected readonly date = signal<CalendarValue>(null);
  protected readonly label = computed(() => {
    const date = this.date();
    return typeof date === 'string' ? formatDate(date, this.locale(), { dateStyle: 'long' }) : '';
  });
}
