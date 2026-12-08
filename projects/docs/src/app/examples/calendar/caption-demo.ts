import { Component } from '@angular/core';
import { Calendar } from '@/components/ui/calendar/calendar';

@Component({
  selector: 'docs-calendar-caption-demo',
  imports: [Calendar],
  template: `<div t0Calendar aria-label="Date" mode="single" captionLayout="dropdown" monthFormat="short" class="rounded-lg border"></div>`,
})
export class CalendarCaptionDemo {}
