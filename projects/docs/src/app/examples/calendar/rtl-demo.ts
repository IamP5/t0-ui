import { Component, computed, signal } from '@angular/core';
import { toISODate } from '@ui-sdk/core/date';
import type { CalendarValue } from '@ui-sdk/angular/calendar';
import { Calendar } from '@/components/ui/calendar/calendar';
import { injectTranslation, type Translations } from '../../docs/preview/language';

const translations: Translations = {
  en: { dir: 'ltr', values: {} },
  ar: { dir: 'rtl', locale: 'ar-SA-u-ca-gregory-nu-latn', values: {} },
  he: { dir: 'rtl', values: {} },
};

@Component({
  selector: 'docs-calendar-rtl-demo',
  imports: [Calendar],
  template: `
    <div
      t0Calendar
      aria-label="Date"
      mode="single"
      [(value)]="date"
      captionLayout="dropdown"
      monthFormat="short"
      [weekdayFormat]="weekdayFormat()"
      [locale]="locale()"
      [attr.dir]="dir()"
      class="rounded-lg border [--cell-size:--spacing(9)]"
    ></div>
  `,
})
export class CalendarRtlDemo {
  readonly #translation = injectTranslation(translations);

  protected readonly dir = this.#translation.dir;
  protected readonly locale = this.#translation.locale;
  // Arabic and Hebrew short weekday names do not fit a cell, so they show one letter.
  protected readonly weekdayFormat = computed(() => (this.dir() === 'rtl' ? 'narrow' : undefined));
  protected readonly date = signal<CalendarValue>(toISODate(new Date())!);
}
