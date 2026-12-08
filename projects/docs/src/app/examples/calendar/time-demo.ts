import { Component, signal } from '@angular/core';
import { LucideClock2 } from '@lucide/angular';
import { isoDate } from '@ui-sdk/core/date';
import type { CalendarValue } from '@ui-sdk/angular/calendar';
import { Calendar } from '@/components/ui/calendar/calendar';
import { Card, CardContent, CardFooter } from '@/components/ui/card/card';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field/field';
import { InputGroup, InputGroupAddon, InputGroupInput } from '@/components/ui/input-group/input-group';

@Component({
  selector: 'docs-calendar-time-demo',
  imports: [
    Calendar,
    Card,
    CardContent,
    CardFooter,
    Field,
    FieldGroup,
    FieldLabel,
    InputGroup,
    InputGroupAddon,
    InputGroupInput,
    LucideClock2,
  ],
  template: `
    <div t0Card size="sm" class="mx-auto w-fit">
      <div t0CardContent>
        <div t0Calendar aria-label="Date" mode="single" [(value)]="date" class="p-0"></div>
      </div>
      <div t0CardFooter class="border-t bg-card">
        <div t0FieldGroup>
          <div t0Field>
            <label t0FieldLabel>Start Time</label>
            <div t0InputGroup>
              <input
                t0InputGroupInput
                type="time"
                step="1"
                value="10:30:00"
                class="appearance-none [&::-webkit-calendar-picker-indicator]:hidden [&::-webkit-calendar-picker-indicator]:appearance-none"
              />
              <div t0InputGroupAddon>
                <svg lucideClock2 class="text-muted-foreground" />
              </div>
            </div>
          </div>
          <div t0Field>
            <label t0FieldLabel>End Time</label>
            <div t0InputGroup>
              <input
                t0InputGroupInput
                type="time"
                step="1"
                value="12:30:00"
                class="appearance-none [&::-webkit-calendar-picker-indicator]:hidden [&::-webkit-calendar-picker-indicator]:appearance-none"
              />
              <div t0InputGroupAddon>
                <svg lucideClock2 class="text-muted-foreground" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class CalendarTimeDemo {
  protected readonly date = signal<CalendarValue>(isoDate(new Date().getFullYear(), new Date().getMonth() + 1, 12)!);
}
