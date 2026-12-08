import { Component } from '@angular/core';
import { Field, FieldError, FieldLabel } from '@/components/ui/field/field';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select/select';

@Component({
  selector: 'docs-select-invalid-demo',
  imports: [Field, FieldError, FieldLabel, Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue],
  template: `
    <div t0Field [invalid]="true" class="w-full max-w-48">
      <label t0FieldLabel>Fruit</label>
      <ng-container t0Select placeholder="Select a fruit">
        <button t0SelectTrigger>
          <span t0SelectValue></span>
        </button>
        <div t0SelectContent>
          <div t0SelectGroup>
            @for (fruit of fruits; track fruit.value) {
              <div t0SelectItem [value]="fruit.value">{{ fruit.label }}</div>
            }
          </div>
        </div>
      </ng-container>
      <p t0FieldError>Please select a fruit.</p>
    </div>
  `,
})
export class SelectInvalidDemo {
  protected readonly fruits = [
    { label: 'Select a fruit', value: null },
    { label: 'Apple', value: 'apple' },
    { label: 'Banana', value: 'banana' },
    { label: 'Blueberry', value: 'blueberry' },
  ];
}
