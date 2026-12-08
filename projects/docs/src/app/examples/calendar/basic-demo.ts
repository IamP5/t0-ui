import { Component } from '@angular/core';
import { Calendar } from '@/components/ui/calendar/calendar';

@Component({
  selector: 'docs-calendar-basic-demo',
  imports: [Calendar],
  template: `<div t0Calendar aria-label="Date" mode="single" class="rounded-lg border"></div>`,
})
export class CalendarBasicDemo {}
