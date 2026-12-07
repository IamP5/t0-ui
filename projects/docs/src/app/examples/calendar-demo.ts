import { Component, signal } from '@angular/core';
import { Calendar } from '@/components/ui/calendar/calendar';

const today = () => {
  const now = new Date();
  return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((part) => String(part).padStart(2, '0')).join('-');
};

@Component({
  selector: 'docs-calendar-demo',
  imports: [Calendar],
  template: `
    <div t0Calendar aria-label="Date" [(value)]="date" captionLayout="dropdown" class="rounded-lg border"></div>
  `,
})
export class CalendarDemo {
  protected readonly date = signal<string | string[] | null>(today());
}
