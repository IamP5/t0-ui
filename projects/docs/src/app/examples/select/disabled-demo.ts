import { Component } from '@angular/core';
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select/select';

@Component({
  selector: 'docs-select-disabled-demo',
  imports: [Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue],
  template: `
    <ng-container t0Select disabled placeholder="Select a fruit">
      <button t0SelectTrigger aria-label="Fruit" class="w-full max-w-48">
        <span t0SelectValue></span>
      </button>
      <div t0SelectContent>
        <div t0SelectGroup>
          @for (fruit of fruits; track fruit.value) {
            <div t0SelectItem [value]="fruit.value" [disabled]="fruit.disabled">{{ fruit.label }}</div>
          }
        </div>
      </div>
    </ng-container>
  `,
})
export class SelectDisabledDemo {
  protected readonly fruits = [
    { label: 'Select a fruit', value: null, disabled: false },
    { label: 'Apple', value: 'apple', disabled: false },
    { label: 'Banana', value: 'banana', disabled: false },
    { label: 'Blueberry', value: 'blueberry', disabled: false },
    { label: 'Grapes', value: 'grapes', disabled: true },
    { label: 'Pineapple', value: 'pineapple', disabled: false },
  ];
}
