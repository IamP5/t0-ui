import { Component } from '@angular/core';
import {
  DatePicker,
  DatePickerClear,
  DatePickerContent,
  DatePickerHint,
  DatePickerInput,
  DatePickerPreset,
  DatePickerTrigger,
} from '@/components/ui/date-picker/date-picker';
import { Field, FieldError, FieldLabel } from '@/components/ui/field/field';
import { InputGroup, InputGroupAddon, InputGroupText } from '@/components/ui/input-group/input-group';

@Component({
  selector: 'docs-date-picker-lab',
  imports: [
    DatePicker,
    DatePickerClear,
    DatePickerContent,
    DatePickerHint,
    DatePickerInput,
    DatePickerPreset,
    DatePickerTrigger,
    Field,
    FieldError,
    FieldLabel,
    InputGroup,
    InputGroupAddon,
    InputGroupText,
  ],
  template: `
    <div class="flex w-72 flex-col gap-6">
      <div t0Field>
        <label t0FieldLabel>Empty</label>
        <div t0DatePicker today="2026-10-16">
          <ng-template>
            <div t0InputGroup>
              <input t0DatePickerInput placeholder="Pick a date" />
              <div t0InputGroupAddon align="inline-end">
                <button t0DatePickerClear aria-label="Clear the empty field"></button>
                <button t0DatePickerTrigger aria-label="Open the empty field"></button>
              </div>
            </div>
            <span t0DatePickerHint #hint="t0DatePickerHint">Such as {{ hint.state().example }}</span>
            <div t0DatePickerContent></div>
          </ng-template>
        </div>
      </div>

      <div t0DatePicker mode="range" [months]="2" [defaultValue]="['2026-10-12', '2026-10-23']" today="2026-10-16">
        <ng-template>
          <div t0InputGroup #box>
            <input t0DatePickerInput aria-label="Arrival" />
            <span t0InputGroupText aria-hidden="true" class="pe-2">–</span>
            <input t0DatePickerInput end aria-label="Departure" />
            <div t0InputGroupAddon align="inline-end">
              <button t0DatePickerTrigger aria-label="Choose a stay"></button>
            </div>
          </div>
          <div t0DatePickerContent [anchor]="box" align="start">
            <button t0DatePickerPreset [value]="['2026-10-17', '2026-10-18']">Weekend</button>
            <button t0DatePickerPreset [value]="['2026-10-12', '2026-10-23']">Two weeks</button>
          </div>
        </ng-template>
      </div>

      <div t0Field>
        <label t0FieldLabel>Out of range</label>
        <div t0DatePicker defaultValue="2026-10-16" min="2026-11-01">
          <ng-template>
            <div t0InputGroup>
              <input t0DatePickerInput />
              <div t0InputGroupAddon align="inline-end">
                <button t0DatePickerTrigger aria-label="Open the dates from November"></button>
              </div>
            </div>
            <div t0DatePickerContent captionLayout="dropdown"></div>
          </ng-template>
        </div>
        <p t0FieldError>Choose a date from November on.</p>
      </div>

      <div t0Field [disabled]="true">
        <label t0FieldLabel>Locked</label>
        <div t0DatePicker defaultValue="2026-10-16">
          <ng-template>
            <div t0InputGroup>
              <input t0DatePickerInput />
              <div t0InputGroupAddon align="inline-end">
                <button t0DatePickerClear aria-label="Clear the locked field"></button>
                <button t0DatePickerTrigger aria-label="Open the locked field"></button>
              </div>
            </div>
            <div t0DatePickerContent></div>
          </ng-template>
        </div>
      </div>

      <div t0DatePicker defaultValue="2026-10-16" readOnly>
        <ng-template>
          <div t0InputGroup>
            <input t0DatePickerInput aria-label="Signed on" />
            <div t0InputGroupAddon align="inline-end">
              <button t0DatePickerTrigger aria-label="See the day of the signature"></button>
            </div>
          </div>
          <div t0DatePickerContent></div>
        </ng-template>
      </div>

      <div t0DatePicker defaultValue="2026-10-16">
        <ng-template>
          <button t0DatePickerTrigger variant="outline" aria-label="Choose the first day">First day</button>
          <div t0DatePickerContent></div>
        </ng-template>
      </div>
    </div>
  `,
})
export class DatePickerLab {}
