import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import {
  DatePicker,
  DatePickerClear,
  DatePickerContent,
  DatePickerHint,
  DatePickerInput,
  DatePickerPreset,
  DatePickerTrigger,
  type DatePickerValue,
} from '@/components/ui/date-picker/date-picker';
import { InputGroup, InputGroupAddon } from '@/components/ui/input-group/input-group';

@Component({
  selector: 'app-root',
  imports: [
    DatePicker,
    DatePickerClear,
    DatePickerContent,
    DatePickerHint,
    DatePickerInput,
    DatePickerPreset,
    DatePickerTrigger,
    InputGroup,
    InputGroupAddon,
  ],
  template: `
    <div class="flex w-64 flex-col gap-6 p-10">
      <div t0DatePicker [(value)]="date" today="2026-10-16" [presentation]="presentation()" [container]="container()" (touch)="touches = touches + 1">
        <ng-template>
          <div id="box" t0InputGroup>
            <input id="input" t0DatePickerInput aria-label="Due date" />
            <div t0InputGroupAddon align="inline-end">
              <button id="clear" t0DatePickerClear></button>
              <button id="trigger" t0DatePickerTrigger></button>
            </div>
          </div>
          <span id="hint" t0DatePickerHint></span>
          <div id="popup" t0DatePickerContent>
            @for (preset of presets; track preset.label) {
              <button t0DatePickerPreset [value]="preset.value">{{ preset.label }}</button>
            }
          </div>
        </ng-template>
      </div>
      <button id="after">After</button>
      <div t0DatePicker mode="range" [months]="2" today="2026-10-16">
        <ng-template>
          <div id="range-box" t0InputGroup #box>
            <input t0DatePickerInput aria-label="Arrival" />
            <input t0DatePickerInput end aria-label="Departure" />
            <div t0InputGroupAddon align="inline-end"><button id="range-trigger" t0DatePickerTrigger></button></div>
          </div>
          <div id="range-popup" t0DatePickerContent [anchor]="box"></div>
        </ng-template>
      </div>
    </div>
  `,
})
export class App {
  readonly date = signal<DatePickerValue>('2026-10-16');
  readonly presentation = signal<'popover' | 'sheet' | 'auto'>('popover');
  readonly container = signal<Element | undefined>(undefined);
  touches = 0;
  readonly presets = [
    { label: 'Today', value: '2026-10-16' },
    { label: 'Tomorrow', value: '2026-10-17' },
    { label: 'In a week', value: '2026-10-23' },
    { label: 'In a month', value: '2026-11-16' },
    { label: 'End of the year', value: '2026-12-31' },
    { label: 'The last day on which the old contract still holds', value: '2026-11-30' },
  ];

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
