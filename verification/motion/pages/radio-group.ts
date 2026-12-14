import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { Field, FieldContent, FieldDescription, FieldLabel, FieldTitle } from '@/components/ui/field/field';
import { Radio, RadioGroup, RadioGroupIndicator } from '@/components/ui/radio-group/radio-group';

// The `cards` group has an indicator. The others have none, and draw what a group draws without the part.
@Component({
  selector: 'app-root',
  imports: [Field, FieldContent, FieldDescription, FieldLabel, FieldTitle, Radio, RadioGroup, RadioGroupIndicator],
  template: `
    <div class="flex flex-col items-start gap-6 p-10">
      <button id="before">Before</button>
      <div t0RadioGroup defaultValue="a" aria-label="Plain" class="w-fit">
        <button id="a" t0Radio value="a" aria-label="A"></button>
        <button id="b" t0Radio value="b" aria-label="B"></button>
        <button id="large" t0Radio value="large" aria-label="Large" class="size-6"></button>
      </div>
      @for (group of groups; track group.id) {
        <div [id]="group.id" t0RadioGroup [(value)]="group.value" [disabled]="group.disabled" [attr.aria-label]="group.id" class="w-100 grid-cols-2">
          @if (group.ring) {
            <span [id]="group.id + '-ring'" t0RadioGroupIndicator></span>
          }
          @for (plan of plans; track plan.name) {
            <label t0FieldLabel [id]="group.id + '-' + plan.name">
              <div t0Field orientation="horizontal">
                <div t0FieldContent>
                  <div t0FieldTitle>{{ plan.name }}</div>
                  <p t0FieldDescription [style.padding-block-end.px]="plan.name === 'plus' ? pad() : 0">{{ plan.text }}</p>
                </div>
                <button t0Radio [id]="group.id + '-' + plan.name + '-radio'" [value]="plan.name"></button>
              </div>
            </label>
          }
        </div>
      }
    </div>
  `,
})
export class App {
  readonly pad = signal(0);
  readonly plans = [
    { name: 'plus', text: 'For individuals and small teams.' },
    { name: 'pro', text: 'For growing businesses.' },
    { name: 'team', text: 'For teams that ship together, with more words than the others have so that this card is taller.' },
  ];
  readonly groups = [
    { id: 'cards', ring: true, disabled: false, value: signal<string | null>('plus') },
    { id: 'plain', ring: false, disabled: false, value: signal<string | null>('plus') },
    { id: 'none', ring: true, disabled: false, value: signal<string | null>(null) },
    { id: 'off', ring: true, disabled: true, value: signal<string | null>('pro') },
  ];

  constructor() {
    Object.assign(globalThis, { app: this });
  }

  value(id: string) {
    return this.groups.find((group) => group.id === id)!.value();
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });
