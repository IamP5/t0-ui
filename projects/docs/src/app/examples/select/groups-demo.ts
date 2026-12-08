import { Component } from '@angular/core';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectGroupLabel,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select/select';

@Component({
  selector: 'docs-select-groups-demo',
  imports: [Select, SelectContent, SelectGroup, SelectGroupLabel, SelectItem, SelectSeparator, SelectTrigger, SelectValue],
  template: `
    <ng-container t0Select placeholder="Select a fruit">
      <button t0SelectTrigger aria-label="Food" class="w-full max-w-48">
        <span t0SelectValue></span>
      </button>
      <div t0SelectContent>
        <div t0SelectGroup>
          <div t0SelectGroupLabel>Fruits</div>
          @for (item of fruits; track item.value) {
            <div t0SelectItem [value]="item.value">{{ item.label }}</div>
          }
        </div>
        <div t0SelectSeparator></div>
        <div t0SelectGroup>
          <div t0SelectGroupLabel>Vegetables</div>
          @for (item of vegetables; track item.value) {
            <div t0SelectItem [value]="item.value">{{ item.label }}</div>
          }
        </div>
      </div>
    </ng-container>
  `,
})
export class SelectGroupsDemo {
  protected readonly fruits = [
    { label: 'Apple', value: 'apple' },
    { label: 'Banana', value: 'banana' },
    { label: 'Blueberry', value: 'blueberry' },
  ];
  protected readonly vegetables = [
    { label: 'Carrot', value: 'carrot' },
    { label: 'Broccoli', value: 'broccoli' },
    { label: 'Spinach', value: 'spinach' },
  ];
}
