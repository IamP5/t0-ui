import { Component } from '@angular/core';
import { PopupLazy } from '@/lib/popup';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectGroupLabel,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select/select';

@Component({
  selector: 'docs-select-demo',
  imports: [
    PopupLazy,
    Select,
    SelectContent,
    SelectGroup,
    SelectGroupLabel,
    SelectItem,
    SelectTrigger,
    SelectValue,
  ],
  template: `
    <ng-container t0Select [items]="fruits" placeholder="Select a fruit">
      <button t0SelectTrigger aria-label="Fruit" class="w-full max-w-48">
        <span t0SelectValue></span>
      </button>
      <div t0SelectContent>
        <ng-container *t0PopupLazy>
          <div t0SelectGroup>
            <div t0SelectGroupLabel>Fruits</div>
            @for (fruit of fruits; track fruit.value) {
              <div t0SelectItem [value]="fruit.value">{{ fruit.label }}</div>
            }
          </div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class SelectDemo {
  protected readonly fruits = [
    { label: 'Select a fruit', value: null },
    { label: 'Apple', value: 'apple' },
    { label: 'Banana', value: 'banana' },
    { label: 'Blueberry', value: 'blueberry' },
    { label: 'Grapes', value: 'grapes' },
    { label: 'Pineapple', value: 'pineapple' },
  ];
}
