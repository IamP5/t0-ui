import { Component, signal } from '@angular/core';
import type { CalendarValue } from '@ui-sdk/angular/calendar';
import { todayDate } from '@ui-sdk/angular/date';
import { Badge } from '@/components/ui/badge/badge';
import { Calendar } from '@/components/ui/calendar/calendar';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card/card';
import { Item, ItemContent, ItemDescription, ItemGroup, ItemTitle } from '@/components/ui/item/item';

const PAYMENTS = [
  { title: 'Netflix Subscription', date: 'Apr 15, 2024', amount: '$19.99' },
  { title: 'Rent Payment', date: 'Apr 1, 2024', amount: '$2,400.00' },
  { title: 'Auto Insurance', date: 'Apr 22, 2024', amount: '$186.00' },
];

@Component({
  selector: 't0-upcoming-payments',
  imports: [Badge, Calendar, Card, CardContent, CardDescription, CardHeader, CardTitle, Item, ItemContent, ItemDescription, ItemGroup, ItemTitle],
  template: `
    <div t0Card>
      <div t0CardHeader>
        <div t0CardTitle>Upcoming Payments</div>
        <div t0CardDescription>Select a date to view scheduled payments.</div>
      </div>
      <div t0CardContent class="flex flex-col gap-4">
        <div t0Item variant="outline" class="justify-center">
          <div
            t0Calendar
            aria-label="Payment date"
            [value]="date()"
            (valueChange)="date.set($event)"
            class="w-full [--cell-size:--spacing(8)] md:[--cell-size:--spacing(10)]"
          ></div>
        </div>
        <div t0ItemGroup class="w-full">
          @for (payment of payments; track payment.title) {
            <div t0Item variant="muted" role="listitem">
              <div t0ItemContent>
                <div t0ItemTitle>{{ payment.title }}</div>
                <p t0ItemDescription>{{ payment.date }}</p>
              </div>
              <span t0Badge variant="secondary">{{ payment.amount }}</span>
            </div>
          }
        </div>
      </div>
    </div>
  `,
})
export class UpcomingPayments {
  protected readonly payments = PAYMENTS;
  protected readonly date = signal<CalendarValue>(todayDate());
}
