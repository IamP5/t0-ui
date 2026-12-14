import { Component, computed, signal, viewChild } from '@angular/core';
import { FormField, form, required, validate } from '@angular/forms/signals';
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
      <div t0Field [invalid]="!!error()">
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
        @if (error(); as message) {
          <p t0FieldError>{{ message }}</p>
        }
      </div>
      <button t0Button type="submit">Book</button>
      <p role="status" class="text-sm text-muted-foreground">{{ booked() }}</p>
    </form>
  `,
})
export class DatePickerFormDemo {
  readonly #model = signal<{ date: DatePickerValue }>({ date: null });
  private readonly picker = viewChild(DatePicker);
  protected readonly booking = form(this.#model, (path) => {
    // Text that is no date leaves the value as it was, so the form asks the picker about it.
    validate(path.date, () => (this.picker()?.state().invalid ? { kind: 'date', message: 'Enter a valid date.' } : undefined));
    required(path.date, { message: 'Choose a day.' });
  });
  protected readonly error = computed(() => {
    const date = this.booking.date();
    return date.touched() ? date.errors()[0]?.message : undefined;
  });
  protected readonly booked = signal('');

  protected book(event: Event) {
    event.preventDefault();
    this.booking.date().markAsTouched();
    this.booked.set(this.booking().valid() ? 'Booked for ' + this.#model().date + '.' : '');
  }
}
