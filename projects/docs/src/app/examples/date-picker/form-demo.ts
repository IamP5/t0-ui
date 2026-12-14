import { Component, signal } from '@angular/core';
import { FormField, form, required } from '@angular/forms/signals';
import {
  DatePicker,
  DatePickerContent,
  DatePickerHint,
  DatePickerInput,
  DatePickerTrigger,
  type DatePickerValue,
} from '@/components/ui/date-picker/date-picker';
import { Button } from '@/components/ui/button/button';
import { Field, FieldError, FieldLabel } from '@/components/ui/field/field';
import { InputGroup, InputGroupAddon } from '@/components/ui/input-group/input-group';

@Component({
  selector: 'docs-date-picker-form-demo',
  imports: [
    Button,
    DatePicker,
    DatePickerContent,
    DatePickerHint,
    DatePickerInput,
    DatePickerTrigger,
    Field,
    FieldError,
    FieldLabel,
    FormField,
    InputGroup,
    InputGroupAddon,
  ],
  template: `
    <form class="flex w-full max-w-64 flex-col gap-4" novalidate (submit)="book($event)">
      <div t0Field [invalid]="booking.date().touched() && booking.date().invalid()">
        <label t0FieldLabel>Day of the visit</label>
        <div t0DatePicker [formField]="booking.date">
          <ng-template>
            <div t0InputGroup>
              <input t0DatePickerInput />
              <div t0InputGroupAddon align="inline-end">
                <button t0DatePickerTrigger></button>
              </div>
            </div>
            <span t0DatePickerHint></span>
            <div t0DatePickerContent></div>
          </ng-template>
        </div>
        @if (booking.date().touched() && booking.date().invalid()) {
          <p t0FieldError>Choose a day.</p>
        }
      </div>
      <button t0Button type="submit">Book</button>
      <p role="status" class="text-sm text-muted-foreground">{{ booked() }}</p>
    </form>
  `,
})
export class DatePickerFormDemo {
  readonly #model = signal<{ date: DatePickerValue }>({ date: null });
  protected readonly booking = form(this.#model, (path) => required(path.date));
  protected readonly booked = signal('');

  protected book(event: Event) {
    event.preventDefault();
    this.booking.date().markAsTouched();
    this.booked.set(this.booking().valid() ? 'Booked for ' + this.#model().date + '.' : '');
  }
}
