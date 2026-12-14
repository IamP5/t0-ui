import { Component } from '@angular/core';
import { Field, FieldContent, FieldDescription, FieldLabel, FieldTitle } from '@/components/ui/field/field';
import { Radio, RadioGroup, RadioGroupIndicator } from '@/components/ui/radio-group/radio-group';

@Component({
  selector: 'docs-radio-group-indicator-demo',
  imports: [Field, FieldContent, FieldDescription, FieldLabel, FieldTitle, Radio, RadioGroup, RadioGroupIndicator],
  template: `
    <div t0RadioGroup aria-label="Delivery" defaultValue="standard" class="max-w-lg sm:grid-cols-2">
      <span t0RadioGroupIndicator></span>
      @for (option of options; track option.value) {
        <label t0FieldLabel class="motion-effects">
          <div t0Field orientation="horizontal">
            <div t0FieldContent>
              <div t0FieldTitle>{{ option.name }}</div>
              <p t0FieldDescription>{{ option.description }}</p>
            </div>
            <button t0Radio [value]="option.value"></button>
          </div>
        </label>
      }
    </div>
  `,
})
export class RadioGroupIndicatorDemo {
  protected readonly options = [
    { value: 'standard', name: 'Standard', description: 'Arrives in 3 to 5 days. Free.' },
    { value: 'express', name: 'Express', description: 'Arrives tomorrow. $12.' },
    { value: 'evening', name: 'Evening', description: 'Arrives after 6 pm. $8.' },
    { value: 'pickup', name: 'Pickup', description: 'Ready in your store in two hours. Free.' },
  ];
}
