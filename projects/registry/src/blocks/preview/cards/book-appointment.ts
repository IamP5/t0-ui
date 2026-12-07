import { Component, computed, signal } from '@angular/core';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert/alert';
import { Button } from '@/components/ui/button/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card/card';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field/field';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group/toggle-group';

const TIMES = ['9:00 AM', '10:30 AM', '11:00 AM', '1:30 PM'];

@Component({
  selector: 't0-book-appointment',
  imports: [
    Alert,
    AlertDescription,
    AlertTitle,
    Button,
    Card,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
    Field,
    FieldGroup,
    FieldLabel,
    ToggleGroup,
    ToggleGroupItem,
  ],
  template: `
    <div t0Card>
      <div t0CardHeader>
        <div t0CardTitle>Book Appointment</div>
        <div t0CardDescription>Dr. Sarah Chen · Cardiology</div>
      </div>
      <div t0CardContent class="flex flex-col gap-4">
        <div t0FieldGroup>
          <div t0Field>
            <label t0FieldLabel>Available on March 18, 2026</label>
            <div
              t0ToggleGroup
              spacing="2"
              aria-label="Available on March 18, 2026"
              [defaultValue]="['slot-0']"
              (valueChange)="slots.set($event)"
            >
              @for (slot of options; track slot.value) {
                <button t0ToggleGroupItem [value]="slot.value">{{ slot.time }}</button>
              }
            </div>
          </div>
        </div>
        <div t0Alert>
          <div t0AlertTitle>New patient?</div>
          <div t0AlertDescription>Please arrive 15 minutes early.</div>
        </div>
      </div>
      <div t0CardFooter>
        <button t0Button class="w-full" [attr.data-agent-confirm]="confirm()">Book Appointment</button>
      </div>
    </div>
  `,
})
export class BookAppointment {
  protected readonly options = TIMES.map((time, index) => ({ time, value: `slot-${index}` }));
  protected readonly slots = signal<readonly string[]>(['slot-0']);
  protected readonly confirm = computed(() => {
    const time = this.options.find((slot) => slot.value === this.slots()[0])?.time;
    return `Books an appointment with Dr. Sarah Chen on March 18, 2026${time ? ` at ${time}` : ''}`;
  });
}
